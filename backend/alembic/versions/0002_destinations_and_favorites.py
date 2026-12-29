"""Add destinations catalog and user favorites tables

Revision ID: 0002_destinations_and_favorites
Revises: 0001_initial_auth_tables
Create Date: 2026-12-29 19:08:00
"""
from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "0002_destinations_and_favorites"
down_revision: Union[str, Sequence[str], None] = "0001_initial_auth_tables"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _jsonb_type() -> sa.types.TypeEngine:
    return sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql")


def upgrade() -> None:
    op.create_table(
        "destinations",
        sa.Column("id", sa.String(length=50), nullable=False),
        sa.Column("name", sa.String(length=150), nullable=False),
        sa.Column("country", sa.String(length=100), nullable=False),
        sa.Column("region", sa.String(length=80), nullable=False),
        sa.Column("category", sa.String(length=50), nullable=False),
        sa.Column("image_url", sa.Text(), nullable=False),
        sa.Column("gallery_urls", _jsonb_type(), nullable=False),
        sa.Column("blurhash", sa.String(length=100), nullable=False, server_default=""),
        sa.Column("tags", _jsonb_type(), nullable=False),
        sa.Column("rating", sa.Float(), nullable=False, server_default=sa.text("0")),
        sa.Column("reviews_count", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("price_per_person", sa.Integer(), nullable=False),
        sa.Column("price_label", sa.String(length=50), nullable=False),
        sa.Column("duration_label", sa.String(length=50), nullable=False),
        sa.Column("tagline", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("highlights", _jsonb_type(), nullable=False),
        sa.Column("best_time_to_visit", sa.String(length=255), nullable=False),
        sa.Column("weather", _jsonb_type(), nullable=False),
        sa.Column("attractions", _jsonb_type(), nullable=False),
        sa.Column("things_to_do", _jsonb_type(), nullable=False),
        sa.Column("travel_tips", _jsonb_type(), nullable=False),
        sa.Column("budget", _jsonb_type(), nullable=False),
        sa.Column("is_featured", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("is_trending", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("is_recommended", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("popularity_score", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "rating >= 0 AND rating <= 5",
            name=op.f("ck_destinations_rating_range"),
        ),
        sa.CheckConstraint(
            "reviews_count >= 0",
            name=op.f("ck_destinations_reviews_count_non_negative"),
        ),
        sa.CheckConstraint(
            "price_per_person >= 0",
            name=op.f("ck_destinations_price_non_negative"),
        ),
        sa.CheckConstraint(
            "popularity_score >= 0",
            name=op.f("ck_destinations_popularity_non_negative"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_destinations")),
    )
    op.create_index(op.f("ix_destinations_category"), "destinations", ["category"], unique=False)
    op.create_index(
        "ix_destinations_category_rating", "destinations", ["category", "rating"], unique=False
    )
    op.create_index(op.f("ix_destinations_country"), "destinations", ["country"], unique=False)
    op.create_index(
        op.f("ix_destinations_is_featured"), "destinations", ["is_featured"], unique=False
    )
    op.create_index(
        op.f("ix_destinations_is_recommended"), "destinations", ["is_recommended"], unique=False
    )
    op.create_index(
        op.f("ix_destinations_is_trending"), "destinations", ["is_trending"], unique=False
    )
    op.create_index(op.f("ix_destinations_name"), "destinations", ["name"], unique=False)
    op.create_index(
        op.f("ix_destinations_popularity_score"),
        "destinations",
        ["popularity_score"],
        unique=False,
    )
    op.create_index(
        op.f("ix_destinations_price_per_person"),
        "destinations",
        ["price_per_person"],
        unique=False,
    )
    op.create_index(op.f("ix_destinations_rating"), "destinations", ["rating"], unique=False)
    op.create_index(op.f("ix_destinations_region"), "destinations", ["region"], unique=False)
    op.create_index(
        "ix_destinations_region_category", "destinations", ["region", "category"], unique=False
    )

    op.create_table(
        "favorites",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("destination_id", sa.String(length=50), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["destination_id"],
            ["destinations.id"],
            name=op.f("fk_favorites_destination_id_destinations"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_favorites_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_favorites")),
        sa.UniqueConstraint(
            "user_id",
            "destination_id",
            name="uq_favorites_user_destination",
        ),
    )
    op.create_index(
        op.f("ix_favorites_destination_id"), "favorites", ["destination_id"], unique=False
    )
    op.create_index(op.f("ix_favorites_user_id"), "favorites", ["user_id"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_favorites_user_id"), table_name="favorites")
    op.drop_index(op.f("ix_favorites_destination_id"), table_name="favorites")
    op.drop_table("favorites")

    op.drop_index("ix_destinations_region_category", table_name="destinations")
    op.drop_index(op.f("ix_destinations_region"), table_name="destinations")
    op.drop_index(op.f("ix_destinations_rating"), table_name="destinations")
    op.drop_index(op.f("ix_destinations_price_per_person"), table_name="destinations")
    op.drop_index(op.f("ix_destinations_popularity_score"), table_name="destinations")
    op.drop_index(op.f("ix_destinations_name"), table_name="destinations")
    op.drop_index(op.f("ix_destinations_is_trending"), table_name="destinations")
    op.drop_index(op.f("ix_destinations_is_recommended"), table_name="destinations")
    op.drop_index(op.f("ix_destinations_is_featured"), table_name="destinations")
    op.drop_index(op.f("ix_destinations_country"), table_name="destinations")
    op.drop_index("ix_destinations_category_rating", table_name="destinations")
    op.drop_index(op.f("ix_destinations_category"), table_name="destinations")
    op.drop_table("destinations")
