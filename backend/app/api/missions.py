from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.database import get_db
from app.models.mission import GpsPosition, GpsSource, Mission, MissionStatus, Waypoint
from app.models.user import User
from app.schemas.mission import (
    GpsPositionCreate,
    GpsPositionResponse,
    MissionCreate,
    MissionResponse,
    MissionStatusUpdate,
    WaypointCreate,
)

router = APIRouter(prefix="/missions", tags=["missions"])


def _mission_response(db: Session, mission: Mission) -> MissionResponse:
    waypoints = list(db.scalars(
        select(Waypoint)
        .where(Waypoint.mission_id == mission.id)
        .order_by(Waypoint.sequence)
    ).all())
    return MissionResponse(
        id=mission.id,
        name=mission.name,
        description=mission.description,
        status=mission.status.value,
        software_status_note=mission.software_status_note,
        vessel_id=mission.vessel_id,
        started_at=mission.started_at,
        ended_at=mission.ended_at,
        created_at=mission.created_at,
        waypoints=waypoints,
        waypoint_count=len(waypoints),
    )


@router.post("", response_model=MissionResponse, status_code=status.HTTP_201_CREATED)
def create_mission(
    payload: MissionCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> MissionResponse:
    mission = Mission(
        user_id=user.id,
        vessel_id=payload.vessel_id,
        name=payload.name.strip(),
        description=payload.description.strip() if payload.description else None,
        status=MissionStatus.PLANNED,
    )
    db.add(mission)
    db.commit()
    db.refresh(mission)
    return _mission_response(db, mission)


@router.get("", response_model=list[MissionResponse])
def list_missions(
    mission_status: MissionStatus | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[MissionResponse]:
    statement = select(Mission).where(Mission.user_id == user.id)
    if mission_status is not None:
        statement = statement.where(Mission.status == mission_status)
    missions = list(db.scalars(statement.order_by(Mission.created_at.desc())).all())
    return [_mission_response(db, mission) for mission in missions]


@router.get("/{mission_id}", response_model=MissionResponse)
def mission_detail(
    mission_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> MissionResponse:
    mission = db.scalar(select(Mission).where(Mission.id == mission_id, Mission.user_id == user.id))
    if mission is None:
        raise HTTPException(status_code=404, detail={"code": "mission_not_found", "message": "Mission was not found."})
    return _mission_response(db, mission)


@router.patch("/{mission_id}/status", response_model=MissionResponse)
def update_mission_status(
    mission_id: UUID,
    payload: MissionStatusUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> MissionResponse:
    mission = db.scalar(select(Mission).where(Mission.id == mission_id, Mission.user_id == user.id))
    if mission is None:
        raise HTTPException(status_code=404, detail={"code": "mission_not_found", "message": "Mission was not found."})

    new_status = MissionStatus(payload.status)
    if mission.status in (MissionStatus.COMPLETED, MissionStatus.CANCELLED):
        raise HTTPException(status_code=409, detail={"code": "mission_closed", "message": "A closed mission cannot change status."})
    if new_status == MissionStatus.IN_PROGRESS and mission.started_at is None:
        mission.started_at = datetime.now(timezone.utc)
    if new_status in (MissionStatus.COMPLETED, MissionStatus.CANCELLED):
        mission.ended_at = datetime.now(timezone.utc)
    mission.status = new_status
    db.commit()
    db.refresh(mission)
    return _mission_response(db, mission)


@router.post("/{mission_id}/waypoints", response_model=MissionResponse, status_code=status.HTTP_201_CREATED)
def add_waypoint(
    mission_id: UUID,
    payload: WaypointCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> MissionResponse:
    mission = db.scalar(select(Mission).where(Mission.id == mission_id, Mission.user_id == user.id))
    if mission is None:
        raise HTTPException(status_code=404, detail={"code": "mission_not_found", "message": "Mission was not found."})
    if mission.status in (MissionStatus.COMPLETED, MissionStatus.CANCELLED):
        raise HTTPException(status_code=409, detail={"code": "mission_closed", "message": "Cannot add waypoints to a closed mission."})

    count = db.scalar(select(func.count(Waypoint.id)).where(Waypoint.mission_id == mission.id)) or 0
    db.add(Waypoint(
        mission_id=mission.id,
        sequence=count + 1,
        latitude=payload.latitude,
        longitude=payload.longitude,
        altitude_m=payload.altitude_m,
        visited=False,
    ))
    db.commit()
    db.refresh(mission)
    return _mission_response(db, mission)


@router.post("/positions", response_model=GpsPositionResponse, status_code=status.HTTP_201_CREATED)
def record_position(
    payload: GpsPositionCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> GpsPosition:
    if payload.mission_id is not None:
        mission = db.scalar(select(Mission).where(Mission.id == payload.mission_id, Mission.user_id == user.id))
        if mission is None:
            raise HTTPException(status_code=404, detail={"code": "mission_not_found", "message": "Mission was not found."})
    position = GpsPosition(
        user_id=user.id,
        vessel_id=payload.vessel_id,
        mission_id=payload.mission_id,
        latitude=payload.latitude,
        longitude=payload.longitude,
        accuracy_m=payload.accuracy_m,
        source=GpsSource(payload.source),
    )
    db.add(position)
    db.commit()
    db.refresh(position)
    return position


@router.get("/positions/latest", response_model=GpsPositionResponse | None)
def latest_position(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> GpsPosition | None:
    boat = db.scalar(
        select(GpsPosition)
        .where(GpsPosition.user_id == user.id, GpsPosition.source == GpsSource.BOAT)
        .order_by(GpsPosition.recorded_at.desc())
        .limit(1)
    )
    if boat is not None:
        return boat
    return db.scalar(
        select(GpsPosition)
        .where(GpsPosition.user_id == user.id, GpsPosition.source == GpsSource.BROWSER)
        .order_by(GpsPosition.recorded_at.desc())
        .limit(1)
    )
