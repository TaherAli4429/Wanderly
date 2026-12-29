"""Add users.is_admin and bookings table for Cash on Delivery flow

Revision ID: 0005_cod_bookings_and_admin
Revises: 0004_trips_and_itinerary
Create Date: 2026-12-29 20:10:00
"""
from __future__ import annotations

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "0005_cod_bookings_and_admin"
down_revision: Union[str, Sequence[str], None] = "0004_trips_and_itinerary"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column(
            "is_admin",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
    )

    op.create_table(
        "bookings",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("booking_reference", sa.String(length=24), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("trip_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("destination_id", sa.String(length=50), nullable=True),
        sa.Column("destination_name", sa.String(length=150), nullable=False),
        sa.Column("country", sa.String(length=100), nullable=False),
        sa.Column("trip_title", sa.String(length=160), nullable=False),
        sa.Column("start_date", sa.Date(), nullable=False),
        sa.Column("end_date", sa.Date(), nullable=False),
        sa.Column("travelers", sa.Integer(), nullable=False, server_default=sa.text("1")),
        sa.Column("total_amount", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column(
            "currency",
            sa.String(length=8),
            nullable=False,
            server_default=sa.text("'INR'"),
        ),
        sa.Column(
            "payment_method",
            sa.String(length=32),
            nullable=False,
            server_default=sa.text("'cash_on_delivery'"),
        ),
        sa.Column(
            "booking_status",
            sa.String(length=24),
            nullable=False,
            server_default=sa.text("'confirmed'"),
        ),
        sa.Column(
            "payment_status",
            sa.String(length=24),
            nullable=False,
            server_default=sa.text("'pending'"),
        ),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("cash_received_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("confirmed_by_admin_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "end_date >= start_date",
            name=op.f("ck_bookings_date_range_valid"),
        ),
        sa.CheckConstraint(
            "travelers >= 1",
            name=op.f("ck_bookings_travelers_positive"),
        ),
        sa.CheckConstraint(
            "total_amount >= 0",
            name=op.f("ck_bookings_total_amount_non_negative"),
        ),
        sa.CheckConstraint(
            "currency = 'INR'",
            name=op.f("ck_bookings_currency_valid"),
        ),
        sa.CheckConstraint(
            "payment_method = 'cash_on_delivery'",
            name=op.f("ck_bookings_payment_method_valid"),
        ),
        sa.CheckConstraint(
            "booking_status IN ('confirmed', 'completed', 'cancelled')",
            name=op.f("ck_bookings_booking_status_valid"),
        ),
        sa.CheckConstraint(
            "payment_status IN ('pending', 'paid')",
            name=op.f("ck_bookings_payment_status_valid"),
        ),
        sa.ForeignKeyConstraint(
            ["confirmed_by_admin_id"],
            ["users.id"],
            name=op.f("fk_bookings_confirmed_by_admin_id_users"),
            ondelete="SET NULL",
        ),
        sa.ForeignKeyConstraint(
            ["destination_id"],
            ["destinations.id"],
            name=op.f("fk_bookings_destination_id_destinations"),
            ondelete="SET NULL",
        ),
        sa.ForeignKeyConstraint(
            ["trip_id"],
            ["trips.id"],
            name=op.f("fk_bookings_trip_id_trips"),
            ondelete="SET NULL",
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_bookings_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_bookings")),
        sa.UniqueConstraint(
            "booking_reference",
            name=op.f("uq_bookings_booking_reference"),
        ),
    )
    op.create_index(
        op.f("ix_bookings_booking_reference"),
        "bookings",
        ["booking_reference"],
        unique=True,
    )
    op.create_index(
        op.f("ix_bookings_booking_status"),
        "bookings",
        ["booking_status"],
        unique=False,
    )
    op.create_index(
        op.f("ix_bookings_destination_id"),
        "bookings",
        ["destination_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_bookings_payment_status"),
        "bookings",
        ["payment_status"],
        unique=False,
    )
    op.create_index(
        op.f("ix_bookings_trip_id"),
        "bookings",
        ["trip_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_bookings_user_id"),
        "bookings",
        ["user_id"],
        unique=False,
    )
    op.create_index(
        "ix_bookings_user_created",
        "bookings",
        ["user_id", "created_at"],
        unique=False,
    )
    op.create_index(
        "ix_bookings_payment_booking_status",
        "bookings",
        ["payment_status", "booking_status"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_bookings_payment_booking_status", table_name="bookings")
    op.drop_index("ix_bookings_user_created", table_name="bookings")
    op.drop_index(op.f("ix_bookings_user_id"), table_name="bookings")
    op.drop_index(op.f("ix_bookings_trip_id"), table_name="bookings")
    op.drop_index(op.f("ix_bookings_payment_status"), table_name="bookings")
    op.drop_index(op.f("ix_bookings_destination_id"), table_name="bookings")
    op.drop_index(op.f("ix_bookings_booking_status"), table_name="bookings")
    op.drop_index(op.f("ix_bookings_booking_reference"), table_name="bookings")
    op.drop_table("bookings")

    op.drop_column("users", "is_admin")
