from __future__ import annotations

from datetime import UTC, datetime
import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.user import User


class UserRepository:
    """Data access methods for the users table."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def get_by_id(self, user_id: uuid.UUID) -> User | None:
        return self._session.scalar(select(User).where(User.id == user_id))

    def get_by_email(self, normalized_email: str) -> User | None:
        return self._session.scalar(
            select(User).where(func.lower(User.email) == normalized_email.lower())
        )

    def exists_by_email(
        self,
        normalized_email: str,
        *,
        exclude_user_id: uuid.UUID | None = None,
    ) -> bool:
        stmt = select(User.id).where(func.lower(User.email) == normalized_email.lower())
        if exclude_user_id is not None:
            stmt = stmt.where(User.id != exclude_user_id)
        return self._session.scalar(stmt) is not None

    def create(
        self,
        *,
        full_name: str,
        email: str,
        password_hash: str,
        accepted_terms: bool,
        accepted_terms_version: str,
        terms_accepted_at: datetime,
    ) -> User:
        user = User(
            full_name=full_name,
            email=email,
            password_hash=password_hash,
            accepted_terms=accepted_terms,
            accepted_terms_version=accepted_terms_version,
            terms_accepted_at=terms_accepted_at,
        )
        self._session.add(user)
        self._session.flush()
        self._session.refresh(user)
        return user

    def update_last_login(self, user: User, logged_in_at: datetime | None = None) -> User:
        now = logged_in_at or datetime.now(UTC)
        user.last_login_at = now
        user.updated_at = now
        self._session.add(user)
        self._session.flush()
        return user

    def update_profile(
        self,
        user: User,
        *,
        full_name: str,
        email: str,
        home_city: str | None,
        bio: str | None,
        profile_image: str | None = None,
    ) -> User:
        user.full_name = full_name
        user.email = email
        user.home_city = home_city
        user.bio = bio
        if profile_image is not None:
            user.profile_image = profile_image
        user.updated_at = datetime.now(UTC)
        self._session.add(user)
        self._session.flush()
        self._session.refresh(user)
        return user

    def update_password_hash(self, user: User, password_hash: str) -> User:
        now = datetime.now(UTC)
        user.password_hash = password_hash
        user.updated_at = now
        self._session.add(user)
        self._session.flush()
        return user
