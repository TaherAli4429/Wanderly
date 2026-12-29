from __future__ import annotations

from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_db
from app.schemas.common import ApiResponse, PaginatedApiResponse
from app.schemas.destination import CategorySummaryResponse, DestinationResponse
from app.services.destination_service import DestinationService

router = APIRouter(prefix="/destinations", tags=["Destinations"])


@router.get(
    "",
    status_code=status.HTTP_200_OK,
    response_model=PaginatedApiResponse[list[DestinationResponse]],
    summary="List destinations with search, filtering, sorting, and pagination",
    description="Returns catalog destinations matching query filters alongside server-side pagination metadata.",
)
def list_destinations(
    db: Annotated[Session, Depends(get_db)],
    search: Annotated[str | None, Query(max_length=120)] = None,
    q: Annotated[str | None, Query(max_length=120)] = None,
    category: Annotated[str | None, Query(max_length=50)] = None,
    region: Annotated[str | None, Query(max_length=80)] = None,
    min_rating: Annotated[float | None, Query(alias="minRating", ge=0, le=5)] = None,
    min_price: Annotated[int | None, Query(alias="minPrice", ge=0)] = None,
    max_price: Annotated[int | None, Query(alias="maxPrice", ge=0)] = None,
    price_range: Annotated[
        Literal["all", "under_550", "550_to_750", "over_750"] | None,
        Query(alias="priceRange"),
    ] = None,
    featured: bool | None = None,
    trending: bool | None = None,
    recommended: bool | None = None,
    sort_by: Annotated[
        Literal["popular", "rating", "price_asc", "price_desc"],
        Query(alias="sortBy"),
    ] = "popular",
    page: Annotated[int, Query(ge=1)] = 1,
    page_size: Annotated[int, Query(alias="pageSize", ge=1, le=100)] = 20,
) -> PaginatedApiResponse[list[DestinationResponse]]:
    effective_search = search if search is not None else q
    items, meta = DestinationService(db).list_destinations(
        search=effective_search,
        category=category,
        region=region,
        min_rating=min_rating,
        min_price=min_price,
        max_price=max_price,
        price_range=price_range,
        featured=featured,
        trending=trending,
        recommended=recommended,
        sort_by=sort_by,
        page=page,
        page_size=page_size,
    )
    return PaginatedApiResponse[list[DestinationResponse]](
        success=True,
        message="Destinations retrieved",
        data=items,
        meta=meta,
    )


@router.get(
    "/featured",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[list[DestinationResponse]],
    summary="List featured destinations",
    description="Returns curated featured destinations ordered by popularity and rating.",
)
def list_featured_destinations(
    db: Annotated[Session, Depends(get_db)],
    limit: Annotated[int, Query(ge=1, le=50)] = 10,
) -> ApiResponse[list[DestinationResponse]]:
    items = DestinationService(db).list_featured(limit=limit)
    return ApiResponse[list[DestinationResponse]](
        success=True,
        message="Featured destinations retrieved",
        data=items,
    )


@router.get(
    "/categories",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[list[CategorySummaryResponse]],
    summary="List destination categories with counts",
    description="Returns live destination category counts derived from PostgreSQL.",
)
def list_destination_categories(
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[list[CategorySummaryResponse]]:
    categories = DestinationService(db).list_categories()
    return ApiResponse[list[CategorySummaryResponse]](
        success=True,
        message="Destination categories retrieved",
        data=categories,
    )


@router.get(
    "/{destination_id}",
    status_code=status.HTTP_200_OK,
    response_model=ApiResponse[DestinationResponse],
    summary="Get destination details by ID",
    description="Returns full editorial destination details, highlights, weather, attractions, tips, and budget breakdown.",
)
def get_destination_detail(
    destination_id: str,
    db: Annotated[Session, Depends(get_db)],
) -> ApiResponse[DestinationResponse]:
    destination = DestinationService(db).get_destination(destination_id)
    return ApiResponse[DestinationResponse](
        success=True,
        message="Destination retrieved",
        data=destination,
    )
