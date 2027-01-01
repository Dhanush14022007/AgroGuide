from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, EmailStr, Field


class FarmerRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    mobile_number: str = Field(..., min_length=8, max_length=20)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    state: str = Field(..., min_length=2, max_length=100)
    district: str = Field(..., min_length=2, max_length=100)
    village: str = Field(..., min_length=2, max_length=120)
    preferred_language: Literal["en", "kn"] = "en"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(..., min_length=10)
    new_password: str = Field(..., min_length=6, max_length=128)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=6, max_length=128)


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=150)
    mobile_number: Optional[str] = Field(None, min_length=8, max_length=20)
    state: Optional[str] = Field(None, min_length=2, max_length=100)
    district: Optional[str] = Field(None, min_length=2, max_length=100)
    village: Optional[str] = Field(None, min_length=2, max_length=120)
    preferred_language: Optional[Literal["en", "kn"]] = None
    experience_years: Optional[int] = Field(None, ge=0, le=80)


class FarmerProfileOut(BaseModel):
    id: str
    full_name: str
    state: str
    district: str
    village: str
    preferred_language: str
    experience_years: int

    model_config = {"from_attributes": True}


class UserOut(BaseModel):
    id: str
    email: str
    mobile_number: str
    role: str
    is_active: bool
    created_at: datetime
    profile: Optional[FarmerProfileOut] = None

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
