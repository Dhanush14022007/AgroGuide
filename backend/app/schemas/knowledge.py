from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, Field


class EducationalArticleOut(BaseModel):
    id: str
    slug: str
    title: str
    summary: str
    content: str
    category: str
    language: str
    is_featured: bool
    publication_source: str
    publication_date: date
    applicable_region: str
    verification_status: str

    model_config = {"from_attributes": True}


class SupportInquiryCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: str = Field(..., min_length=5, max_length=255)
    mobile_number: Optional[str] = Field(None, max_length=20)
    subject: str = Field(..., min_length=3, max_length=200)
    message: str = Field(..., min_length=10, max_length=4000)


class SupportInquiryOut(BaseModel):
    id: str
    full_name: str
    email: str
    mobile_number: Optional[str] = None
    subject: str
    message: str
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class NotificationOut(BaseModel):
    id: str
    title: str
    message: str
    category: str
    is_read: bool
    created_at: datetime

    model_config = {"from_attributes": True}
