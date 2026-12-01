from datetime import datetime, time, timezone
from io import BytesIO
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.database import get_db
from app.models.mission import GpsPosition, GpsSource, Mission
from app.models.telemetry import TelemetryReading
from app.models.user import User
from app.models.water_quality import WaterQualityAssessment
from app.schemas.analytics import (
    AnalyticsAssessment,
    AnalyticsReading,
    AnalyticsResponse,
    AnalyticsSummary,
)

router = APIRouter(prefix="/analytics", tags=["analytics"])


def _average(values: list[float | None]) -> float | None:
    present = [value for value in values if value is not None]
    return round(sum(present) / len(present), 2) if present else None


def _range(
    start: datetime | None,
    end: datetime | None,
) -> tuple[datetime, datetime]:
    now = datetime.now(timezone.utc)
    start_value = start or now.replace(hour=0, minute=0, second=0, microsecond=0)
    end_value = end or now
    if start_value.tzinfo is None:
        start_value = start_value.replace(tzinfo=timezone.utc)
    if end_value.tzinfo is None:
        end_value = end_value.replace(tzinfo=timezone.utc)
    if start_value > end_value:
        raise ValueError("start must be before end")
    return start_value, end_value


@router.get("", response_model=AnalyticsResponse)
def analytics(
    start: datetime | None = None,
    end: datetime | None = None,
    mission_id: UUID | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> AnalyticsResponse:
    start_value, end_value = _range(start, end)
    reading_statement = (
        select(TelemetryReading)
        .where(
            TelemetryReading.user_id == user.id,
            TelemetryReading.received_at >= start_value,
            TelemetryReading.received_at <= end_value,
        )
        .order_by(TelemetryReading.received_at.asc())
    )
    if mission_id is not None:
        reading_statement = reading_statement.where(TelemetryReading.mission_id == mission_id)
    readings = list(db.scalars(reading_statement.limit(1000)).all())

    assessment_ids = [reading.id for reading in readings]
    assessment_statement = (
        select(WaterQualityAssessment)
        .where(
            WaterQualityAssessment.user_id == user.id,
            WaterQualityAssessment.assessed_at >= start_value,
            WaterQualityAssessment.assessed_at <= end_value,
        )
        .order_by(WaterQualityAssessment.assessed_at.asc())
    )
    if assessment_ids:
        assessment_statement = assessment_statement.where(
            WaterQualityAssessment.telemetry_id.in_(assessment_ids)
        )
    assessments = list(db.scalars(assessment_statement.limit(1000)).all())

    mission_statement = (
        select(Mission)
        .where(
            Mission.user_id == user.id,
            Mission.created_at >= start_value,
            Mission.created_at <= end_value,
        )
        .order_by(Mission.created_at.desc())
    )
    if mission_id is not None:
        mission_statement = mission_statement.where(Mission.id == mission_id)
    missions = list(db.scalars(mission_statement.limit(100)).all())

    gps_statement = (
        select(GpsPosition)
        .where(
            GpsPosition.user_id == user.id,
            GpsPosition.recorded_at >= start_value,
            GpsPosition.recorded_at <= end_value,
        )
        .order_by(GpsPosition.recorded_at.asc())
        .limit(1000)
    )
    gps_positions = list(db.scalars(gps_statement).all())
    gps_source = "boat_gps" if any(position.source == GpsSource.BOAT for position in gps_positions) else (
        "browser_geolocation" if gps_positions else "unavailable"
    )

    return AnalyticsResponse(
        start=start_value,
        end=end_value,
        readings=[
            AnalyticsReading(
                id=reading.id,
                packet_sequence=reading.packet_sequence,
                temperature_c=reading.temperature_c,
                ph=reading.ph,
                tds_ppm=reading.tds_ppm,
                turbidity_ntu=reading.turbidity_ntu,
                pump_on=reading.pump_on,
                rssi_dbm=reading.rssi_dbm,
                snr_db=reading.snr_db,
                source=reading.source.value,
                received_at=reading.received_at,
            )
            for reading in readings
        ],
        assessments=[
            AnalyticsAssessment(
                id=assessment.id,
                score=assessment.score,
                category=assessment.category.value,
                formula=assessment.formula,
                disclaimer=assessment.disclaimer,
                assessed_at=assessment.assessed_at,
            )
            for assessment in assessments
        ],
        mission_ids=[mission.id for mission in missions],
        gps_positions=[
            {
                "latitude": position.latitude,
                "longitude": position.longitude,
                "source": position.source.value,
                "recorded_at": position.recorded_at.isoformat(),
            }
            for position in gps_positions
        ],
        summary=AnalyticsSummary(
            reading_count=len(readings),
            assessment_count=len(assessments),
            mission_count=len(missions),
            gps_source=gps_source,
            average_temperature_c=_average([reading.temperature_c for reading in readings]),
            average_ph=_average([reading.ph for reading in readings]),
            average_tds_ppm=_average([reading.tds_ppm for reading in readings]),
            average_turbidity_ntu=_average([reading.turbidity_ntu for reading in readings]),
            average_assessment_score=_average([assessment.score for assessment in assessments]),
        ),
    )


@router.get("/report")
def generate_report(
    start: datetime,
    end: datetime,
    mission_id: UUID | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> StreamingResponse:
    start_value, end_value = _range(start, end)
    analytics_data = analytics(start_value, end_value, mission_id, db, user)

    buffer = BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter
    pdf.setTitle("OCEANOS Sensor and Mission Report")
    pdf.setFillColor(colors.HexColor("#063b48"))
    pdf.rect(0, height - 80, width, 80, fill=1, stroke=0)
    pdf.setFillColor(colors.white)
    pdf.setFont("Helvetica-Bold", 20)
    pdf.drawString(40, height - 48, "OCEANOS")
    pdf.setFont("Helvetica", 10)
    pdf.drawString(40, height - 65, "Ocean Operations Report")
    pdf.setFillColor(colors.black)
    pdf.setFont("Helvetica", 9)
    pdf.drawString(40, height - 105, f"Generated: {datetime.now(timezone.utc).isoformat()}")
    pdf.drawString(40, height - 122, f"Selected period: {start_value.isoformat()} to {end_value.isoformat()}")
    pdf.drawString(40, height - 139, f"Data source: database; mission filter: {mission_id or 'All missions'}")

    y = height - 170
    pdf.setFont("Helvetica-Bold", 12)
    pdf.drawString(40, y, "Summary")
    y -= 18
    pdf.setFont("Helvetica", 10)
    summary = analytics_data.summary
    lines = [
        f"Telemetry readings: {summary.reading_count}",
        f"Water-quality assessments: {summary.assessment_count}",
        f"Missions: {summary.mission_count}",
        f"GPS source: {summary.gps_source}",
        f"Average pH: {summary.average_ph if summary.average_ph is not None else 'Missing'}",
        f"Average TDS: {summary.average_tds_ppm if summary.average_tds_ppm is not None else 'Missing'} ppm",
        f"Average turbidity: {summary.average_turbidity_ntu if summary.average_turbidity_ntu is not None else 'Missing'} NTU",
        f"Average temperature: {summary.average_temperature_c if summary.average_temperature_c is not None else 'Missing'} C",
        f"Average assessment score: {summary.average_assessment_score if summary.average_assessment_score is not None else 'Missing'}",
    ]
    for line in lines:
        pdf.drawString(50, y, line)
        y -= 15

    y -= 8
    pdf.setFont("Helvetica-Bold", 12)
    pdf.drawString(40, y, "Latest sensor readings")
    y -= 18
    pdf.setFont("Helvetica", 9)
    if analytics_data.readings:
        latest = analytics_data.readings[-1]
        reading_lines = [
            f"Timestamp: {latest.received_at.isoformat()}",
            f"Temperature: {latest.temperature_c if latest.temperature_c is not None else 'Missing'} C",
            f"pH: {latest.ph if latest.ph is not None else 'Missing'}",
            f"TDS: {latest.tds_ppm if latest.tds_ppm is not None else 'Missing'} ppm",
            f"Turbidity: {latest.turbidity_ntu if latest.turbidity_ntu is not None else 'Missing'} NTU",
            f"Pump: {'ON' if latest.pump_on else 'OFF' if latest.pump_on is not None else 'Missing'}",
            f"RSSI/SNR: {latest.rssi_dbm if latest.rssi_dbm is not None else 'Missing'} / {latest.snr_db if latest.snr_db is not None else 'Missing'}",
        ]
    else:
        reading_lines = ["No telemetry readings found in the selected period."]
    for line in reading_lines:
        pdf.drawString(50, y, line)
        y -= 14

    y -= 8
    pdf.setFont("Helvetica-Bold", 12)
    pdf.drawString(40, y, "Water-quality assessments")
    y -= 18
    pdf.setFont("Helvetica", 9)
    if analytics_data.assessments:
        for assessment in analytics_data.assessments[-10:]:
            line = f"{assessment.assessed_at.isoformat()} - {assessment.category} - score {assessment.score if assessment.score is not None else 'Unavailable'}"
            pdf.drawString(50, y, line)
            y -= 13
        pdf.drawString(50, y - 5, analytics_data.assessments[-1].disclaimer)
        y -= 25
    else:
        pdf.drawString(50, y, "No water-quality assessments found in the selected period.")
        y -= 14

    y -= 8
    pdf.setFont("Helvetica-Bold", 12)
    pdf.drawString(40, y, "GPS data")
    y -= 18
    pdf.setFont("Helvetica", 9)
    if analytics_data.gps_positions:
        for position in analytics_data.gps_positions[-10:]:
            pdf.drawString(
                50,
                y,
                f"{position['recorded_at']} - {position['source']} - {position['latitude']}, {position['longitude']}",
            )
            y -= 13
    else:
        pdf.drawString(50, y, "No GPS positions found. Laptop location is not boat GPS.")
        y -= 14

    if analytics_data.readings:
        if y < 130:
            pdf.showPage()
            y = 760
        pdf.setFont("Helvetica-Bold", 12)
        pdf.drawString(40, y, "Telemetry trend")
        y -= 20
        chart_values = [
            reading.ph
            for reading in analytics_data.readings
            if reading.ph is not None
        ]
        if chart_values:
            chart_x = 50
            chart_y = y - 90
            chart_width = 500
            chart_height = 80
            pdf.setStrokeColor(colors.HexColor("#9ad7d0"))
            pdf.setFillColor(colors.HexColor("#effafa"))
            pdf.rect(chart_x, chart_y, chart_width, chart_height, fill=1, stroke=1)
            min_value = min(chart_values)
            max_value = max(chart_values)
            span = max(max_value - min_value, 0.1)
            points = []
            for index, value in enumerate(chart_values[-50:]):
                x = chart_x + (index / max(len(chart_values[-50:]) - 1, 1)) * chart_width
                graph_y = chart_y + ((value - min_value) / span) * chart_height
                points.append((x, graph_y))
            pdf.setStrokeColor(colors.HexColor("#087f78"))
            pdf.setLineWidth(2)
            if len(points) == 1:
                pdf.circle(points[0][0], points[0][1], 3, fill=1, stroke=0)
            else:
                pdf.lines([(p1[0], p1[1], p2[0], p2[1]) for p1, p2 in zip(points, points[1:])])
            pdf.setFillColor(colors.black)
            pdf.setFont("Helvetica", 8)
            pdf.drawString(chart_x, chart_y - 12, f"pH trend (n={len(chart_values)}, range {min_value:g}-{max_value:g})")

    pdf.save()
    buffer.seek(0)
    filename = f"oceanos-report-{start_value.date()}-{end_value.date()}.pdf"
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
