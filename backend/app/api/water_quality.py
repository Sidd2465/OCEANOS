from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.models.telemetry import TelemetryReading
from app.models.water_quality import WaterQualityAssessment, WaterQualityCategory
from app.schemas.water_quality import (
    ParameterResult,
    WaterQualityHistoryResponse,
    WaterQualityRequest,
    WaterQualityResponse,
)
from app.services.water_quality import assess_water_quality

router = APIRouter(prefix="/water-quality", tags=["water quality"])


def _response(assessment: WaterQualityAssessment) -> WaterQualityResponse:
    return WaterQualityResponse(
        id=assessment.id,
        telemetry_id=assessment.telemetry_id,
        score=assessment.score,
        category=assessment.category.value,
        parameters={
            name: ParameterResult.model_validate(result)
            for name, result in assessment.parameter_results.items()
        },
        formula=assessment.formula,
        disclaimer=assessment.disclaimer,
        assessed_at=assessment.assessed_at,
    )


@router.post("/assess", response_model=WaterQualityResponse)
def calculate_assessment(
    payload: WaterQualityRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> WaterQualityResponse:
    if payload.telemetry_id is not None:
        reading = db.scalar(
            select(TelemetryReading).where(
                TelemetryReading.id == payload.telemetry_id,
                TelemetryReading.user_id == user.id,
            )
        )
        if reading is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"code": "telemetry_not_found", "message": "Telemetry reading was not found."},
            )
        payload.temperature_c = reading.temperature_c
        payload.ph = reading.ph
        payload.tds_ppm = reading.tds_ppm
        payload.turbidity_ntu = reading.turbidity_ntu

    result = assess_water_quality(
        temperature_c=payload.temperature_c,
        ph=payload.ph,
        tds_ppm=payload.tds_ppm,
        turbidity_ntu=payload.turbidity_ntu,
    )
    assessment = WaterQualityAssessment(
        user_id=user.id,
        telemetry_id=payload.telemetry_id,
        score=result["score"],
        category=WaterQualityCategory(result["category"]),
        parameter_results=result["parameters"],
        formula=result["formula"],
        disclaimer=result["disclaimer"],
    )
    db.add(assessment)
    db.commit()
    db.refresh(assessment)
    return _response(assessment)


@router.get("/latest", response_model=WaterQualityResponse | None)
def latest_assessment(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> WaterQualityResponse | None:
    assessment = db.scalar(
        select(WaterQualityAssessment)
        .where(WaterQualityAssessment.user_id == user.id)
        .order_by(WaterQualityAssessment.assessed_at.desc())
        .limit(1)
    )
    return None if assessment is None else _response(assessment)


@router.get("/history", response_model=WaterQualityHistoryResponse)
def assessment_history(
    limit: int = Query(default=100, ge=1, le=1000),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> WaterQualityHistoryResponse:
    items = list(db.scalars(
        select(WaterQualityAssessment)
        .where(WaterQualityAssessment.user_id == user.id)
        .order_by(WaterQualityAssessment.assessed_at.desc())
        .limit(limit)
    ).all())
    return WaterQualityHistoryResponse(
        items=[_response(item) for item in items],
        count=len(items),
    )
