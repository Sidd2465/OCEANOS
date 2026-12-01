from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class AnalyticsReading(BaseModel):
    id: UUID
    packet_sequence: int | None
    temperature_c: float | None
    ph: float | None
    tds_ppm: float | None
    turbidity_ntu: float | None
    pump_on: bool | None
    rssi_dbm: float | None
    snr_db: float | None
    source: str
    received_at: datetime


class AnalyticsAssessment(BaseModel):
    id: UUID
    score: float | None
    category: str
    formula: str
    disclaimer: str
    assessed_at: datetime


class AnalyticsSummary(BaseModel):
    reading_count: int
    assessment_count: int
    mission_count: int
    gps_source: str
    average_temperature_c: float | None
    average_ph: float | None
    average_tds_ppm: float | None
    average_turbidity_ntu: float | None
    average_assessment_score: float | None


class AnalyticsResponse(BaseModel):
    start: datetime
    end: datetime
    readings: list[AnalyticsReading]
    assessments: list[AnalyticsAssessment]
    mission_ids: list[UUID]
    gps_positions: list[dict]
    summary: AnalyticsSummary
