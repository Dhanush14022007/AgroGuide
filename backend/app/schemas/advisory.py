from datetime import date, datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class AdvisoryCreateRequest(BaseModel):
    farm_id: Optional[str] = None
    farm_crop_id: Optional[str] = None
    crop_name: str = Field(..., min_length=2, max_length=120)
    crop_variety: Optional[str] = Field(None, max_length=120)
    growth_stage: str = Field(..., min_length=2, max_length=80)
    observed_pest_or_disease: str = Field(..., min_length=2, max_length=200)
    symptoms: str = Field(..., min_length=5, max_length=2000)
    pest_severity: Literal["low", "moderate", "high", "critical"]
    farm_location: str = Field(..., min_length=2, max_length=255)
    soil_type: Optional[str] = Field(None, max_length=80)
    previous_pesticide_usage: Optional[str] = Field(None, max_length=1000)
    farming_preference: Literal["organic", "conventional", "ipm_balanced"] = "ipm_balanced"


class AdvisoryReportOut(BaseModel):
    id: str
    user_id: str
    farm_id: Optional[str] = None
    farm_crop_id: Optional[str] = None
    crop_name: str
    crop_variety: Optional[str] = None
    growth_stage: str
    observed_pest_or_disease: str
    symptoms: str
    pest_severity: str
    farm_location: str
    soil_type: Optional[str] = None
    previous_pesticide_usage: Optional[str] = None
    farming_preference: str
    advisory_payload: Dict[str, Any]
    chemical_verification_status: str
    source_name: str
    applicable_region: str
    last_verified_date: date
    created_at: datetime

    model_config = {"from_attributes": True}


class OrganicAlternativeOut(BaseModel):
    id: str
    name: str
    name_kn: Optional[str] = None
    management_category: str
    input_classification: str
    description: str
    suitable_crops: str
    target_pest_or_purpose: str
    application_guidance: str
    benefits: str
    limitations: str
    precautions: str
    source_name: str
    applicable_region: str
    last_verified_date: date
    verification_status: str

    model_config = {"from_attributes": True}


class DiseaseRecordOut(BaseModel):
    id: str
    user_id: str
    farm_id: Optional[str] = None
    crop_type: str
    observed_symptoms: Optional[str] = None
    image_filename: str
    possible_diagnosis: str
    confidence_level: Optional[str] = None
    analysis_payload: Dict[str, Any]
    ai_model_used: str
    created_at: datetime

    model_config = {"from_attributes": True}
