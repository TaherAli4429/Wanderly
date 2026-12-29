from __future__ import annotations

import math

from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError
from app.repositories.destination_repository import DestinationRepository
from app.schemas.common import PaginationMeta
from app.schemas.destination import CategorySummaryResponse, DestinationResponse


class DestinationService:
    """Business logic for destination catalog search, filtering, and discovery."""

    def __init__(self, session: Session) -> None:
        self._repo = DestinationRepository(session)

    def list_destinations(
        self,
        *,
        search: str | None = None,
        category: str | None = None,
        region: str | None = None,
        min_rating: float | None = None,
        min_price: int | None = None,
        max_price: int | None = None,
        price_range: str | None = None,
        featured: bool | None = None,
        trending: bool | None = None,
        recommended: bool | None = None,
        sort_by: str = "popular",
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[DestinationResponse], PaginationMeta]:
        items, total = self._repo.list_destinations(
            search=search,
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
        total_pages = math.ceil(total / page_size) if total > 0 else 0
        meta = PaginationMeta(
            page=page,
            page_size=page_size,
            total=total,
            total_pages=total_pages,
            has_next=page < total_pages,
            has_prev=page > 1 and total_pages > 0,
        )
        return [DestinationResponse.model_validate(item) for item in items], meta

    def list_featured(self, limit: int = 10) -> list[DestinationResponse]:
        items = self._repo.list_featured(limit=limit)
        return [DestinationResponse.model_validate(item) for item in items]

    def list_categories(self) -> list[CategorySummaryResponse]:
        counts = self._repo.get_category_counts()
        total = sum(count for _, count in counts)
        categories = [CategorySummaryResponse(name="All", count=total)]
        categories.extend(
            CategorySummaryResponse(name=name, count=count) for name, count in counts
        )
        return categories

    def get_destination(self, destination_id: str) -> DestinationResponse:
        destination = self._repo.get_by_id(destination_id)
        if destination is None:
            raise NotFoundError("Destination not found")
        return DestinationResponse.model_validate(destination)
