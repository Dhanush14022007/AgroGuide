from datetime import date, datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class FarmCreate(BaseModel):
    farm_name: str = Field(..., min_length=2, max_length=150)
    location: str = Field(..., min_length=2, max_length=255)
    state: Optional[str] = None
    district: Optional[str] = None
    latitude: Optional[float] = Field(None, ge=-90, le=90)
    longitude: Optional[float] = Field(None, ge=-180, le=180)
    total_land_area: float = Field(..., gt=0)
    area_unit: str = Field("acres", max_length=20)
    soil_type: str = Field(..., min_length=2, max_length=80)
    irrigation_type: str = Field(..., min_length=2, max_length=80)
    farming_method: Literal["organic", "conventional", "integrated", "in_conversion"]


class FarmUpdate(BaseModel):
    farm_name: Optional[str] = Field(None, min_length=2, max_length=150)
    location: Optional[str] = Field(None, min_length=2, max_length=255)
    state: Optional[str] = None
    district: Optional[str] = None
    latitude: Optional[float] = Field(None, ge=-90, le=90)
    longitude: Optional[float] = Field(None, ge=-180, le=180)
    total_land_area: Optional[float] = Field(None, gt=0)
    area_unit: Optional[str] = None
    soil_type: Optional[str] = None
    irrigation_type: Optional[str] = None
    farming_method: Optional[Literal["organic", "conventional", "integrated", "in_conversion"]] = None


class FarmOut(BaseModel):
    id: str
    user_id: str
    farm_name: str
    location: str
    state: Optional[str] = None
    district: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    total_land_area: float
    area_unit: str
    soil_type: str
    irrigation_type: str
    farming_method: str
    created_at: datetime

    model_config = {"from_attributes": True}


class FarmCropCreate(BaseModel):
    farm_id: str
    crop_name: str = Field(..., min_length=2, max_length=120)
    variety: str = Field(..., min_length=1, max_length=120)
    sowing_date: date
    expected_harvest_date: Optional[date] = None
    growth_stage: str = Field(..., min_length=2, max_length=80)
    current_condition: str = Field("healthy", max_length=80)
    area_allocated: Optional[float] = Field(None, gt=0)
    notes: Optional[str] = None


class FarmCropUpdate(BaseModel):
    crop_name: Optional[str] = None
    variety: Optional[str] = None
    sowing_date: Optional[date] = None
    expected_harvest_date: Optional[date] = None
    growth_stage: Optional[str] = None
    current_condition: Optional[str] = None
    area_allocated: Optional[float] = Field(None, gt=0)
    notes: Optional[str] = None


class FarmCropOut(BaseModel):
    id: str
    user_id: str
    farm_id: str
    crop_id: Optional[str] = None
    crop_name: str
    variety: str
    sowing_date: date
    expected_harvest_date: Optional[date] = None
    growth_stage: str
    current_condition: str
    area_allocated: Optional[float] = None
    notes: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class CropCatalogOut(BaseModel):
    id: str
    crop_name: str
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
    applicable_region: str
    verification_status: str

    model_config = {"from_attributes": True}
