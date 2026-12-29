from __future__ import annotations

from datetime import UTC, datetime
import json
from pathlib import Path
import sys
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import get_settings
from app.db.session import get_session_factory
from app.models.destination import Destination
from app.models.review import Review
from app.repositories.review_repository import ReviewRepository

DEFAULT_SEED_FILE = (
    Path(__file__).resolve().parents[1] / "app" / "db" / "seed_data" / "reviews.json"
)


def _parse_iso_datetime(value: str | None) -> datetime:
    if not value:
        return datetime.now(UTC)
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    return parsed if parsed.tzinfo is not None else parsed.replace(tzinfo=UTC)


def seed_reviews(
    session: Session,
    seed_file: Path = DEFAULT_SEED_FILE,
) -> dict[str, int]:
    """
    Idempotently seed curated reviews from reviews.json with user_id=None
    (no fake user accounts created) and recalculate stats only for touched destinations.
    """
    payload: list[dict[str, Any]] = json.loads(seed_file.read_text(encoding="utf-8"))
    if not isinstance(payload, list):
        raise ValueError(f"Expected JSON array in {seed_file}")

    existing_ids = set(session.scalars(select(Review.id)).all())
    existing_dest_ids = set(session.scalars(select(Destination.id)).all())

    review_repo = ReviewRepository(session)
    touched_dest_ids: set[str] = set()
    inserted = 0
    skipped = 0
    missing_dest = 0

    for item in payload:
        review_id = str(item["id"])
        dest_id = str(item["destinationId"])
        if review_id in existing_ids:
            skipped += 1
            continue
        if dest_id not in existing_dest_ids:
            missing_dest += 1
            continue

        review_repo.create(
            review_id=review_id,
            destination_id=dest_id,
            user_id=None,
            user_name=str(item["userName"]),
            user_avatar=str(item["userAvatar"]) if item.get("userAvatar") else None,
            rating=int(item["rating"]),
            title=str(item["title"]),
            comment=str(item["comment"]),
            travel_season=str(item["travelSeason"]),
            helpful_count=int(item.get("helpfulCount", 0)),
            created_at=_parse_iso_datetime(item.get("createdAt")),
        )
        existing_ids.add(review_id)
        touched_dest_ids.add(dest_id)
        inserted += 1

    for dest_id in sorted(touched_dest_ids):
        review_repo.recalculate_destination_stats(dest_id)

    session.commit()
    total = int(session.scalar(select(func.count(Review.id))) or 0)
    return {
        "inserted": inserted,
        "skipped": skipped,
        "missing_destination": missing_dest,
        "recalculated_destinations": len(touched_dest_ids),
        "total": total,
    }


def main() -> int:
    settings = get_settings()
    settings.validate_runtime_readiness()

    session_factory = get_session_factory()
    with session_factory() as session:
        stats = seed_reviews(session)

    print(
        f"Review seed complete: inserted={stats['inserted']} "
        f"skipped={stats['skipped']} missing_destination={stats['missing_destination']} "
        f"recalculated_destinations={stats['recalculated_destinations']} total={stats['total']}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
