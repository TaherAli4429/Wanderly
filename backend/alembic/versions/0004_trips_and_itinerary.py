"""Add trips and trip_itinerary_items tables

Revision ID: 0004_trips_and_itinerary
Revises: 0003_reviews_and_notifications
Create Date: 2026-12-29 19:16:00
"""
from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "0004_trips_and_itinerary"
down_revision: Union[str, Sequence[str], None] = "0003_reviews_and_notifications"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "trips",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("destination_id", sa.String(length=50), nullable=True),
        sa.Column("destination_name", sa.String(length=150), nullable=False),
        sa.Column("country", sa.String(length=100), nullable=False),
        sa.Column("cover_image", sa.Text(), nullable=False),
        sa.Column("title", sa.String(length=160), nullable=False),
        sa.Column("start_date", sa.Date(), nullable=False),
        sa.Column("end_date", sa.Date(), nullable=False),
        sa.Column("travelers", sa.Integer(), nullable=False, server_default=sa.text("1")),
        sa.Column("budget_total", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column(
            "status",
            sa.String(length=20),
            nullable=False,
            server_default=sa.text("'upcoming'"),
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "end_date >= start_date",
            name=op.f("ck_trips_date_range_valid"),
        ),
        sa.CheckConstraint(
            "travelers >= 1",
            name=op.f("ck_trips_travelers_positive"),
        ),
        sa.CheckConstraint(
            "budget_total >= 0",
            name=op.f("ck_trips_budget_non_negative"),
        ),
        sa.CheckConstraint(
            "status IN ('upcoming', 'past')",
            name=op.f("ck_trips_status_valid"),
        ),
        sa.ForeignKeyConstraint(
            ["destination_id"],
            ["destinations.id"],
            name=op.f("fk_trips_destination_id_destinations"),
            ondelete="SET NULL",
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_trips_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_trips")),
    )
    op.create_index(op.f("ix_trips_destination_id"), "trips", ["destination_id"], unique=False)
    op.create_index(op.f("ix_trips_status"), "trips", ["status"], unique=False)
    op.create_index(op.f("ix_trips_user_id"), "trips", ["user_id"], unique=False)
    op.create_index(
        "ix_trips_user_status_start",
        "trips",
        ["user_id", "status", "start_date"],
        unique=False,
    )

    op.create_table(
        "trip_itinerary_items",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("trip_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("day", sa.Integer(), nullable=False),
        sa.Column("time", sa.String(length=16), nullable=False),
        sa.Column("title", sa.String(length=180), nullable=False),
        sa.Column("location", sa.String(length=180), nullable=False),
        sa.Column("category", sa.String(length=20), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "day >= 1",
            name=op.f("ck_trip_itinerary_items_day_positive"),
        ),
        sa.CheckConstraint(
            "category IN ('stay', 'dining', 'explore', 'transit')",
            name=op.f("ck_trip_itinerary_items_category_valid"),
        ),
        sa.ForeignKeyConstraint(
            ["trip_id"],
            ["trips.id"],
            name=op.f("fk_trip_itinerary_items_trip_id_trips"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_trip_itinerary_items")),
    )
    op.create_index(
        op.f("ix_trip_itinerary_items_trip_id"),
        "trip_itinerary_items",
        ["trip_id"],
        unique=False,
    )
    op.create_index(
        "ix_trip_itinerary_trip_day_time",
        "trip_itinerary_items",
        ["trip_id", "day", "time"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_trip_itinerary_trip_day_time", table_name="trip_itinerary_items")
    op.drop_index(op.f("ix_trip_itinerary_items_trip_id"), table_name="trip_itinerary_items")
    op.drop_table("trip_itinerary_items")

    op.drop_index("ix_trips_user_status_start", table_name="trips")
    op.drop_index(op.f("ix_trips_user_id"), table_name="trips")
    op.drop_index(op.f("ix_trips_status"), table_name="trips")
    op.drop_index(op.f("ix_trips_destination_id"), table_name="trips")
    op.drop_table("trips")
