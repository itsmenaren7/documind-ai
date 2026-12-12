"""Integration tests for Enterprise Projects, Risks, Security Center, RBAC, Analytics & Exports."""

import io
import time

import docx
import openpyxl
from fastapi.testclient import TestClient

from tests.conftest import make_pdf_bytes, register_and_get_headers


def _make_docx_bytes(text: str) -> bytes:
    doc = docx.Document()
    doc.add_paragraph(text)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def _make_xlsx_bytes(rows: list[list[str]]) -> bytes:
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "SiteMetrics"
    for row in rows:
        ws.append(row)
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def _wait_doc(client: TestClient, headers: dict[str, str], doc_id: str) -> dict:
    for _ in range(80):
        resp = client.get(f"/api/v1/documents/{doc_id}", headers=headers)
        assert resp.status_code == 200
        data = resp.json()
        if data["status"] in {"completed", "failed"}:
            return data
        time.sleep(0.1)
    raise AssertionError("Document ingestion timed out")


def test_enterprise_projects_multiformat_security_rbac_and_exports(client: TestClient) -> None:
    admin_headers = register_and_get_headers(client, "admin@documind.ai", "Enterprise Admin")
    user_headers = register_and_get_headers(client, "analyst@documind.ai", "Site Researcher")

    # Verify RBAC assignment: first user = admin, second = researcher
    me_admin = client.get("/api/v1/auth/me", headers=admin_headers).json()
    me_user = client.get("/api/v1/auth/me", headers=user_headers).json()
    assert me_admin["role"] == "admin"
    assert me_user["role"] == "researcher"

    # Researcher blocked from admin user list & security checks
    assert client.get("/api/v1/users", headers=user_headers).status_code == 403
    assert client.post("/api/v1/security/run-checks", headers=user_headers).status_code == 403

    # Admin creates a construction project
    proj_resp = client.post(
        "/api/v1/projects",
        headers=admin_headers,
        json={
            "name": "Dubai Marina Tower A",
            "code": "DXB-MTR-01",
            "sector": "construction",
            "location": "Dubai, UAE",
            "description": "High-rise commercial tower construction intelligence.",
        },
    )
    assert proj_resp.status_code == 201, proj_resp.text
    project_id = proj_resp.json()["id"]

    # Upload PDF + DOCX + XLSX into the project
    pdf_bytes = make_pdf_bytes(
        [
            "Tower A Progress Report: Curtain wall installation is lagging behind by 14 days. "
            "Waterproofing inspection failed with critical leakage on Basement P2."
        ]
    )
    docx_bytes = _make_docx_bytes(
        "Subcontractor GulfMEP rework caused a 9 day delay and 185000 AED overtime cost."
    )
    xlsx_bytes = _make_xlsx_bytes(
        [
            ["Area", "Metric", "Status"],
            ["Concrete", "45 MPa", "Passed"],
            ["Rebar", "120000 AED saved", "On Track"],
        ]
    )

    up = client.post(
        "/api/v1/documents/upload",
        headers=admin_headers,
        data={"project_id": project_id},
        files=[
            ("files", ("tower_progress.pdf", pdf_bytes, "application/pdf")),
            (
                "files",
                (
                    "contractor_memo.docx",
                    docx_bytes,
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                ),
            ),
            (
                "files",
                (
                    "cost_sheet.xlsx",
                    xlsx_bytes,
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                ),
            ),
        ],
    )
    assert up.status_code == 202, up.text
    for item in up.json()["uploaded"]:
        done = _wait_doc(client, admin_headers, item["document"]["id"])
        assert done["status"] == "completed"
        assert "storage_path" not in done

    # Executive analytics reflects real multi-format counts and open risks
    analytics = client.get("/api/v1/analytics/overview?days=7", headers=admin_headers)
    assert analytics.status_code == 200
    a_data = analytics.json()
    assert a_data["total_documents"] == 3
    assert a_data["processed_documents"] == 3
    assert a_data["total_projects"] == 1
    assert a_data["outstanding_risks"] >= 1
    formats = {f["format"] for f in a_data["format_distribution"]}
    assert formats == {"PDF", "DOCX", "XLSX"}

    # Project analytics + risk resolution toggle
    p_ana = client.get(
        f"/api/v1/projects/{project_id}/analytics?include_ai_summary=true",
        headers=admin_headers,
    )
    assert p_ana.status_code == 200
    pa_data = p_ana.json()
    assert len(pa_data["risks"]) >= 1
    assert pa_data["ai_summary"] is not None
    risk_id = pa_data["risks"][0]["id"]
    patched_risk = client.patch(
        f"/api/v1/risks/{risk_id}",
        headers=admin_headers,
        json={"status": "resolved"},
    )
    assert patched_risk.status_code == 200
    assert patched_risk.json()["status"] == "resolved"

    # Security Center live probe execution & overview
    sec_run = client.post("/api/v1/security/run-checks", headers=admin_headers)
    assert sec_run.status_code == 200, sec_run.text
    sec_data = sec_run.json()
    assert sec_data["total_tests"] == 10
    assert sec_data["passed_tests"] >= 7
    assert sec_data["security_score"] is not None

    sec_ov = client.get("/api/v1/security/overview", headers=admin_headers)
    assert sec_ov.status_code == 200
    assert len(sec_ov.json()["category_summary"]) == 8

    # User management role promotion
    promote = client.patch(
        f"/api/v1/users/{me_user['id']}",
        headers=admin_headers,
        json={"role": "security_analyst"},
    )
    assert promote.status_code == 200
    assert promote.json()["role"] == "security_analyst"
    assert client.post("/api/v1/security/run-checks", headers=user_headers).status_code == 200

    # AI Assistant streaming, regenerate, and clear
    sess = client.post(
        "/api/v1/research/sessions",
        headers=admin_headers,
        json={"title": "Project Deep Dive", "project_id": project_id, "selected_document_ids": []},
    ).json()
    stream_resp = client.post(
        f"/api/v1/research/sessions/{sess['id']}/stream",
        headers=admin_headers,
        json={"question": "What caused delays on Tower A?", "mode": "analyst"},
    )
    assert stream_resp.status_code == 200
    assert '"type": "done"' in stream_resp.text

    regen = client.post(
        f"/api/v1/research/sessions/{sess['id']}/regenerate?mode=summary",
        headers=admin_headers,
    )
    assert regen.status_code == 200

    cleared = client.delete(
        f"/api/v1/research/sessions/{sess['id']}/messages",
        headers=admin_headers,
    )
    assert cleared.status_code == 200
    assert cleared.json()["messages"] == []

    # Reports: system security audit report + CSV & PDF export
    sec_rep = client.post(
        "/api/v1/reports/generate",
        headers=admin_headers,
        json={"report_type": "security_audit", "document_ids": []},
    )
    assert sec_rep.status_code == 201
    rep_id = sec_rep.json()["id"]

    csv_exp = client.get(f"/api/v1/reports/{rep_id}/export?format=csv", headers=admin_headers)
    assert csv_exp.status_code == 200
    assert "test_code" in csv_exp.text

    pdf_exp = client.get(f"/api/v1/reports/{rep_id}/export?format=pdf", headers=admin_headers)
    assert pdf_exp.status_code == 200
    assert pdf_exp.content.startswith(b"%PDF-")

    # Audit logs recorded actions
    logs = client.get("/api/v1/audit-logs", headers=admin_headers)
    assert logs.status_code == 200
    actions = {entry["action"] for entry in logs.json()}
    assert "document.upload" in actions
    assert "security.run_checks" in actions
    assert "user.access_updated" in actions
