from datetime import datetime
from typing import Literal

from pydantic import BaseModel


class DashboardTelemetry(BaseModel):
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


class DashboardWaterQuality(BaseModel):
    score: float | None
    category: Literal["excellent", "good", "moderate", "poor", "unavailable"]
    parameters: dict
    formula: str
    disclaimer: str
    assessed_at: datetime


class DashboardSensorStatus(BaseModel):
    connected: bool
    source: Literal["usb", "simulation", "api", "unavailable"]
    latest_received_at: datetime | None


class DashboardSnapshot(BaseModel):
    telemetry: DashboardTelemetry | None
    water_quality: DashboardWaterQuality | None
    history: list[DashboardTelemetry]
    sensor_status: DashboardSensorStatus
    vessel_status: dict
    alerts: list[str]
