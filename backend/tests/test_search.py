"""Tests for search endpoints."""

import pytest


def test_search_requires_procedure(client):
    """Search should require procedure parameter."""
    response = client.get("/api/v1/search", params={"zip": "94102"})
    assert response.status_code == 422  # Validation error


def test_search_requires_zip(client):
    """Search should require zip parameter."""
    response = client.get("/api/v1/search", params={"procedure": "knee"})
    assert response.status_code == 422  # Validation error


def test_search_returns_results(client):
    """Search should return results with valid parameters."""
    response = client.get(
        "/api/v1/search",
        params={
            "procedure": "knee replacement",
            "zip": "94102",
        },
    )
    assert response.status_code == 200

    data = response.json()
    assert "query" in data
    assert "results" in data
    assert "meta" in data
    assert len(data["results"]) > 0


def test_search_result_structure(client):
    """Search results should have expected structure."""
    response = client.get(
        "/api/v1/search",
        params={
            "procedure": "knee",
            "zip": "94102",
            "payer": "Blue Cross",
        },
    )
    assert response.status_code == 200

    data = response.json()
    result = data["results"][0]

    # Check required fields
    assert "hospital_id" in result
    assert "hospital_name" in result
    assert "distance_miles" in result
    assert "pricing" in result
    assert "rate_ratio" in result
    assert "confidence" in result
    assert "risk_score" in result

    # Check pricing structure
    pricing = result["pricing"]
    assert "cash_price" in pricing
    assert "negotiated_rate" in pricing

    # Check risk structure
    risk = result["risk_score"]
    assert "score" in risk
    assert "tier" in risk
    assert "top_drivers" in risk


def test_search_sort_by_risk(client):
    """Search should sort by risk when specified."""
    response = client.get(
        "/api/v1/search",
        params={
            "procedure": "knee",
            "zip": "94102",
            "sort_by": "risk",
        },
    )
    assert response.status_code == 200

    data = response.json()
    results = data["results"]

    # Results should be sorted by risk score descending
    for i in range(len(results) - 1):
        assert results[i]["risk_score"]["score"] >= results[i + 1]["risk_score"]["score"]
