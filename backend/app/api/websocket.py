"""
WebSocket API Endpoint

Handles WebSocket connections and streaming agent events.
"""

import json
from datetime import datetime

from fastapi import WebSocket, WebSocketDisconnect, APIRouter, status
from fastapi.responses import JSONResponse

from ..models.events import (
    MessageType,
    EventType,
    ClientMessage,
    ConnectRequest,
    MessageRequest,
    ConnectedResponse,
    StreamEvent,
    ServerMessage,
)
from ..services import agent_service
from ..config import settings


router = APIRouter(tags=["websocket"])


class WebSocketConnection:
    """Manages a WebSocket connection"""

    def __init__(self, websocket: WebSocket, client_id: str):
        self.websocket = websocket
        self.client_id = client_id
        self.session_id: str = "default"
        self.thread_id: str = "default"
        self.is_processing = False

    async def send_json(self, data: dict) -> None:
        """Send JSON message"""
        await self.websocket.send_json(data)

    async def send_event(self, event_type: EventType, payload: dict) -> None:
        """Send stream event"""
        event = StreamEvent(
            eventType=event_type,
            payload=payload,
            timestamp=datetime.now().timestamp(),
        )
        message = ServerMessage(type=MessageType.EVENT, data=event.model_dump())
        await self.send_json(message.model_dump())

    async def send_connected(self, session_id: str, skills: list[dict]) -> None:
        """Send connected response"""
        response = ConnectedResponse(sessionId=session_id, skills=skills)
        message = ServerMessage(type=MessageType.CONNECTED, data=response.model_dump())
        await self.send_json(message.model_dump())

    async def send_error(self, error_message: str) -> None:
        """Send error message"""
        await self.send_event(EventType.ERROR, {"message": error_message})


@router.websocket("/ws/chat")
async def websocket_chat(websocket: WebSocket):
    """
    WebSocket endpoint for chat

    Protocol:
    1. Client sends: {"type": "connect", "data": {"sessionId": "...", "config": {...}}}
    2. Server responds: {"type": "connected", "data": {"sessionId": "...", "skills": [...]}}
    3. Client sends: {"type": "message", "data": {"content": "...", "threadId": "..."}}
    4. Server streams: {"type": "event", "data": {"eventType": "...", "payload": {...}}}
    """
    # Check API credentials
    if not agent_service.has_credentials():
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="API credentials not configured")
        return

    await websocket.accept()

    # Generate client ID
    client_id = f"client_{id(websocket)}"
    conn = WebSocketConnection(websocket, client_id)

    try:
        while True:
            # Receive message
            raw_data = await websocket.receive_text()
            try:
                message_data = json.loads(raw_data)
            except json.JSONDecodeError:
                await conn.send_error("Invalid JSON")
                continue

            message = ClientMessage(**message_data)

            # Handle message types
            if message.type == MessageType.CONNECT:
                print(f"[DEBUG] CONNECT message.data: {message.data}")
                print(f"[DEBUG] Type of data: {type(message.data)}")
                try:
                    request = ConnectRequest.model_validate(message.data, by_alias=True)
                    print(f"[DEBUG] Validated request: {request}")
                    await _handle_connect(conn, request)
                except Exception as e:
                    print(f"[DEBUG] Error during validation: {e}")
                    raise
            elif message.type == MessageType.MESSAGE:
                if conn.is_processing:
                    await conn.send_error("Already processing a message")
                    continue
                await _handle_message(conn, MessageRequest.model_validate(message.data, by_alias=True))
            else:
                await conn.send_error(f"Unknown message type: {message.type}")

    except WebSocketDisconnect:
        # Clean up session on disconnect
        await agent_service.remove_session(conn.session_id)
    except Exception as e:
        try:
            await conn.send_error(str(e))
        except Exception:
            pass
        await websocket.close(code=status.WS_1011_INTERNAL_ERROR, reason=str(e))


async def _handle_connect(conn: WebSocketConnection, request: ConnectRequest) -> None:
    """Handle connect request"""
    # DEBUG
    try:
        print(f"[DEBUG] request type: {type(request)}")
        print(f"[DEBUG] request dict: {request.model_dump()}")
        print(f"[DEBUG] request.session_id: {request.session_id}")
        print(f"[DEBUG] request.config: {request.config}")
    except Exception as debug_e:
        print(f"[DEBUG] Error during debug print: {debug_e}")
        import traceback
        traceback.print_exc()

    # Get or create session
    config = request.config
    if config:
        session = await agent_service.get_session(
            session_id=request.session_id or "default",
            model=config.model,
            enable_thinking=config.enable_thinking,
            thinking_budget=config.thinking_budget,
            max_tokens=config.max_tokens,
        )
    else:
        session = await agent_service.get_session(
            session_id=request.session_id or "default",
        )

    # Update connection state
    conn.session_id = request.session_id or "default"

    # Get discovered skills
    skills = session.get_discovered_skills()

    # Send connected response
    await conn.send_connected(conn.session_id, skills)


async def _handle_message(conn: WebSocketConnection, request: MessageRequest) -> None:
    """Handle message request"""
    # Update thread ID
    conn.thread_id = request.thread_id
    conn.is_processing = True

    try:
        # Get session
        session = await agent_service.get_session(conn.session_id)

        # Stream events
        async for event in session.stream_events(request.content, conn.thread_id):
            event_type = event.get("type")
            payload = {k: v for k, v in event.items() if k != "type"}

            # Debug logging for done event
            if event_type == "done":
                print(f"[DEBUG] Sending DONE event with payload: {payload}")

            # Map event types
            try:
                mapped_type = EventType(event_type)
            except ValueError:
                mapped_type = EventType.TEXT  # Default to text

            await conn.send_event(mapped_type, payload)

    except Exception as e:
        await conn.send_error(f"Error processing message: {str(e)}")
    finally:
        conn.is_processing = False


# Health check endpoint
@router.get("/health")
async def health_check():
    """Health check endpoint"""
    return JSONResponse({
        "status": "healthy",
        "credentials_configured": agent_service.has_credentials(),
    })
