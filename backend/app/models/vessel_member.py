
import uuid

from sqlalchemy import DateTime, Enum, ForeignKey, Uuid, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.database import Base
from app.models.user import UserRole

import enum

class VesselRole(str, enum.Enum):
    OPERATOR = "operator"
    VIEWER = "viewer"

class VesselMember(Base):
    __tablename__ = "vessel_members"

    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "vessel_id",
            name="uq_user_vessel"
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    vessel_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("vessels.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    vessel_role: Mapped[VesselRole] = mapped_column(
        Enum(
            VesselRole,
            name="vessel_member_role",
            values_callable=lambda enum_cls: [item.value for item in enum_cls]
        ),
        default=VesselRole.VIEWER,
        nullable=False
    )

    joined_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
