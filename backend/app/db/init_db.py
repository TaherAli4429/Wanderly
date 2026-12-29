from __future__ import annotations

from app.core.logging import get_logger
from app.db.session import check_database_connectivity

logger = get_logger(__name__)


def verify_database_ready() -> bool:
    """Verify PostgreSQL connectivity at startup without modifying existing schemas or data."""
    ok = check_database_connectivity()
    if ok:
        logger.info("Database connection verified.")
    else:
        logger.warning("Database connection is currently unavailable.")
    return ok
