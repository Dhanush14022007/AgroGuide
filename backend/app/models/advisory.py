from datetime import date, datetime, timezone
from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.user import new_uuid, utcnow


class AdvisoryReport(Base):
    __tablename__ = "advisory_reports"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    farm_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("farms.id", ondelete="SET NULL"), nullable=True)
    farm_crop_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("farm_crops.id", ondelete="SET NULL"), nullable=True)
    crop_name: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    crop_variety: Mapped[str | None] = mapped_column(String(120), nullable=True)
    growth_stage: Mapped[str] = mapped_column(String(80), nullable=False)
    observed_pest_or_disease: Mapped[str] = mapped_column(String(200), nullable=False)
    symptoms: Mapped[str] = mapped_column(Text, nullable=False)
    pest_severity: Mapped[str] = mapped_column(String(40), nullable=False)
    farm_location: Mapped[str] = mapped_column(String(255), nullable=False)
    soil_type: Mapped[str | None] = mapped_column(String(80), nullable=True)
    previous_pesticide_usage: Mapped[str | None] = mapped_column(Text, nullable=True)
    farming_preference: Mapped[str] = mapped_column(String(40), nullable=False)
    advisory_payload: Mapped[dict] = mapped_column(JSON, nullable=False)
    chemical_verification_status: Mapped[str] = mapped_column(String(50), nullable=False)
    source_name: Mapped[str] = mapped_column(String(255), nullable=False)
    applicable_region: Mapped[str] = mapped_column(String(150), default="India", nullable=False)
    last_verified_date: Mapped[date] = mapped_column(Date, default=lambda: datetime.now(timezone.utc).date(), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class PesticideProduct(Base):
    __tablename__ = "pesticide_products"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    product_name: Mapped[str] = mapped_column(String(200), nullable=False)
    active_ingredient: Mapped[str] = mapped_column(String(200), index=True, nullable=False)
    formulation: Mapped[str] = mapped_column(String(80), nullable=False)
    category: Mapped[str] = mapped_column(String(60), nullable=False)
    is_bio_or_botanical: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    toxicity_class: Mapped[str | None] = mapped_column(String(60), nullable=True)
    ppe_requirements: Mapped[str] = mapped_column(Text, nullable=False)
    environmental_precautions: Mapped[str] = mapped_column(Text, nullable=False)
    pollinator_precautions: Mapped[str] = mapped_column(Text, nullable=False)
    legal_restrictions: Mapped[str] = mapped_column(Text, nullable=False)
    source_name: Mapped[str] = mapped_column(String(255), nullable=False)
    last_verified_date: Mapped[date] = mapped_column(Date, nullable=False)
    verification_status: Mapped[str] = mapped_column(String(40), default="verified", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    registrations: Mapped[list["PesticideRegistration"]] = relationship(back_populates="product", cascade="all, delete-orphan")


class PesticideRegistration(Base):
    __tablename__ = "pesticide_registrations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    product_id: Mapped[str] = mapped_column(String(36), ForeignKey("pesticide_products.id", ondelete="CASCADE"), nullable=False)
    approved_crop: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    approved_pest_or_disease: Mapped[str] = mapped_column(String(200), index=True, nullable=False)
    label_dosage: Mapped[str | None] = mapped_column(String(200), nullable=True)
    dilution_and_application: Mapped[str] = mapped_column(Text, nullable=False)
    pre_harvest_interval_days: Mapped[int | None] = mapped_column(Integer, nullable=True)
    re_entry_interval_hours: Mapped[int | None] = mapped_column(Integer, nullable=True)
    label_directions_summary: Mapped[str] = mapped_column(Text, nullable=False)
    applicable_region: Mapped[str] = mapped_column(String(150), default="India (CIB&RC Approved)", nullable=False)
    source_name: Mapped[str] = mapped_column(String(255), nullable=False)
    last_verified_date: Mapped[date] = mapped_column(Date, nullable=False)
    verification_status: Mapped[str] = mapped_column(String(40), default="verified", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    product: Mapped["PesticideProduct"] = relationship(back_populates="registrations")


class OrganicAlternative(Base):
    __tablename__ = "organic_alternatives"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    name: Mapped[str] = mapped_column(String(180), nullable=False)
    name_kn: Mapped[str | None] = mapped_column(String(200), nullable=True)
    management_category: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    input_classification: Mapped[str] = mapped_column(String(50), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    suitable_crops: Mapped[str] = mapped_column(Text, nullable=False)
    target_pest_or_purpose: Mapped[str] = mapped_column(Text, nullable=False)
    application_guidance: Mapped[str] = mapped_column(Text, nullable=False)
    benefits: Mapped[str] = mapped_column(Text, nullable=False)
    limitations: Mapped[str] = mapped_column(Text, nullable=False)
    precautions: Mapped[str] = mapped_column(Text, nullable=False)
    source_name: Mapped[str] = mapped_column(String(255), nullable=False)
    applicable_region: Mapped[str] = mapped_column(String(150), default="India", nullable=False)
    last_verified_date: Mapped[date] = mapped_column(Date, nullable=False)
    verification_status: Mapped[str] = mapped_column(String(40), default="verified", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class DiseaseRecord(Base):
    __tablename__ = "disease_records"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    farm_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("farms.id", ondelete="SET NULL"), nullable=True)
    crop_type: Mapped[str] = mapped_column(String(120), nullable=False)
    observed_symptoms: Mapped[str | None] = mapped_column(Text, nullable=True)
    image_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    image_path: Mapped[str] = mapped_column(String(500), nullable=False)
    possible_diagnosis: Mapped[str] = mapped_column(String(255), nullable=False)
    confidence_level: Mapped[str | None] = mapped_column(String(50), nullable=True)
    analysis_payload: Mapped[dict] = mapped_column(JSON, nullable=False)
    ai_model_used: Mapped[str] = mapped_column(String(80), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
