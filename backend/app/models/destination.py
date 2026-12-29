from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import Boolean, CheckConstraint, Float, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.db.types import PortableJSONB, UTCDateTime


def utc_now() -> datetime:
    return datetime.now(UTC)


class Destination(Base):
    """Persisted Wanderly travel destination catalog entry."""

    __tablename__ = "destinations"
    __table_args__ = (
        CheckConstraint("rating >= 0 AND rating <= 5", name="rating_range"),
        CheckConstraint("reviews_count >= 0", name="reviews_count_non_negative"),
        CheckConstraint("price_per_person >= 0", name="price_non_negative"),
        CheckConstraint("popularity_score >= 0", name="popularity_non_negative"),
        Index("ix_destinations_category_rating", "category", "rating"),
        Index("ix_destinations_region_category", "region", "category"),
    )

    id: Mapped[str] = mapped_column(String(50), primary_key=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False, index=True)
    country: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    region: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(50), nullable=False, index=True)

    image_url: Mapped[str] = mapped_column(Text, nullable=False)
    gallery_urls: Mapped[list[str]] = mapped_column(
        PortableJSONB, nullable=False, default=list
    )
    blurhash: Mapped[str] = mapped_column(String(100), nullable=False, default="")
    tags: Mapped[list[str]] = mapped_column(PortableJSONB, nullable=False, default=list)

    rating: Mapped[float] = mapped_column(Float, nullable=False, default=0.0, index=True)
    reviews_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    price_per_person: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    price_label: Mapped[str] = mapped_column(String(50), nullable=False)
    duration_label: Mapped[str] = mapped_column(String(50), nullable=False)

    tagline: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    highlights: Mapped[list[str]] = mapped_column(
        PortableJSONB, nullable=False, default=list
    )
    best_time_to_visit: Mapped[str] = mapped_column(String(255), nullable=False)
    weather: Mapped[dict[str, object]] = mapped_column(
        PortableJSONB, nullable=False, default=dict
    )
    attractions: Mapped[list[dict[str, object]]] = mapped_column(
        PortableJSONB, nullable=False, default=list
    )
    things_to_do: Mapped[list[str]] = mapped_column(
        PortableJSONB, nullable=False, default=list
    )
    travel_tips: Mapped[list[str]] = mapped_column(
        PortableJSONB, nullable=False, default=list
    )
    budget: Mapped[dict[str, object]] = mapped_column(
        PortableJSONB, nullable=False, default=dict
    )

    is_featured: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, index=True
    )
    is_trending: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, index=True
    )
    is_recommended: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, index=True
    )
    popularity_score: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, index=True
    )

    created_at: Mapped[datetime] = mapped_column(
        UTCDateTime(), nullable=False, default=utc_now
    )
    updated_at: Mapped[datetime] = mapped_column(
        UTCDateTime(), nullable=False, default=utc_now, onupdate=utc_now
    )

    favorites: Mapped[list[Favorite]] = relationship(
        back_populates="destination",
        cascade="all, delete-orphan",
    )
    reviews: Mapped[list[Review]] = relationship(
        back_populates="destination",
        cascade="all, delete-orphan",
    )
