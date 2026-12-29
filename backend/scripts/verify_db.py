from __future__ import annotations

from pathlib import Path
import sys

from sqlalchemy import inspect

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import get_settings
from app.db.session import check_database_connectivity, get_engine


def main() -> int:
    settings = get_settings()
    settings.validate_runtime_readiness()
    if not check_database_connectivity():
        print("ERROR: Could not connect to PostgreSQL database.")
        return 1

    inspector = inspect(get_engine())
    tables = sorted(inspector.get_table_names())
    print(f"Connected to database. Existing tables: {tables}")
    expected = {
        "users",
        "refresh_tokens",
        "password_reset_tokens",
        "destinations",
        "favorites",
        "reviews",
        "notifications",
        "trips",
        "trip_itinerary_items",
        "bookings",
    }
    missing = sorted(expected - set(tables))
    if missing:
        print(f"WARNING: Missing expected tables: {missing}. Run `alembic upgrade head`.")
        return 2
    print("OK: All required Prompt 1-4 and COD bookings tables exist.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
