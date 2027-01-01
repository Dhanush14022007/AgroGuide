from datetime import date, datetime, timezone
from sqlalchemy import Date, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.user import new_uuid, utcnow


class SoilReport(Base):
    __tablename__ = "soil_reports"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    farm_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("farms.id", ondelete="SET NULL"), nullable=True)
    report_title: Mapped[str] = mapped_column(String(200), nullable=False)
    soil_type: Mapped[str] = mapped_column(String(80), nullable=False)
    farm_location: Mapped[str] = mapped_column(String(255), nullable=False)
    intended_crop: Mapped[str] = mapped_column(String(120), nullable=False)
    file_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    file_path: Mapped[str | None] = mapped_column(String(500), nullable=True)
    file_mime_type: Mapped[str | None] = mapped_column(String(100), nullable=True)
    extraction_status: Mapped[str] = mapped_column(String(40), default="manual", nullable=False)
    completeness_warning: Mapped[str | None] = mapped_column(Text, nullable=True)
    overall_health_score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    summary_report: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    source_name: Mapped[str] = mapped_column(String(255), default="ICAR / Soil Health Card Portal Standards (DAC&FW)", nullable=False)
    last_verified_date: Mapped[date] = mapped_column(Date, default=lambda: datetime.now(timezone.utc).date(), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    parameters: Mapped[list["SoilParameter"]] = relationship(back_populates="soil_report", cascade="all, delete-orphan")


class SoilParameter(Base):
    __tablename__ = "soil_parameters"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    soil_report_id: Mapped[str] = mapped_column(String(36), ForeignKey("soil_reports.id", ondelete="CASCADE"), index=True, nullable=False)
    parameter_key: Mapped[str] = mapped_column(String(40), nullable=False)
    parameter_name: Mapped[str] = mapped_column(String(100), nullable=False)
    value: Mapped[float] = mapped_column(Float, nullable=False)
    unit: Mapped[str] = mapped_column(String(30), nullable=False)
    entry_source: Mapped[str] = mapped_column(String(20), nullable=False)  # extracted | manual
    status: Mapped[str] = mapped_column(String(30), nullable=False)
    interpretation: Mapped[str] = mapped_column(Text, nullable=False)
    reference_range: Mapped[str | None] = mapped_column(String(100), nullable=True)

    soil_report: Mapped["SoilReport"] = relationship(back_populates="parameters")
