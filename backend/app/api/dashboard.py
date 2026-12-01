from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.database import get_db
from app.models.telemetry import TelemetryReading
from app.models.user import User
from app.models.water_quality import WaterQualityAssessment
from app.models.mission import GpsPosition, GpsSource
from app.schemas.dashboard import (
    DashboardSnapshot,
    DashboardSensorStatus,
    DashboardTelemetry,
    DashboardWaterQuality,
)

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/snapshot", response_model=DashboardSnapshot)
def dashboard_snapshot(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> DashboardSnapshot:
    latest = db.scalar(
        select(TelemetryReading)
        .where(TelemetryReading.user_id == user.id)
        .order_by(TelemetryReading.received_at.desc())
        .limit(1)
    )
    assessment = db.scalar(
        select(WaterQualityAssessment)
        .where(WaterQualityAssessment.user_id == user.id)
        .order_by(WaterQualityAssessment.assessed_at.desc())
        .limit(1)
    )
    history = list(db.scalars(
        select(TelemetryReading)
        .where(TelemetryReading.user_id == user.id)
        .order_by(TelemetryReading.received_at.desc())
        .limit(30)
    ).all())

    sensor_connected = False
    if latest is not None:
        received_at = latest.received_at
        if received_at.tzinfo is None:
            received_at = received_at.replace(tzinfo=timezone.utc)
        sensor_connected = datetime.now(timezone.utc) - received_at <= timedelta(seconds=30)

    telemetry = None
    if latest is not None:
        telemetry = DashboardTelemetry(
            packet_sequence=latest.packet_sequence,
            temperature_c=latest.temperature_c,
            ph=latest.ph,
            tds_ppm=latest.tds_ppm,
            turbidity_ntu=latest.turbidity_ntu,
            roll_deg=latest.roll_deg,
            pitch_deg=latest.pitch_deg,
            acceleration_x=latest.acceleration_x,
            acceleration_y=latest.acceleration_y,
            acceleration_z=latest.acceleration_z,
            pump_on=latest.pump_on,
            rssi_dbm=latest.rssi_dbm,
            snr_db=latest.snr_db,
            source=latest.source.value,
            received_at=latest.received_at,
        )

    water_quality = None
    if assessment is not None:
        water_quality = DashboardWaterQuality(
            score=assessment.score,
            category=assessment.category.value,
            parameters=assessment.parameter_results,
            formula=assessment.formula,
            disclaimer=assessment.disclaimer,
            assessed_at=assessment.assessed_at,
        )

    alerts = []
    if telemetry is None:
        alerts.append("No sensor telemetry is available.")
    elif not sensor_connected:
        alerts.append("Sensor telemetry is stale; no reading received in the last 30 seconds.")
    if water_quality is not None and water_quality.category == "poor":
        alerts.append("Water-quality assessment is poor.")

    gps = db.scalar(
        select(GpsPosition)
        .where(GpsPosition.user_id == user.id, GpsPosition.source == GpsSource.BOAT)
        .order_by(GpsPosition.recorded_at.desc())
        .limit(1)
    )
    gps_source = "boat_gps"
    if gps is None:
        gps = db.scalar(
            select(GpsPosition)
            .where(GpsPosition.user_id == user.id, GpsPosition.source == GpsSource.BROWSER)
            .order_by(GpsPosition.recorded_at.desc())
            .limit(1)
        )
        gps_source = "browser_geolocation" if gps is not None else "unavailable"

    return DashboardSnapshot(
        telemetry=telemetry,
        water_quality=water_quality,
        history=[
            DashboardTelemetry(
                packet_sequence=item.packet_sequence,
                temperature_c=item.temperature_c,
                ph=item.ph,
                tds_ppm=item.tds_ppm,
                turbidity_ntu=item.turbidity_ntu,
                roll_deg=item.roll_deg,
                pitch_deg=item.pitch_deg,
                acceleration_x=item.acceleration_x,
                acceleration_y=item.acceleration_y,
                acceleration_z=item.acceleration_z,
                pump_on=item.pump_on,
                rssi_dbm=item.rssi_dbm,
                snr_db=item.snr_db,
                source=item.source.value,
                received_at=item.received_at,
            )
            for item in history
        ],
        sensor_status=DashboardSensorStatus(
            connected=sensor_connected,
            source=latest.source.value if latest is not None else "unavailable",
            latest_received_at=latest.received_at if latest is not None else None,
        ),
        vessel_status={
            "connected": False,
            "hardware_confirmed": False,
            "gps_source": gps_source,
            "gps": {"latitude": gps.latitude, "longitude": gps.longitude} if gps is not None else None,
            "pump": telemetry.pump_on if telemetry is not None else None,
        },
        alerts=alerts,
    )
