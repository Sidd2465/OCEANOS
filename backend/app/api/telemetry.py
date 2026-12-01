from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.database import get_db
from app.models.telemetry import TelemetryReading, TelemetrySource
from app.models.user import User
from app.models.mission import Mission
from app.schemas.telemetry import (
    TelemetryHistoryResponse,
    TelemetryReadingCreate,
    TelemetryReadingResponse,
)
from app.models.water_quality import WaterQualityAssessment, WaterQualityCategory
from app.services.water_quality import assess_water_quality

router = APIRouter(prefix="/telemetry", tags=["telemetry"])


@router.post("/readings", response_model=TelemetryReadingResponse, status_code=status.HTTP_201_CREATED)
def ingest_reading(
    payload: TelemetryReadingCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> TelemetryReading:
    if payload.packet_sequence is not None:
        latest = db.scalar(
            select(TelemetryReading)
            .where(
                TelemetryReading.user_id == user.id,
                TelemetryReading.packet_sequence == payload.packet_sequence,
                TelemetryReading.source == TelemetrySource(payload.source),
            )
            .order_by(TelemetryReading.received_at.desc())
            .limit(1)
        )
        if latest is not None:
            return latest

    mission_id = payload.mission_id
    if mission_id is not None:
        mission = db.scalar(select(Mission).where(Mission.id == mission_id, Mission.user_id == user.id))
        if mission is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "mission_not_found", "message": "Mission was not found."},
            )

    reading = TelemetryReading(
        user_id=user.id,
        mission_id=mission_id,
        packet_sequence=payload.packet_sequence,
        temperature_c=payload.temperature_c,
        ph=payload.ph,
        tds_ppm=payload.tds_ppm,
        turbidity_ntu=payload.turbidity_ntu,
        roll_deg=payload.roll_deg,
        pitch_deg=payload.pitch_deg,
        acceleration_x=payload.acceleration_x,
        acceleration_y=payload.acceleration_y,
        acceleration_z=payload.acceleration_z,
        pump_on=payload.pump_on,
        rssi_dbm=payload.rssi_dbm,
        snr_db=payload.snr_db,
        source=TelemetrySource(payload.source),
        received_at=payload.received_at or datetime.now(timezone.utc),
    )
    db.add(reading)
    db.commit()
    db.refresh(reading)
    assessment = assess_water_quality(
        temperature_c=reading.temperature_c,
        ph=reading.ph,
        tds_ppm=reading.tds_ppm,
        turbidity_ntu=reading.turbidity_ntu,
    )
    db_assessment = WaterQualityAssessment(
        user_id=user.id,
        telemetry_id=reading.id,
        score=assessment["score"],
        category=WaterQualityCategory(assessment["category"]),
        parameter_results=assessment["parameters"],
        formula=assessment["formula"],
        disclaimer=assessment["disclaimer"],
    )
    db.add(db_assessment)
    db.commit()
    return reading


@router.get("/readings/latest", response_model=TelemetryReadingResponse | None)
def latest_reading(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> TelemetryReading | None:
    return db.scalar(
        select(TelemetryReading)
        .where(TelemetryReading.user_id == user.id)
        .order_by(TelemetryReading.received_at.desc())
        .limit(1)
    )


@router.get("/readings", response_model=TelemetryHistoryResponse)
def telemetry_history(
    limit: int = Query(default=100, ge=1, le=1000),
    start: datetime | None = None,
    end: datetime | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> TelemetryHistoryResponse:
    if start is not None and end is not None and start > end:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"code": "invalid_time_range", "message": "start must be before end."},
        )

    statement = select(TelemetryReading).where(TelemetryReading.user_id == user.id)
    if start is not None:
        statement = statement.where(TelemetryReading.received_at >= start)
    if end is not None:
        statement = statement.where(TelemetryReading.received_at <= end)
    statement = statement.order_by(TelemetryReading.received_at.desc()).limit(limit)
    items = list(db.scalars(statement).all())
    return TelemetryHistoryResponse(items=items, count=len(items))
