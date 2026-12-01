
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.api.auth import router as auth_router
from app.api.telemetry import router as telemetry_router
from app.api.water_quality import router as water_quality_router
from app.api.dashboard import router as dashboard_router
from app.api.missions import router as missions_router
from app.api.control import router as control_router
from app.api.analytics import router as analytics_router
from app.core.config import get_cors_origins, get_jwt_secret_key
from app.db.database import engine


@asynccontextmanager
async def lifespan(_: FastAPI):
    get_jwt_secret_key()
    yield


app = FastAPI(
    title="OCEANOS API",
    description="Backend for the OCEANOS water-quality monitoring system.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_cors_origins(),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH"],
    allow_headers=["Content-Type", "Accept"],
)

app.include_router(auth_router, prefix="/api")
app.include_router(telemetry_router, prefix="/api")
app.include_router(water_quality_router, prefix="/api")
app.include_router(dashboard_router, prefix="/api")
app.include_router(missions_router, prefix="/api")
app.include_router(control_router, prefix="/api")
app.include_router(analytics_router, prefix="/api")


@app.get("/")
def root():
    return {"message": "OCEANOS API is running", "status": "online"}


@app.get("/health")
def health_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "api": "healthy",
            "database": "connected"
        }
    except Exception as error:
        return {
            "api": "healthy",
            "database": "disconnected",
            "error": str(error)
        }
