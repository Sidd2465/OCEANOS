from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class TelemetryReadingCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    packet_sequence: int | None = Field(default=None, ge=0)
    temperature_c: float | None = None
    ph: float | None = None
    tds_ppm: float | None = Field(default=None, ge=0)
    turbidity_ntu: float | None = Field(default=None, ge=0)
    roll_deg: float | None = None
    pitch_deg: float | None = None
    acceleration_x: float | None = None
    acceleration_y: float | None = None
    acceleration_z: float | None = None
    pump_on: bool | None = None
    rssi_dbm: float | None = None
    snr_db: float | None = None
    source: Literal["usb", "api"] = "usb"
    mission_id: UUID | None = None
    received_at: datetime | None = None

    @field_validator("temperature_c")
    @classmethod
    def validate_temperature(cls, value: float | None) -> float | None:
        if value is not None and not -100 <= value <= 100:
            raise ValueError("Temperature must be between -100 and 100 C.")
        return value

    @field_validator("ph")
    @classmethod
    def validate_ph(cls, value: float | None) -> float | None:
        if value is not None and not 0 <= value <= 14:
            raise ValueError("pH must be between 0 and 14.")
        return value

    @model_validator(mode="after")
    def require_sensor_reading(self) -> "TelemetryReadingCreate":
        values = (
            self.temperature_c,
            self.ph,
            self.tds_ppm,
            self.turbidity_ntu,
        )
        if not any(value is not None for value in values):
            raise ValueError("At least one water-quality sensor reading is required.")
        return self


class TelemetryReadingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    packet_sequence: int | None
    temperature_c: float | None
    ph: float | None
    tds_ppm: float | None
    turbidity_ntu: float | None
    roll_deg: float | None
    pitch_deg: float | None
    acceleration_x: float | None
    acceleration_y: float | None
    acceleration_z: float | None
    pump_on: bool | None
    rssi_dbm: float | None
    snr_db: float | None
    source: Literal["usb", "simulation", "api"]
    received_at: datetime


class TelemetryHistoryResponse(BaseModel):
    items: list[TelemetryReadingResponse]
    count: int
