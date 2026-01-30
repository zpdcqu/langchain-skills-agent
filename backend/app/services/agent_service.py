"""
Agent Service

Wraps LangChainSkillsAgent for WebSocket streaming.
Manages agent lifecycle and provides async streaming interface.
"""

import asyncio
from collections import defaultdict
from pathlib import Path
from typing import AsyncIterator, Optional

from ..config import settings


class AgentSession:
    """Manages a single agent session"""

    def __init__(
        self,
        session_id: str,
        model: Optional[str] = None,
        enable_thinking: bool = True,
        thinking_budget: int = 10000,
        max_tokens: int = 16000,
    ):
        self.session_id = session_id
        self.model = model or settings.default_model
        self.enable_thinking = enable_thinking
        self.thinking_budget = thinking_budget
        self.max_tokens = max_tokens

        # Lazy initialization - agent created on first use
        self._agent = None

    @property
    def agent(self):
        """Get or create agent instance"""
        if self._agent is None:
            # Import here to avoid issues if langchain is not installed
            from langchain_skills import LangChainSkillsAgent

            self._agent = LangChainSkillsAgent(
                model=self.model,
                skill_paths=settings.skills_paths,
                working_directory=settings.working_directory,
                max_tokens=self.max_tokens,
                enable_thinking=self.enable_thinking,
                thinking_budget=self.thinking_budget,
            )
        return self._agent

    def get_discovered_skills(self) -> list[dict]:
        """Get discovered skills"""
        return self.agent.get_discovered_skills()

    async def stream_events(self, message: str, thread_id: str = "default") -> AsyncIterator[dict]:
        """
        Stream agent events asynchronously

        Yields:
            Event dictionaries compatible with WebSocket protocol
        """
        import queue
        import threading

        # Use a queue to bridge sync generator to async iterator
        event_queue: queue.Queue[dict | None] = queue.Queue()
        exception_queue: queue.Queue[Exception] = queue.Queue()

        def run_sync_generator():
            """Run sync generator in thread and put events in queue"""
            try:
                for event in self.agent.stream_events(message, thread_id):
                    event_queue.put(event)
                # Signal completion
                event_queue.put(None)
            except Exception as e:
                exception_queue.put(e)
                event_queue.put(None)

        # Start sync generator in background thread
        thread = threading.Thread(target=run_sync_generator, daemon=True)
        thread.start()

        # Yield events as they arrive
        while True:
            # Get event from queue with timeout to allow checking for exceptions
            try:
                event = event_queue.get(timeout=0.1)
                if event is None:
                    # Check for exceptions after completion
                    if not exception_queue.empty():
                        raise exception_queue.get()
                    break
                yield event
            except queue.Empty:
                # Continue waiting for events
                continue
            except Exception as e:
                # Re-raise any exception from the sync generator
                if not exception_queue.empty():
                    raise exception_queue.get()
                raise


class AgentService:
    """
    Manages multiple agent sessions

    Usage:
        service = AgentService()

        # Get or create session
        session = service.get_session("session-id")

        # Stream events
        async for event in session.stream_events("hello"):
            print(event)
    """

    def __init__(self):
        self._sessions: dict[str, AgentSession] = {}
        self._lock = asyncio.Lock()

    async def get_session(
        self,
        session_id: str,
        model: Optional[str] = None,
        enable_thinking: bool = True,
        thinking_budget: int = 10000,
        max_tokens: int = 16000,
    ) -> AgentSession:
        """Get or create an agent session"""
        async with self._lock:
            if session_id not in self._sessions:
                self._sessions[session_id] = AgentSession(
                    session_id=session_id,
                    model=model,
                    enable_thinking=enable_thinking,
                    thinking_budget=thinking_budget,
                    max_tokens=max_tokens,
                )
            return self._sessions[session_id]

    async def remove_session(self, session_id: str) -> None:
        """Remove a session"""
        async with self._lock:
            self._sessions.pop(session_id, None)

    def has_credentials(self) -> bool:
        """Check if API credentials are configured"""
        return settings.check_api_credentials()


# Global agent service instance
agent_service = AgentService()
