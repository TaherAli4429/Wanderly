from __future__ import annotations

import getpass
from pathlib import Path
import secrets
import sys
from urllib.parse import quote

import psycopg
from psycopg import sql

BACKEND_DIR = Path(__file__).resolve().parents[1]
ENV_FILE = BACKEND_DIR / ".env"
ENV_EXAMPLE_FILE = BACKEND_DIR / ".env.example"

TARGET_DB_NAME = "wanderly_db"


def _upsert_env_line(lines: list[str], key: str, value: str) -> list[str]:
    prefix = f"{key}="
    updated = False
    result: list[str] = []
    for line in lines:
        if line.startswith(prefix):
            result.append(f"{prefix}{value}")
            updated = True
        else:
            result.append(line)
    if not updated:
        if result and result[-1] != "":
            result.append("")
        result.append(f"{prefix}{value}")
    return result


def _ensure_env_file_exists() -> list[str]:
    if ENV_FILE.exists():
        return ENV_FILE.read_text(encoding="utf-8").splitlines()
    if not ENV_EXAMPLE_FILE.exists():
        raise FileNotFoundError(f"Missing template file: {ENV_EXAMPLE_FILE}")
    lines = ENV_EXAMPLE_FILE.read_text(encoding="utf-8").splitlines()
    ENV_FILE.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return lines


def _prompt_non_empty(label: str, default: str) -> str:
    raw = input(f"{label} [{default}]: ").strip()
    return raw if raw else default


def main() -> int:
    print("Wanderly 2.0 — Local PostgreSQL Setup")
    print("Your password is read locally (hidden) and never logged or printed.\n")

    host = _prompt_non_empty("PostgreSQL host", "localhost")
    port_raw = _prompt_non_empty("PostgreSQL port", "5432")
    try:
        port = int(port_raw)
    except ValueError:
        print("ERROR: Port must be a valid integer.")
        return 1
    user = _prompt_non_empty("PostgreSQL user", "postgres")
    db_name = _prompt_non_empty("Target database name", TARGET_DB_NAME)

    password = getpass.getpass(f"Password for PostgreSQL user '{user}': ")
    if not password:
        print("ERROR: Password cannot be empty.")
        return 1

    print("\nChecking PostgreSQL connection...")
    try:
        with psycopg.connect(
            host=host,
            port=port,
            user=user,
            password=password,
            dbname="postgres",
            connect_timeout=5,
            autocommit=True,
        ) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT 1 FROM pg_database WHERE datname = %s",
                    (db_name,),
                )
                exists = cur.fetchone() is not None
                if exists:
                    print(f"OK: Database '{db_name}' already exists (no changes made to it).")
                else:
                    cur.execute(
                        sql.SQL("CREATE DATABASE {}").format(sql.Identifier(db_name))
                    )
                    print(f"OK: Created database '{db_name}'.")
    except psycopg.OperationalError as exc:
        print(f"ERROR: Could not connect to PostgreSQL ({type(exc).__name__}). Verify host, port, user, and password.")
        return 1

    encoded_user = quote(user, safe="")
    encoded_password = quote(password, safe="")
    encoded_db = quote(db_name, safe="")
    database_url = (
        f"postgresql+psycopg://{encoded_user}:{encoded_password}@{host}:{port}/{encoded_db}"
    )

    lines = _ensure_env_file_exists()
    lines = _upsert_env_line(lines, "DATABASE_URL", database_url)

    # Generate JWT_SECRET_KEY only if missing or still holding a placeholder.
    jwt_value = ""
    for line in lines:
        if line.startswith("JWT_SECRET_KEY="):
            jwt_value = line.split("=", 1)[1].strip()
            break
    if not jwt_value or "REPLACE_WITH" in jwt_value.upper():
        lines = _upsert_env_line(lines, "JWT_SECRET_KEY", secrets.token_urlsafe(48))
        print("OK: Generated a new random JWT_SECRET_KEY in backend/.env.")
    else:
        print("OK: Preserved existing JWT_SECRET_KEY in backend/.env.")

    ENV_FILE.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(
        f"OK: Updated DATABASE_URL in backend/.env for "
        f"{user}@{host}:{port}/{db_name} (password hidden)."
    )
    print("\nNext step: return to chat and confirm setup is complete so migrations & live verification can run.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
