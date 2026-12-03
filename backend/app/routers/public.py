"""Public API endpoints for the ALANKAAR website."""

import json
import re
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, text
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ContactMessage, Event, GalleryItem, Member, SiteSetting
from app.schemas import ContactCreate, EventOut, EventPhotoOut, GalleryItemOut, MemberPublicOut, SiteSettingsOut

router = APIRouter(prefix="/api", tags=["public"])

PRIMARY_TEAMS_META = [
    {
        "key": "Creative Team",
        "code": "01",
        "title": "Creative Team",
        "subtitle": "Artistic Direction & Visual Craft",
        "description": (
            "Responsible for artistic concepts, visual creativity, design direction, and creative execution "
            "across campus exhibitions, installations, competitions, and forum showcases."
        ),
        "accent": "teal",
    },
    {
        "key": "Management Team",
        "code": "02",
        "title": "Management Team",
        "subtitle": "Coordination, Operations & Event Execution",
        "description": (
            "Responsible for coordination, administration, planning, event management, and organizational "
            "operations that keep ALANKAAR's initiatives disciplined and seamless."
        ),
        "accent": "deep-teal",
    },
    {
        "key": "Technical Team",
        "code": "03",
        "title": "Technical Team",
        "subtitle": "Digital Systems & Technical Support",
        "description": (
            "Responsible for technical implementation, website-related activities, digital solutions, "
            "and technical support for ALANKAAR's events and initiatives."
        ),
        "accent": "aqua",
    },
    {
        "key": "Media Team",
        "code": "04",
        "title": "Media Team",
        "subtitle": "Photography, Videography & Visual Storytelling",
        "description": (
            "Responsible for photography, videography, event documentation, visual storytelling, "
            "and media coverage preserving ALANKAAR's campus legacy."
        ),
        "accent": "charcoal-teal",
    },
]


def get_or_create_site_settings(db: Session) -> SiteSetting:
    s = db.query(SiteSetting).filter(SiteSetting.id == 1).first()
    if not s:
        s = SiteSetting(id=1, public_show_phone=False, public_show_email=False)
        db.add(s)
        db.commit()
        db.refresh(s)
    return s


def serialize_public_member(m: Member, site: SiteSetting) -> MemberPublicOut:
    phone_visible = bool(site.public_show_phone and m.show_phone and m.phone)
    email_visible = bool(site.public_show_email and m.show_email and m.email)
    return MemberPublicOut(
        id=m.id,
        serial_no=m.serial_no,
        full_name=m.full_name,
        team=m.team,
        designation=m.designation,
        phone=m.phone if phone_visible else None,
        email=m.email if email_visible else None,
        phone_visible=phone_visible,
        email_visible=email_visible,
        has_phone=bool(m.phone),
        has_email=bool(m.email),
        academic_year=m.academic_year,
        academic_year_group=m.academic_year_group,
        course=m.course,
        college=m.college,
        photo_url=m.photo_url,
        membership_status=m.membership_status,
        is_core_committee=m.is_core_committee,
        core_order=m.core_order,
    )


def serialize_event(ev: Event) -> EventOut:
    try:
        highlights = json.loads(ev.highlights_json or "[]")
    except Exception:
        highlights = []
    try:
        teams = json.loads(ev.participating_teams_json or "[]")
    except Exception:
        teams = []
    return EventOut(
        id=ev.id,
        slug=ev.slug,
        title=ev.title,
        category=ev.category,
        description=ev.description,
        event_date=ev.event_date,
        venue=ev.venue,
        highlights=highlights,
        participating_teams=teams,
        visual_direction=ev.visual_direction,
        cover_image_url=ev.cover_image_url,
        is_published=ev.is_published,
        is_archived=ev.is_archived,
        display_order=ev.display_order,
        photos=[EventPhotoOut.model_validate(p) for p in ev.photos],
    )


def _classify_hierarchy_tier(designation: str | None) -> tuple[str, int]:
    if not designation:
        return ("members", 99)
    d = designation.strip().lower()
    if re.search(r"\b(chairperson|president)\b", d) and "vice" not in d:
        return ("chairperson", 1)
    if re.search(r"\bvice[\s\-]?president\b", d) or "vice chair" in d:
        return ("vice_president", 2)
    if re.search(r"\b(general\s+secretary|secretary)\b", d) and "joint" not in d:
        return ("secretary", 3)
    return ("other_designated", 4)


@router.get("/health")
def health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "ok", "service": "alankaar-api", "database": "connected"}


@router.get("/settings/public", response_model=SiteSettingsOut)
def public_settings(db: Session = Depends(get_db)):
    s = get_or_create_site_settings(db)
    return SiteSettingsOut(
        public_show_phone=s.public_show_phone,
        public_show_email=s.public_show_email,
        official_email=s.official_email,
        instagram_url=s.instagram_url,
        linkedin_url=s.linkedin_url,
    )


@router.get("/stats")
def forum_stats(db: Session = Depends(get_db)):
    active_members = db.query(Member).filter(Member.membership_status == "active")
    total_members = active_members.count()
    core_members = active_members.filter(
        (Member.is_core_committee.is_(True)) | (Member.team == "Core Team")
    ).count()

    team_rows = (
        db.query(Member.team, func.count(Member.id))
        .filter(Member.membership_status == "active")
        .group_by(Member.team)
        .all()
    )
    team_counts = {team: count for team, count in team_rows}
    operational_teams = ["Creative Team", "Management Team", "Technical Team", "Media Team"]
    active_teams = sum(1 for t in operational_teams if team_counts.get(t, 0) > 0)

    events_documented = (
        db.query(Event)
        .filter(Event.is_published.is_(True), Event.is_archived.is_(False))
        .count()
    )
    gallery_photos = db.query(GalleryItem).filter(GalleryItem.is_published.is_(True)).count()

    college_rows = (
        db.query(Member.college, func.count(Member.id))
        .filter(Member.membership_status == "active", Member.college.isnot(None))
        .group_by(Member.college)
        .all()
    )

    return {
        "total_members": total_members,
        "core_committee_members": core_members,
        "active_teams": active_teams,
        "events_documented": events_documented,
        "gallery_photos": gallery_photos,
        "team_counts": team_counts,
        "college_counts": {col: cnt for col, cnt in college_rows},
    }


@router.get("/members")
def list_public_members(
    search: str | None = Query(default=None),
    team: str | None = Query(default=None),
    academic_year_group: str | None = Query(default=None),
    academic_year: str | None = Query(default=None),
    course: str | None = Query(default=None),
    college: str | None = Query(default=None),
    designation: str | None = Query(default=None),
    sort: str = Query(default="name_asc"),
    db: Session = Depends(get_db),
):
    site = get_or_create_site_settings(db)
    base_q = db.query(Member).filter(Member.membership_status == "active")
    all_active = base_q.all()

    # Build available filter facets from live active members
    facets = {
        "teams": sorted({m.team for m in all_active if m.team}),
        "year_groups": sorted({m.academic_year_group for m in all_active if m.academic_year_group}),
        "courses": sorted({m.course for m in all_active if m.course}),
        "colleges": sorted({m.college for m in all_active if m.college}),
        "designations": sorted({m.designation for m in all_active if m.designation}),
    }

    q = base_q
    if search:
        like = f"%{search.strip()}%"
        q = q.filter(
            Member.full_name.ilike(like)
            | Member.course.ilike(like)
            | Member.team.ilike(like)
            | Member.designation.ilike(like)
        )
    if team:
        q = q.filter(Member.team == team)
    if academic_year_group:
        q = q.filter(Member.academic_year_group == academic_year_group)
    if academic_year:
        q = q.filter(Member.academic_year == academic_year)
    if course:
        q = q.filter(Member.course.ilike(f"%{course.strip()}%"))
    if college:
        q = q.filter(Member.college == college)
    if designation:
        q = q.filter(Member.designation == designation)

    if sort == "name_desc":
        q = q.order_by(func.lower(Member.full_name).desc())
    elif sort == "team":
        q = q.order_by(Member.team.asc(), func.lower(Member.full_name).asc())
    else:
        q = q.order_by(func.lower(Member.full_name).asc())

    members = [serialize_public_member(m, site) for m in q.all()]
    return {
        "total": len(members),
        "members": members,
        "facets": facets,
        "privacy": {
            "public_show_phone": site.public_show_phone,
            "public_show_email": site.public_show_email,
        },
    }


@router.get("/members/{member_id}", response_model=MemberPublicOut)
def get_public_member(member_id: int, db: Session = Depends(get_db)):
    site = get_or_create_site_settings(db)
    m = (
        db.query(Member)
        .filter(Member.id == member_id, Member.membership_status == "active")
        .first()
    )
    if not m:
        raise HTTPException(status_code=404, detail="Member not found.")
    return serialize_public_member(m, site)


@router.get("/core-committee")
def get_core_committee(db: Session = Depends(get_db)):
    site = get_or_create_site_settings(db)
    rows = (
        db.query(Member)
        .filter(
            Member.membership_status == "active",
            (Member.is_core_committee.is_(True)) | (Member.team == "Core Team"),
        )
        .order_by(Member.core_order.asc(), Member.id.asc())
        .all()
    )

    tiers: dict[str, list[MemberPublicOut]] = {
        "chairperson": [],
        "vice_president": [],
        "secretary": [],
        "other_designated": [],
        "members": [],
    }
    for m in rows:
        tier_key, _ = _classify_hierarchy_tier(m.designation)
        tiers[tier_key].append(serialize_public_member(m, site))

    return {
        "total": len(rows),
        "tiers": tiers,
        "all_members": [serialize_public_member(m, site) for m in rows],
    }


@router.get("/teams")
def get_teams(db: Session = Depends(get_db)):
    site = get_or_create_site_settings(db)
    result = []
    for meta in PRIMARY_TEAMS_META:
        members = (
            db.query(Member)
            .filter(Member.membership_status == "active", Member.team == meta["key"])
            .order_by(func.lower(Member.full_name).asc())
            .all()
        )
        leads = [
            serialize_public_member(m, site)
            for m in members
            if m.designation and any(k in m.designation.lower() for k in ("lead", "head", "coordinator", "captain"))
        ]
        result.append({
            **meta,
            "member_count": len(members),
            "leads": leads,
            "members": [serialize_public_member(m, site) for m in members],
        })
    return {"teams": result}


@router.get("/events")
def list_public_events(db: Session = Depends(get_db)):
    events = (
        db.query(Event)
        .filter(Event.is_published.is_(True), Event.is_archived.is_(False))
        .order_by(Event.display_order.asc(), Event.id.asc())
        .all()
    )
    return {"events": [serialize_event(ev) for ev in events]}


@router.get("/events/{slug}", response_model=EventOut)
def get_public_event(slug: str, db: Session = Depends(get_db)):
    ev = (
        db.query(Event)
        .filter(Event.slug == slug, Event.is_published.is_(True), Event.is_archived.is_(False))
        .first()
    )
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found.")
    return serialize_event(ev)


@router.get("/gallery")
def list_public_gallery(
    album: str | None = Query(default=None),
    event_slug: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    q = db.query(GalleryItem).filter(GalleryItem.is_published.is_(True))
    if album and album != "All":
        q = q.filter(GalleryItem.album == album)
    if event_slug and event_slug != "All":
        ev = db.query(Event).filter(Event.slug == event_slug).first()
        if ev:
            q = q.filter(GalleryItem.event_id == ev.id)
        else:
            return {"items": [], "albums": [], "events": []}

    items = q.order_by(GalleryItem.display_order.asc(), GalleryItem.id.desc()).all()
    all_pub = db.query(GalleryItem).filter(GalleryItem.is_published.is_(True)).all()
    albums = sorted({i.album for i in all_pub if i.album})
    events = (
        db.query(Event)
        .filter(Event.is_published.is_(True), Event.is_archived.is_(False))
        .order_by(Event.display_order.asc())
        .all()
    )

    out_items = [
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
    return {
        "items": out_items,
        "albums": albums,
        "events": [{"id": e.id, "slug": e.slug, "title": e.title} for e in events],
    }


@router.post("/contact", status_code=201)
def submit_contact_form(payload: ContactCreate, db: Session = Depends(get_db)):
    msg = ContactMessage(
        name=payload.name.strip(),
        email=payload.email.strip().lower(),
        subject=payload.subject.strip(),
        message=payload.message.strip(),
        status="unread",
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return {"id": msg.id, "message": "Thank you for contacting ALANKAAR. Your message has been recorded."}
