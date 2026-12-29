from __future__ import annotations

from typing import Generic, TypeVar

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel

T = TypeVar("T")


class CamelModel(BaseModel):
    """Base schema serializing to camelCase JSON while accepting snake or camel input."""

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        from_attributes=True,
        serialize_by_alias=True,
    )


class ApiResponse(CamelModel, Generic[T]):
    """Standard Wanderly API envelope matching src/services/api/apiClient.ts."""

    success: bool = True
    message: str
    data: T | None = None


class PaginationMeta(CamelModel):
    """Pagination metadata returned alongside paginated list endpoints."""

    page: int
    page_size: int
    total: int
    total_pages: int
    has_next: bool
    has_prev: bool


class PaginatedApiResponse(ApiResponse[T], Generic[T]):
    """Standard Wanderly API envelope extended with pagination metadata."""

    meta: PaginationMeta


class HealthData(CamelModel):
    status: str
    environment: str
    database: str
