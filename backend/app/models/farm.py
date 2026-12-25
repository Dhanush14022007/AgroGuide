from datetime import date, datetime
from sqlalchemy import Date, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.user import new_uuid, utcnow


class Farm(Base):
    __tablename__ = "farms"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    farm_name: Mapped[str] = mapped_column(String(150), nullable=False)
    location: Mapped[str] = mapped_column(String(255), nullable=False)
    state: Mapped[str | None] = mapped_column(String(100), nullable=True)
    district: Mapped[str | None] = mapped_column(String(100), nullable=True)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    total_land_area: Mapped[float] = mapped_column(Float, nullable=False)
    area_unit: Mapped[str] = mapped_column(String(20), default="acres", nullable=False)
    soil_type: Mapped[str] = mapped_column(String(80), nullable=False)
    irrigation_type: Mapped[str] = mapped_column(String(80), nullable=False)
    farming_method: Mapped[str] = mapped_column(String(50), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="farms")
    crops: Mapped[list["FarmCrop"]] = relationship(back_populates="farm", cascade="all, delete-orphan")


class Crop(Base):
    __tablename__ = "crops"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    crop_name: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    crop_name_kn: Mapped[str | None] = mapped_column(String(150), nullable=True)
    scientific_name: Mapped[str | None] = mapped_column(String(150), nullable=True)
    category: Mapped[str] = mapped_column(String(80), nullable=False)
    season: Mapped[str] = mapped_column(String(80), nullable=False)
    optimal_ph_min: Mapped[float | None] = mapped_column(Float, nullable=True)
    optimal_ph_max: Mapped[float | None] = mapped_column(Float, nullable=True)
    typical_duration_days: Mapped[int | None] = mapped_column(Integer, nullable=True)
    common_pests: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    common_diseases: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    source_name: Mapped[str] = mapped_column(String(255), nullable=False)
    last_verified_date: Mapped[date] = mapped_column(Date, nullable=False)
    applicable_region: Mapped[str] = mapped_column(String(150), default="India", nullable=False)
    verification_status: Mapped[str] = mapped_column(String(40), default="verified", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class FarmCrop(Base):
    __tablename__ = "farm_crops"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    farm_id: Mapped[str] = mapped_column(String(36), ForeignKey("farms.id", ondelete="CASCADE"), index=True, nullable=False)
    crop_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("crops.id", ondelete="SET NULL"), nullable=True)
    crop_name: Mapped[str] = mapped_column(String(120), nullable=False)
    variety: Mapped[str] = mapped_column(String(120), nullable=False)
    sowing_date: Mapped[date] = mapped_column(Date, nullable=False)
    expected_harvest_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    growth_stage: Mapped[str] = mapped_column(String(80), nullable=False)
    current_condition: Mapped[str] = mapped_column(String(80), default="healthy", nullable=False)
    area_allocated: Mapped[float | None] = mapped_column(Float, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    farm: Mapped["Farm"] = relationship(back_populates="crops")
