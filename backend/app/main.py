"""
FastAPI Application Entry Point

Main application setup with CORS, static files, and WebSocket routes.
"""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import settings
from .api import router as websocket_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager"""
    # Startup
    print(f"Starting LangChain Skills Agent API")
    print(f"Working directory: {settings.working_directory}")
    print(f"Skills paths: {settings.skills_paths}")
    print(f"API credentials configured: {settings.check_api_credentials()}")

    yield

    # Shutdown
    print("Shutting down LangChain Skills Agent API")


# Create FastAPI app
app = FastAPI(
    title="LangChain Skills Agent API",
    description="FastAPI backend for LangChain Skills Agent with WebSocket streaming",
    version="0.1.0",
    lifespan=lifespan,
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include WebSocket routes with /api prefix
app.include_router(websocket_router, prefix="/api")

# Mount static files (for production frontend)
frontend_dist = settings.backend_root / ".." / "frontend" / "dist"
if frontend_dist.exists():
    app.mount("/", StaticFiles(directory=str(frontend_dist), html=True), name="frontend")


# Root endpoint
@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "name": "LangChain Skills Agent API",
        "version": "0.1.0",
        "status": "running",
        "websocket_url": "/api/ws/chat",
        "health": "/api/health",
    }


# Run with: uv run uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000
if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "backend.app.main:app",
        host=settings.api_host,
        port=settings.api_port,
        reload=settings.api_reload,
    )
