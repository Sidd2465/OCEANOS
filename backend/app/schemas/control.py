from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field


class ControlCommandCreate(BaseModel):
    vessel_id: UUID | None = None
    command_type: Literal["pump", "propulsion", "steering", "emergency_stop", "mode"]
    payload: dict = Field(default_factory=dict)
    mode: Literal["simulated"] = "simulated"
    emergency_stop: bool = False


class ControlCommandResponse(BaseModel):
    model_config = {"from_attributes": True}
    id: UUID
    vessel_id: UUID | None
    command_type: Literal["pump", "propulsion", "steering", "emergency_stop", "mode"]
    payload: dict
    mode: Literal["simulated"]
    state: Literal["queued", "sent", "hardware_confirmed", "rejected", "cancelled"]
    hardware_confirmed: bool
    created_at: datetime
    sent_at: datetime | None
    confirmed_at: datetime | None


class ControlStateResponse(BaseModel):
    emergency_stop: bool
    pump_on: bool
    propulsion_state: Literal["standby", "simulated_running", "emergency_stopped"]
    hardware_confirmed: bool
