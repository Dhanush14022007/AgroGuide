from datetime import date
from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class AdminCropCreate(BaseModel):
    crop_name: str = Field(..., min_length=2, max_length=120)
    crop_name_kn: Optional[str] = None
    scientific_name: Optional[str] = None
    category: str
    season: str
    optimal_ph_min: Optional[float] = None
    optimal_ph_max: Optional[float] = None
    typical_duration_days: Optional[int] = None
    common_pests: List[str] = []
    common_diseases: List[str] = []
    source_name: str
    last_verified_date: date
    applicable_region: str = "India"
    verification_status: str = "verified"


class AdminPesticideProductCreate(BaseModel):
    product_name: str
    active_ingredient: str
    formulation: str
    category: Literal["insecticide", "fungicide", "herbicide", "biopesticide", "botanical", "acaricide"]
    is_bio_or_botanical: bool = False
    toxicity_class: Optional[str] = None
    ppe_requirements: str
    environmental_precautions: str
    pollinator_precautions: str
    legal_restrictions: str
    source_name: str
    last_verified_date: date
    verification_status: str = "verified"


class AdminPesticideRegistrationCreate(BaseModel):
    product_id: str
    approved_crop: str
    approved_pest_or_disease: str
    label_dosage: Optional[str] = None
    dilution_and_application: str
    pre_harvest_interval_days: Optional[int] = None
    re_entry_interval_hours: Optional[int] = None
    label_directions_summary: str
    applicable_region: str = "India (CIB&RC Approved)"
    source_name: str
    last_verified_date: date
    verification_status: Literal["verified", "needs_label_check", "restricted"] = "verified"


class AdminOrganicAlternativeCreate(BaseModel):
    name: str
    name_kn: Optional[str] = None
    management_category: Literal["pest_management", "soil_management", "disease_management"]
    input_classification: Literal["traditional_practice", "biological_input", "npop_permitted_input"]
    description: str
    suitable_crops: str
    target_pest_or_purpose: str
    application_guidance: str
    benefits: str
    limitations: str
    precautions: str
    source_name: str
    applicable_region: str = "India"
    last_verified_date: date
    verification_status: str = "verified"


class AdminArticleCreate(BaseModel):
    slug: str
    title: str
    summary: str
    content: str
    category: str
    language: Literal["en", "kn"] = "en"
    is_featured: bool = False
    publication_source: str
    publication_date: date
    applicable_region: str = "India"
    verification_status: str = "verified"


class AdminFarmerStatusUpdate(BaseModel):
    is_active: bool
