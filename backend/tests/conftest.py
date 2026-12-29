from __future__ import annotations

from collections.abc import Generator
from pathlib import Path
import secrets

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings
from app.core.dependencies import get_app_settings, get_db, get_mail_sender
from app.core.rate_limiter import rate_limiter
from app.db.base import Base
from app.main import create_app
import app.models  # noqa: F401


class SpyEmailSender:
    """In-memory spy email sender capturing reset requests in automated tests only."""

    def __init__(self) -> None:
        self.sent_resets: list[dict[str, object]] = []

    def send_password_reset(
        self,
        *,
        to_email: str,
        full_name: str,
        reset_token: str,
        expires_minutes: int,
    ) -> None:
        self.sent_resets.append(
            {
                "to_email": to_email,
                "full_name": full_name,
                "reset_token": reset_token,
                "expires_minutes": expires_minutes,
            }
        )


@pytest.fixture()
def test_settings(tmp_path: Path) -> Settings:
    db_path = tmp_path / "wanderly_test.sqlite3"
    return Settings(
        app_name="Wanderly",
        app_env="test",
        debug=False,
        api_v1_prefix="/api/v1",
        database_url=f"sqlite:///{db_path.as_posix()}",
        jwt_secret_key=secrets.token_urlsafe(48),
        jwt_algorithm="HS256",
        access_token_expire_minutes=30,
        refresh_token_expire_days=30,
        password_reset_token_expire_minutes=30,
        cors_origins=["http://localhost:8081"],
        email_provider="console",
        rate_limit_login_max_attempts=5,
        rate_limit_login_window_seconds=60,
        rate_limit_reset_max_attempts=3,
        rate_limit_reset_window_seconds=300,
    )


@pytest.fixture()
def test_engine(test_settings: Settings) -> Generator[Engine, None, None]:
    engine = create_engine(
        test_settings.database_url,
        connect_args={"check_same_thread": False},
    )

    @event.listens_for(engine, "connect")
    def enable_sqlite_foreign_keys(dbapi_connection, _connection_record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(bind=engine)
    try:
        yield engine
    finally:
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture()
def db_session(test_engine: Engine) -> Generator[Session, None, None]:
    testing_session_local = sessionmaker(
        bind=test_engine,
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
    )
    session = testing_session_local()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def spy_email_sender() -> SpyEmailSender:
    return SpyEmailSender()


@pytest.fixture()
def client(
    test_settings: Settings,
    test_engine: Engine,
    spy_email_sender: SpyEmailSender,
) -> Generator[TestClient, None, None]:
    rate_limiter.clear()
    testing_session_local = sessionmaker(
        bind=test_engine,
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
    )

    app = create_app(settings_override=test_settings)

    def override_get_db() -> Generator[Session, None, None]:
        session = testing_session_local()
        try:
            yield session
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_app_settings] = lambda: test_settings
    app.dependency_overrides[get_mail_sender] = lambda: spy_email_sender

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    rate_limiter.clear()


def register_sample_user(
    client: TestClient,
    *,
    full_name: str = "Clara Lindqvist",
    email: str = "clara@example.com",
    password: str = "SecurePassword123",
    terms_accepted: bool = True,
) -> dict[str, object]:
    response = client.post(
        "/api/v1/auth/register",
        json={
            "fullName": full_name,
            "email": email,
            "password": password,
            "confirmPassword": password,
            "termsAccepted": terms_accepted,
            "termsVersion": "1.0",
        },
    )
    assert response.status_code == 201, response.text
    return response.json()["data"]
