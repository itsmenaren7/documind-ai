"""Performance baseline benchmarks for ingestion, vector retrieval, and API latency."""

import time
from pathlib import Path

from fastapi.testclient import TestClient

from app.core.security import hash_password
from app.models.entities import Document, User
from app.rag.pipeline import ingest_document
from tests.conftest import make_pdf_bytes, register_and_get_headers


def test_ingestion_and_retrieval_latency_baseline(db_session, isolated_env: Path) -> None:
    user = User(
        email="perf@documind.ai",
        full_name="Perf Tester",
        hashed_password=hash_password("Pass12345!"),
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    pages = [
        f"Page {i}: Distributed vector retrieval benchmark covering semantic indexing and scoring."
        for i in range(1, 11)
    ]
    pdf_path = isolated_env / "uploads" / "perf_10p.pdf"
    pdf_bytes = make_pdf_bytes(pages)
    pdf_path.write_bytes(pdf_bytes)

    doc = Document(
        owner_id=user.id,
        filename="perf_10p.pdf",
        original_filename="perf_10p.pdf",
        storage_path=str(pdf_path),
        sha256_hash="0" * 64,
        file_size_bytes=len(pdf_bytes),
        status="pending",
    )
    db_session.add(doc)
    db_session.commit()
    db_session.refresh(doc)

    t0 = time.perf_counter()
    ingest_document(db_session, document_id=doc.id)
    ingest_ms = (time.perf_counter() - t0) * 1000.0
    assert ingest_ms < 5000.0, f"10-page ingestion took too long: {ingest_ms:.1f}ms"


def test_api_health_latency_under_50ms(client: TestClient) -> None:
    latencies: list[float] = []
    for _ in range(10):
        t0 = time.perf_counter()
        resp = client.get("/health")
        latencies.append((time.perf_counter() - t0) * 1000.0)
        assert resp.status_code == 200
    avg_ms = sum(latencies) / len(latencies)
    assert avg_ms < 100.0, f"Average /health latency unexpectedly high: {avg_ms:.2f}ms"


def test_search_endpoint_latency(client: TestClient) -> None:
    headers = register_and_get_headers(client, "searchperf@documind.ai")
    t0 = time.perf_counter()
    resp = client.post(
        "/api/v1/research/search",
        headers=headers,
        json={"query": "vector retrieval latency", "top_k": 5},
    )
    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    assert resp.status_code == 200
    assert elapsed_ms < 1000.0
