import enum
import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, ForeignKey, String, Uuid, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.database import Base


class ControlCommandType(str, enum.Enum):
    PUMP = "pump"
    PROPULSION = "propulsion"
    STEERING = "steering"
    EMERGENCY_STOP = "emergency_stop"
    MODE = "mode"


class ControlCommandState(str, enum.Enum):
    QUEUED = "queued"
    SENT = "sent"
    HARDWARE_CONFIRMED = "hardware_confirmed"
    REJECTED = "rejected"
    CANCELLED = "cancelled"


class ControlCommand(Base):
    __tablename__ = "control_commands"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    vessel_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("vessels.id", ondelete="SET NULL"), nullable=True, index=True
    )
    command_type: Mapped[ControlCommandType] = mapped_column(
        Enum(ControlCommandType, name="control_command_type",
             values_callable=lambda cls: [item.value for item in cls]),
        nullable=False,
    )
    payload: Mapped[dict] = mapped_column(JSONB, nullable=False)
    mode: Mapped[str] = mapped_column(String(30), nullable=False, default="simulated")
    state: Mapped[ControlCommandState] = mapped_column(
        Enum(ControlCommandState, name="control_command_state",
             values_callable=lambda cls: [item.value for item in cls]),
        default=ControlCommandState.QUEUED,
        nullable=False,
    )
    hardware_confirmed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False, index=True
    )
    sent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    confirmed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
