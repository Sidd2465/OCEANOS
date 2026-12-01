from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel


class ParameterResult(BaseModel):
    name: Literal["ph", "tds", "turbidity", "temperature"]
    status: Literal["normal", "caution", "poor", "unavailable"]
    value: float | None
    threshold: str
    explanation: str
    score: float | None


class WaterQualityRequest(BaseModel):
    temperature_c: float | None = None
    ph: float | None = None
    tds_ppm: float | None = None
    turbidity_ntu: float | None = None
    telemetry_id: UUID | None = None


class WaterQualityResponse(BaseModel):
    id: UUID | None = None
    telemetry_id: UUID | None = None
    score: float | None
    category: Literal["excellent", "good", "moderate", "poor", "unavailable"]
    parameters: dict[str, ParameterResult]
    formula: str
    disclaimer: str
    assessed_at: datetime | None = None


class WaterQualityHistoryResponse(BaseModel):
    items: list[WaterQualityResponse]
    count: int
