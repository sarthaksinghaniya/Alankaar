"""Protected Administrator API endpoints for full forum management."""

from datetime import datetime, timezone
from io import BytesIO
import json
import re
from typing import Any
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import StreamingResponse
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.auth import get_current_admin
from app.database import get_db
from app.excel_service import (
    EMAIL_RE,
    PHONE_RE,
    clean_email,
    clean_phone,
    clean_str,
    execute_excel_import,
    export_members_workbook,
    inspect_workbook_bytes,
    normalize_team_name,
    normalize_year_group,
)
from app.models import (
    ActivityLog,
    AdminUser,
    ContactMessage,
    Event,
    EventPhoto,
    GalleryItem,
    ImportBatch,
    Member,
)
from app.routers.public import get_or_create_site_settings, serialize_event
from app.schemas import (
    ActivityLogOut,
    BulkMemberUpdate,
    ContactOut,
    EventCreate,
    EventOut,
    EventUpdate,
    GalleryItemOut,
    GalleryItemUpdate,
    MemberAdminOut,
    MemberCreate,
    MemberUpdate,
    SiteSettingsOut,
    SiteSettingsUpdate,
)
from app.storage import get_storage

router = APIRouter(prefix="/api/admin", tags=["admin"])


def _log(
    db: Session,
    admin: AdminUser,
    action: str,
    entity_type: str,
    summary: str,
    entity_id: Any = None,
    details: dict[str, Any] | None = None,
) -> None:
    db.add(
        ActivityLog(
            admin_email=admin.email,
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id) if entity_id is not None else None,
            summary=summary,
            details_json=json.dumps(details) if details else None,
        )
    )


def _slugify(title: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", title.strip().lower()).strip("-")
    return slug or "event"


@router.get("/overview")
def admin_overview(
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    all_members = db.query(Member).all()
    active_members = [m for m in all_members if m.membership_status == "active"]
    archived_members = [m for m in all_members if m.membership_status != "active"]

    team_counts: dict[str, int] = {}
    for m in active_members:
        team_counts[m.team] = team_counts.get(m.team, 0) + 1

    missing_email = sum(1 for m in active_members if not m.email)
    missing_phone = sum(1 for m in active_members if not m.phone)
    missing_course = sum(1 for m in active_members if not m.course)
    missing_year = sum(1 for m in active_members if not m.academic_year)
    flagged_duplicates = sum(1 for m in active_members if m.is_duplicate_flagged)

    events_count = db.query(Event).filter(Event.is_archived.is_(False)).count()
    gallery_count = db.query(GalleryItem).count()
    unread_messages = db.query(ContactMessage).filter(ContactMessage.status == "unread").count()

    recent_logs = db.query(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(10).all()
    recent_imports = db.query(ImportBatch).order_by(ImportBatch.created_at.desc()).limit(5).all()

    return {
        "total_active": len(active_members),
        "total_archived": len(archived_members),
        "core_committee_count": sum(1 for m in active_members if m.is_core_committee or m.team == "Core Team"),
        "team_distribution": team_counts,
        "data_health": {
            "missing_email": missing_email,
            "missing_phone": missing_phone,
            "missing_course": missing_course,
            "missing_year": missing_year,
            "flagged_duplicates": flagged_duplicates,
        },
        "events_count": events_count,
        "gallery_count": gallery_count,
        "unread_messages": unread_messages,
        "recent_logs": [ActivityLogOut.model_validate(l) for l in recent_logs],
        "recent_imports": [
            {
                "id": b.id,
                "filename": b.filename,
                "mode": b.mode,
                "imported_count": b.imported_count,
                "skipped_count": b.skipped_count,
                "duplicate_count": b.duplicate_count,
                "imported_by": b.imported_by,
                "created_at": b.created_at,
            }
            for b in recent_imports
        ],
    }


# ---------- MEMBERS CRUD ----------

@router.get("/members", response_model=list[MemberAdminOut])
def admin_list_members(
    search: str | None = Query(default=None),
    team: str | None = Query(default=None),
    status: str = Query(default="active"),
    duplicates_only: bool = Query(default=False),
    missing_contact_only: bool = Query(default=False),
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    q = db.query(Member)
    if status != "all":
        q = q.filter(Member.membership_status == status)
    if team:
        q = q.filter(Member.team == team)
    if duplicates_only:
        q = q.filter(Member.is_duplicate_flagged.is_(True))
    if missing_contact_only:
        q = q.filter((Member.email.is_(None)) | (Member.phone.is_(None)))
    if search:
        like = f"%{search.strip()}%"
        q = q.filter(
            Member.full_name.ilike(like)
            | Member.email.ilike(like)
            | Member.phone.ilike(like)
            | Member.course.ilike(like)
            | Member.designation.ilike(like)
        )
    return q.order_by(Member.team.asc(), Member.core_order.asc(), func.lower(Member.full_name).asc()).all()


@router.post("/members", response_model=MemberAdminOut, status_code=201)
def admin_create_member(
    payload: MemberCreate,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    name = clean_str(payload.full_name)
    if not name:
        raise HTTPException(status_code=400, detail="Full name is required.")

    team = normalize_team_name(payload.team) or "Creative Team"
    phone = clean_phone(payload.phone)
    email = clean_email(payload.email)

    if email and not EMAIL_RE.match(email):
        raise HTTPException(status_code=400, detail="Invalid email address format.")
    if phone and not PHONE_RE.match(phone):
        raise HTTPException(status_code=400, detail="Phone number must contain 10 digits.")

    dup_reasons: list[str] = []
    if phone and db.query(Member).filter(Member.phone == phone, Member.membership_status == "active").first():
        dup_reasons.append("matching phone in active directory")
    if email and db.query(Member).filter(Member.email == email, Member.membership_status == "active").first():
        dup_reasons.append("matching email in active directory")

    year_raw = clean_str(payload.academic_year)
    member = Member(
        serial_no=clean_str(payload.serial_no),
        full_name=name,
        team=team,
        designation=clean_str(payload.designation),
        phone=phone,
        email=email,
        academic_year=year_raw,
        academic_year_group=normalize_year_group(year_raw),
        course=clean_str(payload.course),
        college=clean_str(payload.college),
        photo_url=clean_str(payload.photo_url),
        membership_status="active",
        is_core_committee=bool(payload.is_core_committee or team == "Core Team"),
        core_order=payload.core_order,
        show_phone=payload.show_phone,
        show_email=payload.show_email,
        is_duplicate_flagged=bool(dup_reasons),
        duplicate_note=", ".join(dup_reasons) if dup_reasons else None,
        source_sheet="Admin Portal",
    )
    db.add(member)
    db.flush()
    _log(db, admin, "MEMBER_CREATED", "member", f"Added member {member.full_name} ({member.team}).", member.id)
    db.commit()
    db.refresh(member)
    return member


@router.put("/members/{member_id}", response_model=MemberAdminOut)
def admin_update_member(
    member_id: int,
    payload: MemberUpdate,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    member = db.query(Member).filter(Member.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found.")

    data = payload.model_dump(exclude_unset=True)
    if "serial_no" in data:
        member.serial_no = clean_str(data["serial_no"])
    if "full_name" in data:
        cleaned = clean_str(data["full_name"])
        if not cleaned:
            raise HTTPException(status_code=400, detail="Full name cannot be empty.")
        member.full_name = cleaned
    if "team" in data and data["team"] is not None:
        member.team = normalize_team_name(data["team"]) or member.team
        if member.team == "Core Team" and "is_core_committee" not in data:
            member.is_core_committee = True
    if "designation" in data:
        member.designation = clean_str(data["designation"])
    if "phone" in data:
        phone = clean_phone(data["phone"])
        if phone and not PHONE_RE.match(phone):
            raise HTTPException(status_code=400, detail="Phone number must contain 10 digits.")
        member.phone = phone
    if "email" in data:
        email = clean_email(data["email"])
        if email and not EMAIL_RE.match(email):
            raise HTTPException(status_code=400, detail="Invalid email address format.")
        member.email = email
    if "academic_year" in data:
        yr = clean_str(data["academic_year"])
        member.academic_year = yr
        member.academic_year_group = normalize_year_group(yr)
    if "course" in data:
        member.course = clean_str(data["course"])
    if "college" in data:
        member.college = clean_str(data["college"])
    if "photo_url" in data:
        member.photo_url = clean_str(data["photo_url"])
    if "is_core_committee" in data and data["is_core_committee"] is not None:
        member.is_core_committee = bool(data["is_core_committee"])
    if "core_order" in data and data["core_order"] is not None:
        member.core_order = int(data["core_order"])
    if "show_phone" in data and data["show_phone"] is not None:
        member.show_phone = bool(data["show_phone"])
    if "show_email" in data and data["show_email"] is not None:
        member.show_email = bool(data["show_email"])
    if "membership_status" in data and data["membership_status"] in {"active", "archived"}:
        member.membership_status = data["membership_status"]
        member.archived_at = datetime.now(timezone.utc) if member.membership_status == "archived" else None
    if "is_duplicate_flagged" in data and data["is_duplicate_flagged"] is not None:
        member.is_duplicate_flagged = bool(data["is_duplicate_flagged"])
        if not member.is_duplicate_flagged:
            member.duplicate_note = None

    _log(db, admin, "MEMBER_UPDATED", "member", f"Updated member {member.full_name} (ID #{member.id}).", member.id)
    db.commit()
    db.refresh(member)
    return member


@router.post("/members/bulk-update")
def admin_bulk_update_members(
    payload: BulkMemberUpdate,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    targets = db.query(Member).filter(Member.id.in_(payload.member_ids)).all()
    if not targets:
        raise HTTPException(status_code=404, detail="No matching members found.")

    if payload.action == "delete":
        count = len(targets)
        for m in targets:
            db.delete(m)
        _log(db, admin, "MEMBER_BULK_DELETED", "member", f"Permanently deleted {count} member(s).", details={"ids": payload.member_ids})
        db.commit()
        return {"updated_count": count, "action": "delete"}

    for m in targets:
        if payload.course is not None:
            m.course = clean_str(payload.course)
        if payload.academic_year is not None:
            yr = clean_str(payload.academic_year)
            m.academic_year = yr
            m.academic_year_group = normalize_year_group(yr)
        if payload.team is not None:
            m.team = normalize_team_name(payload.team) or m.team
            if m.team == "Core Team":
                m.is_core_committee = True
        if payload.college is not None:
            m.college = clean_str(payload.college)
        if payload.designation is not None:
            m.designation = clean_str(payload.designation)
        if payload.action == "archive":
            m.membership_status = "archived"
            m.archived_at = datetime.now(timezone.utc)
        elif payload.action == "restore":
            m.membership_status = "active"
            m.archived_at = None

    _log(
        db,
        admin,
        "MEMBER_BULK_UPDATED",
        "member",
        f"Bulk updated {len(targets)} member record(s).",
        details=payload.model_dump(exclude_unset=True),
    )
    db.commit()
    return {"updated_count": len(targets)}


@router.delete("/members/{member_id}/photo", response_model=MemberAdminOut)
def admin_remove_member_photo(
    member_id: int,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    member = db.query(Member).filter(Member.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found.")
    member.photo_url = None
    _log(db, admin, "MEMBER_PHOTO_REMOVED", "member", f"Removed profile photo for {member.full_name}.", member.id)
    db.commit()
    db.refresh(member)
    return member


@router.post("/members/{member_id}/photo", response_model=MemberAdminOut)
async def admin_upload_member_photo(
    member_id: int,
    file: UploadFile = File(...),
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    member = db.query(Member).filter(Member.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found.")
    storage = get_storage()
    url = await storage.save_image(file, "members")
    member.photo_url = url
    _log(db, admin, "MEMBER_PHOTO_UPDATED", "member", f"Updated profile photo for {member.full_name}.", member.id)
    db.commit()
    db.refresh(member)
    return member


@router.post("/members/{member_id}/archive", response_model=MemberAdminOut)
def admin_archive_member(
    member_id: int,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    member = db.query(Member).filter(Member.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found.")
    member.membership_status = "archived"
    member.archived_at = datetime.now(timezone.utc)
    _log(db, admin, "MEMBER_ARCHIVED", "member", f"Archived member {member.full_name} (ID #{member.id}).", member.id)
    db.commit()
    db.refresh(member)
    return member


@router.post("/members/{member_id}/restore", response_model=MemberAdminOut)
def admin_restore_member(
    member_id: int,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    member = db.query(Member).filter(Member.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found.")
    member.membership_status = "active"
    member.archived_at = None
    _log(db, admin, "MEMBER_RESTORED", "member", f"Restored member {member.full_name} (ID #{member.id}).", member.id)
    db.commit()
    db.refresh(member)
    return member


@router.delete("/members/{member_id}")
def admin_delete_member_permanent(
    member_id: int,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    member = db.query(Member).filter(Member.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found.")
    name = member.full_name
    db.delete(member)
    _log(db, admin, "MEMBER_DELETED_PERMANENT", "member", f"Permanently removed member {name} (ID #{member_id}).", member_id)
    db.commit()
    return {"message": f"Member '{name}' permanently deleted."}


# ---------- DUPLICATES ----------

@router.get("/duplicates")
def admin_list_duplicates(
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    active = db.query(Member).filter(Member.membership_status == "active").all()
    by_phone: dict[str, list[Member]] = {}
    by_email: dict[str, list[Member]] = {}
    for m in active:
        if m.phone:
            by_phone.setdefault(m.phone, []).append(m)
        if m.email:
            by_email.setdefault(m.email.lower(), []).append(m)

    dup_groups: list[dict[str, Any]] = []
    seen_ids: set[tuple[int, ...]] = set()
    for key, group in list(by_phone.items()) + list(by_email.items()):
        if len(group) > 1:
            ids_tuple = tuple(sorted(m.id for m in group))
            if ids_tuple in seen_ids:
                continue
            seen_ids.add(ids_tuple)
            dup_groups.append({
                "match_key": key,
                "members": [MemberAdminOut.model_validate(m) for m in group],
            })

    flagged = [
        MemberAdminOut.model_validate(m)
        for m in active
        if m.is_duplicate_flagged
    ]
    return {"groups": dup_groups, "flagged_members": flagged}


@router.post("/duplicates/{member_id}/clear-flag")
def admin_clear_duplicate_flag(
    member_id: int,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    member = db.query(Member).filter(Member.id == member_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found.")
    member.is_duplicate_flagged = False
    member.duplicate_note = None
    _log(db, admin, "DUPLICATE_FLAG_CLEARED", "member", f"Cleared duplicate flag for {member.full_name}.", member.id)
    db.commit()
    return {"message": "Duplicate flag cleared."}


# ---------- SITE SETTINGS & PRIVACY ----------

@router.get("/settings", response_model=SiteSettingsOut)
def admin_get_settings(
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    s = get_or_create_site_settings(db)
    return SiteSettingsOut(
        public_show_phone=s.public_show_phone,
        public_show_email=s.public_show_email,
        official_email=s.official_email,
        instagram_url=s.instagram_url,
        linkedin_url=s.linkedin_url,
    )


@router.put("/settings", response_model=SiteSettingsOut)
def admin_update_settings(
    payload: SiteSettingsUpdate,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    s = get_or_create_site_settings(db)
    data = payload.model_dump(exclude_unset=True)
    if "public_show_phone" in data and data["public_show_phone"] is not None:
        s.public_show_phone = bool(data["public_show_phone"])
    if "public_show_email" in data and data["public_show_email"] is not None:
        s.public_show_email = bool(data["public_show_email"])
    if "official_email" in data:
        s.official_email = clean_str(data["official_email"])
    if "instagram_url" in data:
        s.instagram_url = clean_str(data["instagram_url"])
    if "linkedin_url" in data:
        s.linkedin_url = clean_str(data["linkedin_url"])

    _log(db, admin, "SETTINGS_UPDATED", "settings", "Updated site privacy & contact visibility settings.", 1, data)
    db.commit()
    db.refresh(s)
    return SiteSettingsOut(
        public_show_phone=s.public_show_phone,
        public_show_email=s.public_show_email,
        official_email=s.official_email,
        instagram_url=s.instagram_url,
        linkedin_url=s.linkedin_url,
    )


# ---------- EVENTS MANAGEMENT ----------

@router.get("/events", response_model=list[EventOut])
def admin_list_events(
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    events = db.query(Event).order_by(Event.is_archived.asc(), Event.display_order.asc(), Event.id.asc()).all()
    return [serialize_event(ev) for ev in events]


@router.post("/events", response_model=EventOut, status_code=201)
def admin_create_event(
    payload: EventCreate,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    base_slug = _slugify(payload.slug or payload.title)
    slug = base_slug
    counter = 2
    while db.query(Event).filter(Event.slug == slug).first():
        slug = f"{base_slug}-{counter}"
        counter += 1

    ev = Event(
        slug=slug,
        title=payload.title.strip(),
        category=payload.category.strip(),
        description=payload.description.strip(),
        event_date=clean_str(payload.event_date),
        venue=clean_str(payload.venue),
        highlights_json=json.dumps([h.strip() for h in payload.highlights if h.strip()]),
        participating_teams_json=json.dumps([t.strip() for t in payload.participating_teams if t.strip()]),
        visual_direction=payload.visual_direction.strip() or "editorial",
        cover_image_url=clean_str(payload.cover_image_url),
        is_published=payload.is_published,
        is_archived=False,
        display_order=payload.display_order,
    )
    db.add(ev)
    db.flush()
    _log(db, admin, "EVENT_CREATED", "event", f"Created event '{ev.title}'.", ev.id)
    db.commit()
    db.refresh(ev)
    return serialize_event(ev)


@router.put("/events/{event_id}", response_model=EventOut)
def admin_update_event(
    event_id: int,
    payload: EventUpdate,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    ev = db.query(Event).filter(Event.id == event_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found.")
    data = payload.model_dump(exclude_unset=True)
    if "title" in data and data["title"]:
        ev.title = data["title"].strip()
    if "category" in data and data["category"]:
        ev.category = data["category"].strip()
    if "description" in data and data["description"]:
        ev.description = data["description"].strip()
    if "event_date" in data:
        ev.event_date = clean_str(data["event_date"])
    if "venue" in data:
        ev.venue = clean_str(data["venue"])
    if "highlights" in data and data["highlights"] is not None:
        ev.highlights_json = json.dumps([h.strip() for h in data["highlights"] if h.strip()])
    if "participating_teams" in data and data["participating_teams"] is not None:
        ev.participating_teams_json = json.dumps([t.strip() for t in data["participating_teams"] if t.strip()])
    if "visual_direction" in data and data["visual_direction"]:
        ev.visual_direction = data["visual_direction"].strip()
    if "cover_image_url" in data:
        ev.cover_image_url = clean_str(data["cover_image_url"])
    if "is_published" in data and data["is_published"] is not None:
        ev.is_published = bool(data["is_published"])
    if "is_archived" in data and data["is_archived"] is not None:
        ev.is_archived = bool(data["is_archived"])
    if "display_order" in data and data["display_order"] is not None:
        ev.display_order = int(data["display_order"])

    _log(db, admin, "EVENT_UPDATED", "event", f"Updated event '{ev.title}'.", ev.id)
    db.commit()
    db.refresh(ev)
    return serialize_event(ev)


@router.post("/events/{event_id}/photos", response_model=EventOut)
async def admin_upload_event_photos(
    event_id: int,
    files: list[UploadFile] = File(...),
    caption: str | None = Form(default=None),
    also_add_to_gallery: bool = Form(default=True),
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    ev = db.query(Event).filter(Event.id == event_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found.")
    storage = get_storage()
    next_order = len(ev.photos) + 1
    added = 0
    for f in files:
        url = await storage.save_image(f, "events")
        db.add(EventPhoto(event_id=ev.id, image_url=url, caption=clean_str(caption), display_order=next_order))
        if not ev.cover_image_url:
            ev.cover_image_url = url
        if also_add_to_gallery:
            db.add(
                GalleryItem(
                    title=ev.title,
                    caption=clean_str(caption) or f"{ev.title} — Event photograph",
                    album="Event Albums",
                    event_id=ev.id,
                    image_url=url,
                    is_featured=False,
                    is_published=True,
                )
            )
        next_order += 1
        added += 1

    _log(db, admin, "EVENT_PHOTOS_UPLOADED", "event", f"Uploaded {added} photo(s) to '{ev.title}'.", ev.id)
    db.commit()
    db.refresh(ev)
    return serialize_event(ev)


@router.delete("/events/{event_id}/photos/{photo_id}")
def admin_delete_event_photo(
    event_id: int,
    photo_id: int,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    photo = db.query(EventPhoto).filter(EventPhoto.id == photo_id, EventPhoto.event_id == event_id).first()
    if not photo:
        raise HTTPException(status_code=404, detail="Event photo not found.")
    db.delete(photo)
    _log(db, admin, "EVENT_PHOTO_DELETED", "event", f"Deleted photo #{photo_id} from event #{event_id}.", event_id)
    db.commit()
    return {"message": "Photo removed from event."}


# ---------- GALLERY MANAGEMENT ----------

@router.get("/gallery", response_model=list[GalleryItemOut])
def admin_list_gallery(
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    items = db.query(GalleryItem).order_by(GalleryItem.display_order.asc(), GalleryItem.id.desc()).all()
    return [
        GalleryItemOut(
            id=item.id,
            title=item.title,
            caption=item.caption,
            album=item.album,
            event_id=item.event_id,
            event_title=item.event.title if item.event else None,
            event_slug=item.event.slug if item.event else None,
            image_url=item.image_url,
            is_featured=item.is_featured,
            is_published=item.is_published,
            display_order=item.display_order,
            created_at=item.created_at,
        )
        for item in items
    ]


@router.post("/gallery", response_model=GalleryItemOut, status_code=201)
async def admin_upload_gallery_item(
    file: UploadFile = File(...),
    title: str = Form(...),
    album: str = Form(default="Event Albums"),
    caption: str | None = Form(default=None),
    event_id: int | None = Form(default=None),
    is_featured: bool = Form(default=False),
    is_published: bool = Form(default=True),
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    storage = get_storage()
    url = await storage.save_image(file, "gallery")
    item = GalleryItem(
        title=title.strip(),
        caption=clean_str(caption),
        album=album.strip() or "Event Albums",
        event_id=event_id if event_id else None,
        image_url=url,
        is_featured=is_featured,
        is_published=is_published,
    )
    db.add(item)
    db.flush()
    _log(db, admin, "GALLERY_ITEM_CREATED", "gallery", f"Added gallery photo '{item.title}'.", item.id)
    db.commit()
    db.refresh(item)
    return GalleryItemOut(
        id=item.id,
        title=item.title,
        caption=item.caption,
        album=item.album,
        event_id=item.event_id,
        event_title=item.event.title if item.event else None,
        event_slug=item.event.slug if item.event else None,
        image_url=item.image_url,
        is_featured=item.is_featured,
        is_published=item.is_published,
        display_order=item.display_order,
        created_at=item.created_at,
    )


@router.put("/gallery/{item_id}", response_model=GalleryItemOut)
def admin_update_gallery_item(
    item_id: int,
    payload: GalleryItemUpdate,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    item = db.query(GalleryItem).filter(GalleryItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Gallery item not found.")
    data = payload.model_dump(exclude_unset=True)
    for field in ("title", "caption", "album", "event_id", "is_featured", "is_published", "display_order"):
        if field in data:
            setattr(item, field, data[field])
    _log(db, admin, "GALLERY_ITEM_UPDATED", "gallery", f"Updated gallery item '{item.title}'.", item.id)
    db.commit()
    db.refresh(item)
    return GalleryItemOut(
        id=item.id,
        title=item.title,
        caption=item.caption,
        album=item.album,
        event_id=item.event_id,
        event_title=item.event.title if item.event else None,
        event_slug=item.event.slug if item.event else None,
        image_url=item.image_url,
        is_featured=item.is_featured,
        is_published=item.is_published,
        display_order=item.display_order,
        created_at=item.created_at,
    )


@router.delete("/gallery/{item_id}")
def admin_delete_gallery_item(
    item_id: int,
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    item = db.query(GalleryItem).filter(GalleryItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Gallery item not found.")
    title = item.title
    db.delete(item)
    _log(db, admin, "GALLERY_ITEM_DELETED", "gallery", f"Removed gallery photo '{title}'.", item_id)
    db.commit()
    return {"message": "Gallery item removed."}


# ---------- EXCEL INSPECT / IMPORT / EXPORT ----------

@router.post("/excel/inspect")
async def admin_inspect_excel(
    file: UploadFile = File(...),
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    if not (file.filename or "").lower().endswith((".xlsx", ".xlsm")):
        raise HTTPException(status_code=400, detail="Please upload a valid .xlsx Excel workbook.")
    content = await file.read()
    try:
        result = inspect_workbook_bytes(content, db=db)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Failed to parse Excel workbook: {exc}")

    # Exclude raw ParsedRecord dataclasses from JSON response
    result.pop("records", None)
    result["filename"] = file.filename
    return result


@router.post("/excel/import")
async def admin_import_excel(
    file: UploadFile = File(...),
    mode: str = Form(default="skip_duplicates"),
    confirm_replace: bool = Form(default=False),
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    if not (file.filename or "").lower().endswith((".xlsx", ".xlsm")):
        raise HTTPException(status_code=400, detail="Please upload a valid .xlsx Excel workbook.")
    if mode == "replace_all" and not confirm_replace:
        raise HTTPException(
            status_code=400,
            detail="Explicit confirmation is required before replacing existing member records.",
        )

    content = await file.read()
    try:
        summary = execute_excel_import(
            db=db,
            file_bytes=content,
            filename=file.filename or "upload.xlsx",
            mode=mode,
            imported_by=admin.email,
        )
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Excel import failed: {exc}")

    _log(
        db,
        admin,
        "EXCEL_IMPORT",
        "member",
        f"Imported {summary['imported_count']} records from {summary['filename']} (mode={mode}).",
        details=summary,
    )
    db.commit()
    return summary


@router.get("/excel/export")
def admin_export_excel(
    include_archived: bool = Query(default=False),
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    data = export_members_workbook(db, include_archived=include_archived)
    _log(db, admin, "EXCEL_EXPORT", "member", f"Exported member directory to Excel (include_archived={include_archived}).")
    db.commit()
    return StreamingResponse(
        BytesIO(data),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="Alankaar_Directory_Export.xlsx"'},
    )


# ---------- ACTIVITY LOGS & CONTACT INBOX ----------

@router.get("/logs", response_model=list[ActivityLogOut])
def admin_logs(
    limit: int = Query(default=100, ge=1, le=500),
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return db.query(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(limit).all()


@router.get("/messages", response_model=list[ContactOut])
def admin_messages(
    _admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    return db.query(ContactMessage).order_by(ContactMessage.created_at.desc()).all()


@router.put("/messages/{msg_id}", response_model=ContactOut)
def admin_update_message_status(
    msg_id: int,
    status: str = Query(..., pattern="^(unread|read|resolved)$"),
    admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    msg = db.query(ContactMessage).filter(ContactMessage.id == msg_id).first()
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found.")
    msg.status = status
    _log(db, admin, "MESSAGE_STATUS_UPDATED", "contact", f"Marked message #{msg_id} as {status}.", msg_id)
    db.commit()
    db.refresh(msg)
    return msg
