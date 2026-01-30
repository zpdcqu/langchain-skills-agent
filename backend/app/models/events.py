"""
WebSocket Event Models

Defines the message types and structures for WebSocket communication
between the FastAPI backend and React frontend.
"""

from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, Field, ConfigDict
from enum import Enum


class MessageType(str, Enum):
    """WebSocket message types"""
    CONNECT = "connect"
    CONNECTED = "connected"
    MESSAGE = "message"
    EVENT = "event"
    ERROR = "error"


class EventType(str, Enum):
    """Stream event types from agent"""
    THINKING = "thinking"
    TEXT = "text"
    TOOL_CALL = "tool_call"
    TOOL_RESULT = "tool_result"
    DONE = "done"
    ERROR = "error"


# === Client → Server Messages ===

class AgentConfig(BaseModel):
    """Agent configuration"""
    model: Optional[str] = Field(default=None, description="Model name (e.g., claude-sonnet-4-5-20250929)")
    enable_thinking: bool = Field(default=True, alias="enableThinking", description="Enable Extended Thinking")
    thinking_budget: int = Field(default=10000, alias="thinkingBudget", description="Thinking token budget")
    max_tokens: int = Field(default=16000, alias="maxTokens", description="Max tokens")

    model_config = ConfigDict(populate_by_name=True)


class ConnectRequest(BaseModel):
    """Initial connection request"""
    session_id: str = Field(default="", alias="sessionId", description="Session ID for conversation history")
    config: Optional[AgentConfig] = None

    model_config = ConfigDict(populate_by_name=True)


class MessageRequest(BaseModel):
    """User message request"""
    content: str = Field(..., description="User message content")
    thread_id: str = Field(default="default", alias="threadId", description="Thread ID for conversation history")

    model_config = ConfigDict(populate_by_name=True)


class ClientMessage(BaseModel):
    """Wrapper for all client messages"""
    type: MessageType
    data: Any = Field(default=None, description="Message data (varies by type)")


# === Server → Client Messages ===

class SkillInfo(BaseModel):
    """Information about a discovered skill"""
    name: str
    description: str
    path: str


class ConnectedResponse(BaseModel):
    """Response to successful connection"""
    sessionId: str
    skills: list[SkillInfo]


class ToolCallPayload(BaseModel):
    """Tool call event payload"""
    name: str
    args: dict[str, Any]
    id: str = Field(default="")


class ToolResultPayload(BaseModel):
    """Tool result event payload"""
    name: str
    content: str
    success: bool


class ThinkingPayload(BaseModel):
    """Thinking event payload"""
    content: str
    id: int = Field(default=0)


class TextPayload(BaseModel):
    """Text event payload"""
    content: str


class DonePayload(BaseModel):
    """Done event payload"""
    response: str


class ErrorPayload(BaseModel):
    """Error event payload"""
    message: str


class StreamEvent(BaseModel):
    """Stream event wrapper"""
    eventType: EventType
    payload: Any = Field(default=None, description="Event payload (varies by type)")
    timestamp: float = Field(default_factory=lambda: datetime.now().timestamp())


class ServerMessage(BaseModel):
    """Wrapper for all server messages"""
    type: MessageType
    data: Any = Field(default=None, description="Message data (varies by type)")
