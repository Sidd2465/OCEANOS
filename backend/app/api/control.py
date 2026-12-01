from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.database import get_db
from app.models.control import (
    ControlCommand,
    ControlCommandState,
    ControlCommandType,
)
from app.models.user import User, UserRole
from app.models.vessel_member import VesselMember, VesselRole
from app.schemas.control import ControlCommandCreate, ControlCommandResponse, ControlStateResponse

router = APIRouter(prefix="/control", tags=["boat control"])

_session_state = {
    "emergency_stop": False,
    "pump_on": False,
    "propulsion_state": "standby",
}


def _require_control_permission(
    db: Session,
    user: User,
    vessel_id,
) -> None:
    if user.role == UserRole.ADMIN:
        return
    if vessel_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "vessel_permission_required", "message": "Select a vessel to issue control commands."},
        )
    membership = db.scalar(
        select(VesselMember).where(
            VesselMember.user_id == user.id,
            VesselMember.vessel_id == vessel_id,
        )
    )
    if membership is None or membership.vessel_role != VesselRole.OPERATOR:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"code": "operator_permission_required", "message": "Operator permission is required."},
        )


@router.post("/commands", response_model=ControlCommandResponse, status_code=status.HTTP_201_CREATED)
def queue_control_command(
    payload: ControlCommandCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ControlCommand:
    if payload.mode != "simulated":
        raise HTTPException(status_code=422, detail={"code": "hardware_not_supported", "message": "Only simulated control is supported."})
    _require_control_permission(db, user, payload.vessel_id)

    command_type = ControlCommandType(payload.command_type)
    if _session_state["emergency_stop"] and command_type != ControlCommandType.EMERGENCY_STOP:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "emergency_stop_active", "message": "Clear emergency stop before issuing another control command."},
        )

    command = ControlCommand(
        user_id=user.id,
        vessel_id=payload.vessel_id,
        command_type=command_type,
        payload=payload.payload,
        mode="simulated",
        state=ControlCommandState.QUEUED,
        hardware_confirmed=False,
    )
    db.add(command)
    db.flush()

    command.state = ControlCommandState.SENT
    command.sent_at = datetime.now(timezone.utc)

    if command_type == ControlCommandType.PUMP:
        _session_state["pump_on"] = bool(payload.payload.get("on", False))
    elif command_type == ControlCommandType.PROPULSION:
        _session_state["propulsion_state"] = (
            "simulated_running" if payload.payload.get("running", False) else "standby"
        )
    elif command_type == ControlCommandType.EMERGENCY_STOP:
        _session_state["emergency_stop"] = True
        _session_state["pump_on"] = False
        _session_state["propulsion_state"] = "emergency_stopped"

    db.commit()
    db.refresh(command)
    return command


@router.post("/emergency-stop", response_model=ControlCommandResponse, status_code=status.HTTP_201_CREATED)
def emergency_stop(
    vessel_id: str | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ControlCommand:
    from uuid import UUID
    parsed_vessel_id = UUID(vessel_id) if vessel_id else None
    _require_control_permission(db, user, parsed_vessel_id)
    command = ControlCommand(
        user_id=user.id,
        vessel_id=parsed_vessel_id,
        command_type=ControlCommandType.EMERGENCY_STOP,
        payload={"simulated": True, "hardware_command_sent": False},
        mode="simulated",
        state=ControlCommandState.SENT,
        hardware_confirmed=False,
        sent_at=datetime.now(timezone.utc),
    )
    db.add(command)
    _session_state["emergency_stop"] = True
    _session_state["pump_on"] = False
    _session_state["propulsion_state"] = "emergency_stopped"
    db.commit()
    db.refresh(command)
    return command


@router.post("/emergency-stop/clear", response_model=ControlStateResponse)
def clear_emergency_stop(
    vessel_id: str | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ControlStateResponse:
    from uuid import UUID
    parsed_vessel_id = UUID(vessel_id) if vessel_id else None
    _require_control_permission(db, user, parsed_vessel_id)
    _session_state["emergency_stop"] = False
    _session_state["propulsion_state"] = "standby"
    return ControlStateResponse(**_session_state, hardware_confirmed=False)


@router.get("/state", response_model=ControlStateResponse)
def control_state(
    user: User = Depends(get_current_user),
) -> ControlStateResponse:
    return ControlStateResponse(**_session_state, hardware_confirmed=False)


@router.get("/commands", response_model=list[ControlCommandResponse])
def command_history(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[ControlCommand]:
    statement = select(ControlCommand).where(ControlCommand.user_id == user.id)
    if user.role != UserRole.ADMIN:
        statement = statement.where(
            ControlCommand.vessel_id.in_(
                select(VesselMember.vessel_id).where(
                    VesselMember.user_id == user.id,
                    VesselMember.vessel_role == VesselRole.OPERATOR,
                )
            )
        )
    return list(db.scalars(statement.order_by(ControlCommand.created_at.desc()).limit(100)).all())
