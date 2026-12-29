from __future__ import annotations

import argparse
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

DEFAULT_SEED_FILE = (
    Path(__file__).resolve().parents[1] / "app" / "db" / "seed_data" / "destinations.json"
)


def _map_destination_fields(raw: dict[str, Any]) -> dict[str, Any]:
    return {
        "name": str(raw["name"]),
        "country": str(raw["country"]),
        "region": str(raw["region"]),
        "category": str(raw["category"]),
        "image_url": str(raw["imageUrl"]),
        "gallery_urls": list(raw.get("galleryUrls") or []),
        "blurhash": str(raw.get("blurhash") or ""),
        "tags": list(raw.get("tags") or []),
        "rating": float(raw.get("rating", 0.0)),
        "reviews_count": int(raw.get("reviewsCount", 0)),
        "price_per_person": int(raw["pricePerPerson"]),
        "price_label": str(raw["priceLabel"]),
        "duration_label": str(raw["durationLabel"]),
        "tagline": str(raw["tagline"]),
        "description": str(raw["description"]),
        "highlights": list(raw.get("highlights") or []),
        "best_time_to_visit": str(raw["bestTimeToVisit"]),
        "weather": dict(raw.get("weather") or {}),
        "attractions": list(raw.get("attractions") or []),
        "things_to_do": list(raw.get("thingsToDo") or []),
        "travel_tips": list(raw.get("travelTips") or []),
        "budget": dict(raw.get("budget") or {}),
        "is_featured": bool(raw.get("isFeatured", False)),
        "is_trending": bool(raw.get("isTrending", False)),
        "is_recommended": bool(raw.get("isRecommended", False)),
        "popularity_score": int(raw.get("popularityScore", 0)),
    }


def seed_destinations(
    session: Session,
    seed_file: Path = DEFAULT_SEED_FILE,
    *,
    update_existing: bool = False,
) -> dict[str, int]:
    """Idempotently seed destinations from JSON without creating duplicates."""
    payload = json.loads(seed_file.read_text(encoding="utf-8"))
    if not isinstance(payload, list):
        raise ValueError(f"Expected JSON array in {seed_file}")

    existing_map = {
        row.id: row for row in session.scalars(select(Destination)).all()
    }
    now = datetime.now(UTC)

    inserted = 0
    updated = 0
    skipped = 0

    for item in payload:
        dest_id = str(item["id"])
        fields = _map_destination_fields(item)
        existing = existing_map.get(dest_id)

        if existing is None:
            record = Destination(
                id=dest_id,
                created_at=now,
                updated_at=now,
                **fields,
            )
            session.add(record)
            existing_map[dest_id] = record
            inserted += 1
        elif update_existing:
            for key, value in fields.items():
                setattr(existing, key, value)
            existing.updated_at = now
            updated += 1
        else:
            skipped += 1

    session.commit()
    total = int(session.scalar(select(func.count(Destination.id))) or 0)
    return {
        "inserted": inserted,
        "updated": updated,
        "skipped": skipped,
        "total": total,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Seed Wanderly destinations catalog idempotently.")
    parser.add_argument(
        "--update",
        action="store_true",
        help="Refresh metadata of existing destination records matching seed IDs.",
    )
    parser.add_argument(
        "--file",
        type=Path,
        default=DEFAULT_SEED_FILE,
        help="Path to destinations JSON seed file.",
    )
    args = parser.parse_args()

    settings = get_settings()
    settings.validate_runtime_readiness()

    session_factory = get_session_factory()
    with session_factory() as session:
        stats = seed_destinations(
            session,
            seed_file=args.file,
            update_existing=args.update,
        )

    print(
        f"Seed complete: inserted={stats['inserted']} "
        f"updated={stats['updated']} skipped={stats['skipped']} total={stats['total']}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
