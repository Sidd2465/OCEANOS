import enum
import uuid
from datetime import datetime

from sqlalchemy import DateTime, Enum, Float, ForeignKey, Uuid, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.database import Base


class WaterQualityCategory(str, enum.Enum):
    EXCELLENT = "excellent"
    GOOD = "good"
    MODERATE = "moderate"
    POOR = "poor"
    UNAVAILABLE = "unavailable"


class WaterQualityAssessment(Base):
    __tablename__ = "water_quality_assessments"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    telemetry_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("telemetry_readings.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    score: Mapped[float | None] = mapped_column(Float, nullable=True)
    category: Mapped[WaterQualityCategory] = mapped_column(
        Enum(
            WaterQualityCategory,
            name="water_quality_category",
            values_callable=lambda cls: [item.value for item in cls],
        ),
        nullable=False,
    )
    parameter_results: Mapped[dict] = mapped_column(JSONB, nullable=False)
    formula: Mapped[str] = mapped_column(nullable=False)
    disclaimer: Mapped[str] = mapped_column(nullable=False)
    assessed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
    )
