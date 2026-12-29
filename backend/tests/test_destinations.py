from __future__ import annotations

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from scripts.seed_destinations import seed_destinations


def test_seed_destinations_is_idempotent(db_session: Session) -> None:
    first = seed_destinations(db_session)
    assert first["inserted"] == 34
    assert first["skipped"] == 0
    assert first["total"] == 34

    second = seed_destinations(db_session)
    assert second["inserted"] == 0
    assert second["skipped"] == 34
    assert second["total"] == 34


def test_list_destinations_pagination_search_filters_and_sorting(
    client: TestClient,
    db_session: Session,
) -> None:
    seed_destinations(db_session)

    # Pagination page 1 & page 2
    p1 = client.get("/api/v1/destinations?page=1&pageSize=10")
    assert p1.status_code == 200
    body1 = p1.json()
    assert body1["success"] is True
    assert len(body1["data"]) == 10
    assert body1["meta"] == {
        "page": 1,
        "pageSize": 10,
        "total": 34,
        "totalPages": 4,
        "hasNext": True,
        "hasPrev": False,
    }

    p4 = client.get("/api/v1/destinations?page=4&pageSize=10")
    assert p4.status_code == 200
    assert len(p4.json()["data"]) == 4
    assert p4.json()["meta"]["hasNext"] is False
    assert p4.json()["meta"]["hasPrev"] is True

    # Search by name & by JSON tag
    by_name = client.get("/api/v1/destinations?search=bali")
    assert by_name.status_code == 200
    assert any(d["id"] == "dest_1" for d in by_name.json()["data"])

    by_tag = client.get("/api/v1/destinations?q=surfing")
    assert by_tag.status_code == 200
    assert any(d["id"] == "dest_1" for d in by_tag.json()["data"])

    # Escaped LIKE wildcards do not dump entire catalog
    wildcard = client.get("/api/v1/destinations?search=%25%25%25")
    assert wildcard.status_code == 200
    assert wildcard.json()["meta"]["total"] == 0

    # Filters
    by_cat = client.get("/api/v1/destinations?category=Mountains&pageSize=50")
    assert by_cat.status_code == 200
    assert all(d["category"] == "Mountains" for d in by_cat.json()["data"])
    assert by_cat.json()["meta"]["total"] == 4

    by_region = client.get("/api/v1/destinations?region=Europe&pageSize=50")
    assert by_region.status_code == 200
    assert all(d["region"] == "Europe" for d in by_region.json()["data"])
    assert by_region.json()["meta"]["total"] > 0

    by_rating = client.get("/api/v1/destinations?minRating=4.9&pageSize=50")
    assert by_rating.status_code == 200
    assert all(d["rating"] >= 4.9 for d in by_rating.json()["data"])

    under = client.get("/api/v1/destinations?priceRange=under_550&pageSize=50")
    assert under.status_code == 200
    assert all(d["pricePerPerson"] < 550 for d in under.json()["data"])

    mid = client.get("/api/v1/destinations?priceRange=550_to_750&pageSize=50")
    assert mid.status_code == 200
    assert all(550 <= d["pricePerPerson"] <= 750 for d in mid.json()["data"])

    over = client.get("/api/v1/destinations?priceRange=over_750&pageSize=50")
    assert over.status_code == 200
    assert all(d["pricePerPerson"] > 750 for d in over.json()["data"])

    trending = client.get("/api/v1/destinations?trending=true&pageSize=50")
    assert trending.status_code == 200
    assert trending.json()["meta"]["total"] == 8
    assert all(d["isTrending"] is True for d in trending.json()["data"])

    # Sorting
    asc_prices = [
        d["pricePerPerson"]
        for d in client.get("/api/v1/destinations?sortBy=price_asc&pageSize=50").json()["data"]
    ]
    assert asc_prices == sorted(asc_prices)

    desc_prices = [
        d["pricePerPerson"]
        for d in client.get("/api/v1/destinations?sortBy=price_desc&pageSize=50").json()["data"]
    ]
    assert desc_prices == sorted(desc_prices, reverse=True)

    ratings = [
        d["rating"]
        for d in client.get("/api/v1/destinations?sortBy=rating&pageSize=50").json()["data"]
    ]
    assert ratings == sorted(ratings, reverse=True)


def test_featured_categories_and_detail_endpoints(
    client: TestClient,
    db_session: Session,
) -> None:
    seed_destinations(db_session)

    featured = client.get("/api/v1/destinations/featured")
    assert featured.status_code == 200
    feat_data = featured.json()["data"]
    assert len(feat_data) == 1
    assert feat_data[0]["isFeatured"] is True
    assert feat_data[0]["id"] == "dest_1"

    cats = client.get("/api/v1/destinations/categories")
    assert cats.status_code == 200
    cat_list = cats.json()["data"]
    assert cat_list[0] == {"name": "All", "count": 34}
    assert sum(c["count"] for c in cat_list[1:]) == 34

    detail = client.get("/api/v1/destinations/dest_1")
    assert detail.status_code == 200
    d = detail.json()["data"]
    assert d["name"] == "Bali"
    assert d["country"] == "Indonesia"
    assert d["pricePerPerson"] == 450
    assert d["weather"]["tempC"] == 29
    assert d["budget"]["stayPerNight"] == 95
    assert len(d["attractions"]) >= 1
    assert "surfing" in d["tags"]

    missing = client.get("/api/v1/destinations/does_not_exist")
    assert missing.status_code == 404
    assert missing.json()["success"] is False
