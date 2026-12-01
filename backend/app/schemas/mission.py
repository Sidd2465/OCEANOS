from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field


class MissionCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=500)
    vessel_id: UUID | None = None


class MissionStatusUpdate(BaseModel):
    status: Literal["planned", "in_progress", "paused", "completed", "cancelled"]


class WaypointCreate(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    altitude_m: float | None = None


class WaypointResponse(BaseModel):
    model_config = {"from_attributes": True}
    id: UUID
    sequence: int
    latitude: float
    longitude: float
    altitude_m: float | None
    visited: bool
    created_at: datetime


class MissionResponse(BaseModel):
    model_config = {"from_attributes": True}
    id: UUID
    name: str
    description: str | None
    status: Literal["planned", "in_progress", "paused", "completed", "cancelled"]
    software_status_note: str
    vessel_id: UUID | None
    started_at: datetime | None
    ended_at: datetime | None
    created_at: datetime
    waypoints: list[WaypointResponse] = []
    waypoint_count: int = 0


class GpsPositionCreate(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    accuracy_m: float | None = Field(default=None, ge=0)
    source: Literal["boat_gps", "browser_geolocation"]
    vessel_id: UUID | None = None
    mission_id: UUID | None = None


class GpsPositionResponse(BaseModel):
    model_config = {"from_attributes": True}
    latitude: float
    longitude: float
    accuracy_m: float | None
    source: Literal["boat_gps", "browser_geolocation"]
    recorded_at: datetime
