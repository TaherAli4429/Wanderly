from __future__ import annotations

from sqlalchemy import String, cast, func, or_, select
from sqlalchemy.orm import Session

from app.models.destination import Destination


def _escape_like(term: str) -> str:
    return term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


class DestinationRepository:
    """Data access methods for the destinations catalog table."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def get_by_id(self, destination_id: str) -> Destination | None:
        return self._session.scalar(
            select(Destination).where(Destination.id == destination_id)
        )

    def exists(self, destination_id: str) -> bool:
        return (
            self._session.scalar(
                select(Destination.id).where(Destination.id == destination_id)
            )
            is not None
        )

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
    ) -> tuple[list[Destination], int]:
        filters = []

        if search:
            cleaned = search.strip()
            if cleaned:
                pattern = f"%{_escape_like(cleaned)}%"
                filters.append(
                    or_(
                        Destination.name.ilike(pattern, escape="\\"),
                        Destination.country.ilike(pattern, escape="\\"),
                        Destination.region.ilike(pattern, escape="\\"),
                        Destination.category.ilike(pattern, escape="\\"),
                        Destination.tagline.ilike(pattern, escape="\\"),
                        Destination.description.ilike(pattern, escape="\\"),
                        cast(Destination.tags, String).ilike(pattern, escape="\\"),
                    )
                )

        if category and category.strip().lower() != "all":
            filters.append(func.lower(Destination.category) == category.strip().lower())

        if region and region.strip().lower() not in ("all", "all regions"):
            filters.append(func.lower(Destination.region) == region.strip().lower())

        if min_rating is not None and min_rating > 0:
            filters.append(Destination.rating >= min_rating)

        if min_price is not None:
            filters.append(Destination.price_per_person >= min_price)

        if max_price is not None:
            filters.append(Destination.price_per_person <= max_price)

        if price_range == "under_550":
            filters.append(Destination.price_per_person < 550)
        elif price_range == "550_to_750":
            filters.append(Destination.price_per_person >= 550)
            filters.append(Destination.price_per_person <= 750)
        elif price_range == "over_750":
            filters.append(Destination.price_per_person > 750)

        if featured is not None:
            filters.append(Destination.is_featured.is_(featured))

        if trending is not None:
            filters.append(Destination.is_trending.is_(trending))

        if recommended is not None:
            filters.append(Destination.is_recommended.is_(recommended))

        count_stmt = select(func.count(Destination.id))
        data_stmt = select(Destination)
        if filters:
            count_stmt = count_stmt.where(*filters)
            data_stmt = data_stmt.where(*filters)

        if sort_by == "rating":
            data_stmt = data_stmt.order_by(
                Destination.rating.desc(),
                Destination.reviews_count.desc(),
                Destination.name.asc(),
            )
        elif sort_by == "price_asc":
            data_stmt = data_stmt.order_by(
                Destination.price_per_person.asc(),
                Destination.rating.desc(),
                Destination.name.asc(),
            )
        elif sort_by == "price_desc":
            data_stmt = data_stmt.order_by(
                Destination.price_per_person.desc(),
                Destination.rating.desc(),
                Destination.name.asc(),
            )
        else:
            data_stmt = data_stmt.order_by(
                Destination.popularity_score.desc(),
                Destination.rating.desc(),
                Destination.name.asc(),
            )

        total = int(self._session.scalar(count_stmt) or 0)
        offset = (page - 1) * page_size
        items = list(self._session.scalars(data_stmt.offset(offset).limit(page_size)).all())
        return items, total

    def list_featured(self, limit: int = 10) -> list[Destination]:
        stmt = (
            select(Destination)
            .where(Destination.is_featured.is_(True))
            .order_by(
                Destination.popularity_score.desc(),
                Destination.rating.desc(),
                Destination.name.asc(),
            )
            .limit(limit)
        )
        return list(self._session.scalars(stmt).all())

    def get_category_counts(self) -> list[tuple[str, int]]:
        stmt = (
            select(Destination.category, func.count(Destination.id))
            .group_by(Destination.category)
            .order_by(func.count(Destination.id).desc(), Destination.category.asc())
        )
        rows = self._session.execute(stmt).all()
        return [(str(name), int(count)) for name, count in rows]
