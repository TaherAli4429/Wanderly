from __future__ import annotations

import argparse
from pathlib import Path
import sys

from sqlalchemy import select

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import get_settings
from app.db.session import get_session_factory
from app.models.user import User


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Promote or demote an existing Wanderly user as admin (no hardcoded credentials)."
    )
    parser.add_argument("--email", required=True, help="Account email to update.")
    parser.add_argument(
        "--revoke",
        action="store_true",
        help="Revoke admin access instead of granting it.",
    )
    args = parser.parse_args()

    normalized_email = args.email.strip().lower()
    if not normalized_email:
        print("ERROR: --email cannot be empty.")
        return 1

    settings = get_settings()
    settings.validate_runtime_readiness()

    session_factory = get_session_factory()
    with session_factory() as session:
        user = session.scalar(select(User).where(User.email == normalized_email))
        if user is None:
            print(f"ERROR: No user found with email {normalized_email}.")
            return 2
        user.is_admin = not args.revoke
        session.commit()
        state = "ADMIN" if user.is_admin else "STANDARD"
        print(f"OK: {user.email} is now {state}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
