from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse

from app.core.config import Settings
from app.core.dependencies import get_app_settings
from app.db.session import check_database_connectivity
from app.schemas.common import ApiResponse, HealthData

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=ApiResponse[HealthData],
    summary="Health & database connectivity check",
    description="Reports Wanderly API status and PostgreSQL connectivity without exposing sensitive details.",
)
def health_check(
    settings: Annotated[Settings, Depends(get_app_settings)],
) -> ApiResponse[HealthData] | JSONResponse:
    db_connected = check_database_connectivity()
    payload = ApiResponse[HealthData](
        success=db_connected,
        message="Service healthy" if db_connected else "Service running; database unavailable",
        data=HealthData(
            status="ok" if db_connected else "degraded",
            environment=settings.app_env,
            database="connected" if db_connected else "unavailable",
        ),
    )
    if not db_connected:
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content=payload.model_dump(by_alias=True),
        )
    return payload
