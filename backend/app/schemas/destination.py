from __future__ import annotations

from pydantic import Field

from app.schemas.common import CamelModel


class WeatherInfoSchema(CamelModel):
    temp_c: float = Field(alias="tempC")
    condition: str
    humidity: str
    wind: str
    season_summary: str = Field(alias="seasonSummary")


class BudgetBreakdownSchema(CamelModel):
    flights: int
    stay_per_night: int = Field(alias="stayPerNight")
    dining_daily: int = Field(alias="diningDaily")
    activities_daily: int = Field(alias="activitiesDaily")
    currency: str
    recommended_days: int = Field(alias="recommendedDays")


class AttractionItemSchema(CamelModel):
    id: str
    name: str
    type: str
    duration: str
    summary: str


class DestinationResponse(CamelModel):
    """Destination schema mirroring src/types/index.ts Destination interface."""

    id: str
    name: str
    country: str
    region: str
    category: str
    image_url: str
    gallery_urls: list[str]
    blurhash: str
    tags: list[str] = Field(default_factory=list)
    rating: float
    reviews_count: int
    price_per_person: int
    price_label: str
    duration_label: str
    tagline: str
    description: str
    highlights: list[str]
    best_time_to_visit: str
    weather: WeatherInfoSchema
    attractions: list[AttractionItemSchema]
    things_to_do: list[str]
    travel_tips: list[str]
    budget: BudgetBreakdownSchema
    is_featured: bool
    is_trending: bool
    is_recommended: bool
    popularity_score: int


class CategorySummaryResponse(CamelModel):
    """Category breakdown for destination discovery filters."""

    name: str
    count: int
