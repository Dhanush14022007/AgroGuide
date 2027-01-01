from datetime import date, datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class SoilParameterInput(BaseModel):
    parameter_key: str
    value: float
    unit: str
    entry_source: Literal["extracted", "manual"] = "manual"


class SoilParameterOut(BaseModel):
    id: str
    parameter_key: str
    parameter_name: str
    value: float
    unit: str
    entry_source: str
    status: str
    interpretation: str
    reference_range: Optional[str] = None

    model_config = {"from_attributes": True}


class SoilAnalyzeRequest(BaseModel):
    farm_id: Optional[str] = None
    report_title: str = Field(..., min_length=2, max_length=200)
    soil_type: str = Field(..., min_length=2, max_length=80)
    farm_location: str = Field(..., min_length=2, max_length=255)
    intended_crop: str = Field(..., min_length=2, max_length=120)
    parameters: List[SoilParameterInput] = Field(..., min_length=1)


class SoilReportOut(BaseModel):
    id: str
    user_id: str
    farm_id: Optional[str] = None
    report_title: str
    soil_type: str
    farm_location: str
    intended_crop: str
    file_name: Optional[str] = None
    file_mime_type: Optional[str] = None
    extraction_status: str
    completeness_warning: Optional[str] = None
    overall_health_score: Optional[int] = None
    summary_report: Dict[str, Any]
    source_name: str
    last_verified_date: date
    created_at: datetime
    parameters: List[SoilParameterOut] = []

    model_config = {"from_attributes": True}


class SoilExtractResponse(BaseModel):
    extraction_status: str
    file_name: str
    file_mime_type: str
    extracted_parameters: List[SoilParameterInput]
    completeness_warning: Optional[str] = None
    raw_text_preview: Optional[str] = None
    ai_note: Optional[str] = None
