"""Idempotent initial database seeding from Alankaar.xlsx and supplied image assets."""

import json
from sqlalchemy.orm import Session

from app.auth import hash_password
from app.config import PROJECT_ROOT, get_settings
from app.excel_service import execute_excel_import
from app.models import ActivityLog, AdminUser, Event, EventPhoto, GalleryItem, Member, SiteSetting
from app.storage import get_storage


def seed_database(db: Session) -> None:
    """Seed initial admin, site settings, Alankaar.xlsx members, 4 events, and verified gallery assets."""
    settings = get_settings()
    storage = get_storage()

    # 1. Seed SiteSetting singleton
    site_setting = db.query(SiteSetting).filter(SiteSetting.id == 1).first()
    if not site_setting:
        site_setting = SiteSetting(
            id=1,
            public_show_phone=False,
            public_show_email=False,
            official_email=settings.ALANKAAR_OFFICIAL_EMAIL,
            instagram_url=None,
            linkedin_url=None,
        )
        db.add(site_setting)
        db.commit()
    elif not site_setting.official_email and settings.ALANKAAR_OFFICIAL_EMAIL:
        site_setting.official_email = settings.ALANKAAR_OFFICIAL_EMAIL
        db.commit()

    # 2. Seed initial AdminUser if none exists
    if db.query(AdminUser).count() == 0:
        admin = AdminUser(
            email=settings.ALANKAAR_ADMIN_EMAIL.lower().strip(),
            full_name=settings.ALANKAAR_ADMIN_NAME,
            role="super_admin",
            password_hash=hash_password(settings.ALANKAAR_ADMIN_PASSWORD),
            is_active=True,
        )
        db.add(admin)
        db.commit()

    # 3. Copy supplied brand and media images into managed storage
    asset_files = {
        "logo": ("logo.jpeg", "brand", "logo.jpeg"),
        "family": ("alankaar_family.jpg", "gallery", "alankaar_family.jpg"),
        "aagaj": ("aagaj-e-utk.jpg", "events", "aagaj-e-utk.jpg"),
        "pixel": ("pixelpersona.jpg", "events", "pixelpersona.jpg"),
        "rangoli": ("rangoli.jpg", "events", "rangoli.jpg"),
        "rangoli_judge_1": ("galle.jpg", "events", "galle.jpg"),
        "rangoli_judge_2": ("images (1).jpg", "events", "images-1.jpg"),
        "session": ("gallery.jpg", "gallery", "gallery.jpg"),
    }
    urls: dict[str, str] = {}
    for key, (src_name, cat, target_name) in asset_files.items():
        src_path = PROJECT_ROOT / src_name
        urls[key] = storage.copy_project_asset(src_path, cat, target_name)

    # 4. Import Alankaar.xlsx if Member table is empty
    excel_path = PROJECT_ROOT / "Alankaar.xlsx"
    if db.query(Member).count() == 0 and excel_path.exists():
        summary = execute_excel_import(
            db=db,
            file_bytes=excel_path.read_bytes(),
            filename="Alankaar.xlsx",
            mode="preserve_all",
            imported_by="system_seed",
        )
        db.add(
            ActivityLog(
                admin_email="system_seed",
                action="EXCEL_INITIAL_IMPORT",
                entity_type="member",
                summary=f"Initial import of {summary['imported_count']} records from Alankaar.xlsx ({summary['duplicate_count']} duplicate flags detected).",
                details_json=json.dumps(summary),
            )
        )
        db.commit()

    # 5. Seed the 4 historical events if Event table is empty
    if db.query(Event).count() == 0:
        events_seed = [
            {
                "slug": "frame-by-frame",
                "title": "Frame by Frame",
                "category": "Media / Photography",
                "description": (
                    "A media-focused event designed to capture campus life, moments, experiences, "
                    "and the atmosphere of the institution through photography and visual storytelling."
                ),
                "event_date": None,
                "venue": None,
                "highlights": [
                    "Campus life and architectural storytelling through student lenses",
                    "Curated visual narratives capturing everyday institutional atmosphere",
                    "Collaborative documentation led by ALANKAAR's visual storytellers",
                ],
                "participating_teams": ["Media Team", "Creative Team"],
                "visual_direction": "photography",
                "cover_image_url": None,
                "display_order": 1,
                "photos": [],
            },
            {
                "slug": "pixel-persona",
                "title": "Pixel Persona",
                "category": "Frontend Development",
                "description": (
                    "An event focused on frontend development and digital creativity, bringing together "
                    "students to explore modern web interfaces, visual layout craft, and interactive design."
                ),
                "event_date": None,
                "venue": None,
                "highlights": [
                    "Hands-on frontend development and user interface design focus",
                    "Bridging visual aesthetics with structured web implementation",
                    "Cross-team collaboration between technical builders and designers",
                ],
                "participating_teams": ["Technical Team", "Creative Team", "Management Team"],
                "visual_direction": "digital",
                "cover_image_url": urls["pixel"],
                "display_order": 2,
                "photos": [
                    {
                        "image_url": urls["pixel"],
                        "caption": "Pixel Persona participants and ALANKAAR organizing team in the campus session room.",
                        "display_order": 1,
                    }
                ],
            },
            {
                "slug": "aagaj-e-utkarsh",
                "title": "Aagaj-e-Utkarsh",
                "category": "Institutional Event / Media Coverage",
                "description": (
                    "An institutional event associated with the inauguration of Utkarsh, documenting "
                    "the opening celebration and its campus moments through event photography and visual storytelling."
                ),
                "event_date": None,
                "venue": "BBD Educational Group Campus",
                "highlights": [
                    "Official media coverage of the Utkarsh inauguration ceremony",
                    "On-ground campus photography capturing student energy and ceremonial moments",
                    "Archival visual storytelling preserving institutional milestones",
                ],
                "participating_teams": ["Media Team", "Management Team", "Core Team"],
                "visual_direction": "institutional",
                "cover_image_url": urls["aagaj"],
                "display_order": 3,
                "photos": [
                    {
                        "image_url": urls["aagaj"],
                        "caption": "Outdoor campus celebration during the Aagaj-e-Utkarsh inauguration at BBD Educational Group.",
                        "display_order": 1,
                    }
                ],
            },
            {
                "slug": "rangoli-competition",
                "title": "Rangoli Competition",
                "category": "Fine Arts / Cultural Activity",
                "description": (
                    "A creative competition celebrating artistic expression through rangoli, showcasing "
                    "intricate floor art, cultural themes, and student craftsmanship across the campus corridors."
                ),
                "event_date": None,
                "venue": "BBD Educational Group Campus Corridor",
                "highlights": [
                    "Live rangoli creation by participating students featuring cultural and patriotic themes",
                    "On-site evaluation and review by faculty and organizing panel",
                    "Fine arts showcase celebrating color harmony and traditional craft",
                ],
                "participating_teams": ["Creative Team", "Management Team", "Media Team"],
                "visual_direction": "fine-arts",
                "cover_image_url": urls["rangoli"],
                "display_order": 4,
                "photos": [
                    {
                        "image_url": urls["rangoli"],
                        "caption": "Student artist crafting a vibrant peacock and patriotic-themed rangoli artwork.",
                        "display_order": 1,
                    },
                    {
                        "image_url": urls["rangoli_judge_1"],
                        "caption": "Evaluation panel reviewing the 'Har Ghar Tiranga' rangoli artwork.",
                        "display_order": 2,
                    },
                    {
                        "image_url": urls["rangoli_judge_2"],
                        "caption": "Faculty and organizing team inspecting student rangoli entries during the competition.",
                        "display_order": 3,
                    },
                ],
            },
        ]

        created_events: dict[str, Event] = {}
        for ev_data in events_seed:
            ev = Event(
                slug=ev_data["slug"],
                title=ev_data["title"],
                category=ev_data["category"],
                description=ev_data["description"],
                event_date=ev_data["event_date"],
                venue=ev_data["venue"],
                highlights_json=json.dumps(ev_data["highlights"]),
                participating_teams_json=json.dumps(ev_data["participating_teams"]),
                visual_direction=ev_data["visual_direction"],
                cover_image_url=ev_data["cover_image_url"],
                is_published=True,
                is_archived=False,
                display_order=ev_data["display_order"],
            )
            db.add(ev)
            db.flush()
            created_events[ev.slug] = ev
            for p in ev_data["photos"]:
                db.add(
                    EventPhoto(
                        event_id=ev.id,
                        image_url=p["image_url"],
                        caption=p["caption"],
                        display_order=p["display_order"],
                    )
                )
        db.commit()

    # 6. Seed Media Gallery items if empty (strictly verified against actual image contents!)
    if db.query(GalleryItem).count() == 0:
        ev_map = {e.slug: e.id for e in db.query(Event).all()}
        gallery_seed = [
            {
                "title": "ALANKAAR Family — Campus Group Photograph",
                "caption": "Members of ALANKAAR Fine Arts Forum gathered outside the red-brick BBD campus building.",
                "album": "Group Photographs",
                "event_id": None,
                "image_url": urls["family"],
                "is_featured": True,
                "display_order": 1,
            },
            {
                "title": "Aagaj-e-Utkarsh Inauguration",
                "caption": "Outdoor inauguration celebration on campus for Aagaj-e-Utkarsh.",
                "album": "Event Albums",
                "event_id": ev_map.get("aagaj-e-utkarsh"),
                "image_url": urls["aagaj"],
                "is_featured": True,
                "display_order": 2,
            },
            {
                "title": "Pixel Persona — Team & Participants",
                "caption": "ALANKAAR members and participants gathered in the seminar room during Pixel Persona.",
                "album": "Event Albums",
                "event_id": ev_map.get("pixel-persona"),
                "image_url": urls["pixel"],
                "is_featured": True,
                "display_order": 3,
            },
            {
                "title": "Rangoli Competition — Live Artwork Creation",
                "caption": "Participant completing a vibrant peacock and patriotic rangoli piece during the competition.",
                "album": "Artistic Work",
                "event_id": ev_map.get("rangoli-competition"),
                "image_url": urls["rangoli"],
                "is_featured": True,
                "display_order": 4,
            },
            {
                "title": "Har Ghar Tiranga Rangoli Evaluation",
                "caption": "Judges and faculty examining the 'Har Ghar Tiranga' rangoli artwork in the campus corridor.",
                "album": "Artistic Work",
                "event_id": ev_map.get("rangoli-competition"),
                "image_url": urls["rangoli_judge_1"],
                "is_featured": True,
                "display_order": 5,
            },
            {
                "title": "Rangoli Competition — Judging & Discussion",
                "caption": "Evaluation committee discussing a circular tricolor rangoli artwork with its creator.",
                "album": "Event Albums",
                "event_id": ev_map.get("rangoli-competition"),
                "image_url": urls["rangoli_judge_2"],
                "is_featured": False,
                "display_order": 6,
            },
            {
                "title": "ALANKAAR Campus Orientation & Briefing",
                "caption": "ALANKAAR members in uniform teal polos during an indoor forum session with students.",
                "album": "Behind the Scenes",
                "event_id": None,
                "image_url": urls["session"],
                "is_featured": True,
                "display_order": 7,
            },
        ]
        for item in gallery_seed:
            db.add(GalleryItem(**item, is_published=True))
        db.commit()
