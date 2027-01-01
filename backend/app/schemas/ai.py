from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class ChatCreateConversationRequest(BaseModel):
    title: Optional[str] = Field("Agricultural Advisory Chat", max_length=200)
    language: Literal["en", "kn"] = "en"
    context_enabled: bool = True


class ChatSendMessageRequest(BaseModel):
    conversation_id: Optional[str] = None
    message: str = Field(..., min_length=1, max_length=4000)
    language: Literal["en", "kn"] = "en"
    context_enabled: bool = True


class ChatMessageOut(BaseModel):
    id: str
    conversation_id: str
    sender: str
    content: str
    metadata_json: Dict[str, Any] = {}
    created_at: datetime

    model_config = {"from_attributes": True}


class ChatConversationOut(BaseModel):
    id: str
    title: str
    language: str
    context_enabled: bool
    created_at: datetime
    updated_at: datetime
    messages: List[ChatMessageOut] = []

    model_config = {"from_attributes": True}
