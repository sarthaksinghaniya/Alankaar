"""End-to-end API tests for ALANKAAR backend."""

import os
from pathlib import Path
import sys
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.main import app  # noqa: E402
from app.config import get_settings  # noqa: E402


def test_public_endpoints_and_privacy():
    with TestClient(app) as client:
        res = client.get("/api/health")
        assert res.status_code == 200
        assert res.json()["status"] == "ok"
        assert res.json()["database"] == "connected"
        assert res.headers.get("x-content-type-options") == "nosniff"
        assert res.headers.get("x-frame-options") == "SAMEORIGIN"

        missing_api = client.get("/api/does-not-exist")
        assert missing_api.status_code == 404

        spa_root = client.get("/")
        assert spa_root.status_code == 200
        assert "ALANKAAR" in spa_root.text

        pub_settings = client.get("/api/settings/public").json()
        assert pub_settings["official_email"] == "alankaarforum@gmail.com"

        stats = client.get("/api/stats").json()
        assert stats["total_members"] == 175
        assert stats["core_committee_members"] == 14
        assert stats["active_teams"] == 4
        assert stats["events_documented"] == 4

        members_res = client.get("/api/members?search=Aryan").json()
        assert members_res["total"] >= 1
        # Privacy default: public_show_phone and public_show_email are False
        first = members_res["members"][0]
        assert first["phone"] is None
        assert first["email"] is None
        assert first["phone_visible"] is False
        assert first["email_visible"] is False

        core = client.get("/api/core-committee").json()
        assert core["total"] == 14

        teams = client.get("/api/teams").json()
        assert len(teams["teams"]) == 4

        events = client.get("/api/events").json()
        assert len(events["events"]) == 4

        ev_detail = client.get("/api/events/rangoli-competition")
        assert ev_detail.status_code == 200
        assert len(ev_detail.json()["photos"]) == 3

        gallery = client.get("/api/gallery").json()
        assert len(gallery["items"]) == 7


def test_admin_auth_crud_and_excel():
    settings = get_settings()
    with TestClient(app) as client:
        # Unauthenticated admin call must fail
        unauth = client.get("/api/admin/overview")
        assert unauth.status_code == 401

        # Login with seeded admin credentials
        login = client.post(
            "/api/auth/login",
            json={
                "email": settings.ALANKAAR_ADMIN_EMAIL,
                "password": settings.ALANKAAR_ADMIN_PASSWORD,
            },
        )
        assert login.status_code == 200
        token = login.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Create member, edit, archive, restore, permanent delete
        created = client.post(
            "/api/admin/members",
            headers=headers,
            json={
                "full_name": "Test Verification Artist",
                "team": "Creative Team",
                "course": "BFA",
                "academic_year": "2nd",
                "college": "BBDU",
                "phone": "9999988888",
                "email": "test.artist@example.com",
            },
        )
        assert created.status_code == 201
        mid = created.json()["id"]

        updated = client.put(
            f"/api/admin/members/{mid}",
            headers=headers,
            json={"designation": "Illustrator"},
        )
        assert updated.status_code == 200
        assert updated.json()["designation"] == "Illustrator"

        archived = client.post(f"/api/admin/members/{mid}/archive", headers=headers)
        assert archived.status_code == 200
        assert archived.json()["membership_status"] == "archived"

        restored = client.post(f"/api/admin/members/{mid}/restore", headers=headers)
        assert restored.status_code == 200
        assert restored.json()["membership_status"] == "active"

        deleted = client.delete(f"/api/admin/members/{mid}", headers=headers)
        assert deleted.status_code == 200

        # Bulk update course, year, and bulk delete
        m1 = client.post(
            "/api/admin/members",
            headers=headers,
            json={"full_name": "Bulk Test One", "team": "Media Team", "course": "BBA", "academic_year": "1st"},
        ).json()["id"]
        m2 = client.post(
            "/api/admin/members",
            headers=headers,
            json={"full_name": "Bulk Test Two", "team": "Media Team", "course": "BBA", "academic_year": "1st"},
        ).json()["id"]
        bulk_res = client.post(
            "/api/admin/members/bulk-update",
            headers=headers,
            json={"member_ids": [m1, m2], "course": "B.Tech CSE (AI)", "academic_year": "2nd"},
        )
        assert bulk_res.status_code == 200
        assert bulk_res.json()["updated_count"] == 2
        bulk_del = client.post(
            "/api/admin/members/bulk-update",
            headers=headers,
            json={"member_ids": [m1, m2], "action": "delete"},
        )
        assert bulk_del.status_code == 200
        assert bulk_del.json()["action"] == "delete"

        # Export Excel
        export = client.get("/api/admin/excel/export", headers=headers)
        assert export.status_code == 200
        assert len(export.content) > 1000

        # Inspect Alankaar.xlsx
        xlsx_path = Path(__file__).resolve().parent.parent.parent / "Alankaar.xlsx"
        with open(xlsx_path, "rb") as fh:
            inspect_res = client.post(
                "/api/admin/excel/inspect",
                headers=headers,
                files={"file": ("Alankaar.xlsx", fh, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")},
            )
        assert inspect_res.status_code == 200
        assert inspect_res.json()["total_records"] == 175
        assert inspect_res.json()["duplicate_count"] > 0

        # Submit contact form and check admin inbox
        contact = client.post(
            "/api/contact",
            json={
                "name": "Campus Student",
                "email": "student@bbdu.ac.in",
                "subject": "Joining Creative Team",
                "message": "Interested in participating in upcoming fine arts events.",
            },
        )
        assert contact.status_code == 201
        msg_id = contact.json()["id"]
        inbox = client.get("/api/admin/messages", headers=headers).json()
        assert any(m["id"] == msg_id for m in inbox)

        # Clean up test contact message and test activity logs so live DB remains pristine
        from app.database import SessionLocal
        from app.models import ActivityLog, ContactMessage
        with SessionLocal() as db:
            db.query(ContactMessage).filter(ContactMessage.id == msg_id).delete()
            db.query(ActivityLog).filter(ActivityLog.action.in_([
                "ADMIN_LOGIN", "MEMBER_CREATED", "MEMBER_UPDATED",
                "MEMBER_ARCHIVED", "MEMBER_RESTORED", "MEMBER_DELETED_PERMANENT",
                "MEMBER_BULK_UPDATED", "MEMBER_BULK_DELETED", "EXCEL_EXPORT"
            ])).delete(synchronize_session=False)
            db.commit()
