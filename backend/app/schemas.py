"""Pydantic request and response schemas."""

from datetime import datetime
from typing import Any
from pydantic import BaseModel, EmailStr, Field


VALID_TEAMS = [
    "Core Team",
    "Management Team",
    "Creative Team",
    "Technical Team",
    "Media Team",
]


class MemberBase(BaseModel):
    serial_no: str | None = Field(default=None, max_length=32)
    full_name: str = Field(..., min_length=1, max_length=160)
    team: str = Field(..., min_length=2, max_length=64)
    designation: str | None = Field(default=None, max_length=120)
    phone: str | None = Field(default=None, max_length=32)
    email: str | None = Field(default=None, max_length=180)
    academic_year: str | None = Field(default=None, max_length=64)
    course: str | None = Field(default=None, max_length=120)
    college: str | None = Field(default=None, max_length=64)
    photo_url: str | None = Field(default=None, max_length=500)
    membership_status: str = Field(default="active")
    is_core_committee: bool = False
    core_order: int = 100
    show_phone: bool = True
    show_email: bool = True


class MemberCreate(MemberBase):
    pass


class MemberUpdate(BaseModel):
    serial_no: str | None = Field(default=None, max_length=32)
    full_name: str | None = Field(default=None, min_length=1, max_length=160)
    team: str | None = Field(default=None, min_length=2, max_length=64)
    designation: str | None = Field(default=None, max_length=120)
    phone: str | None = Field(default=None, max_length=32)
    email: str | None = Field(default=None, max_length=180)
    academic_year: str | None = Field(default=None, max_length=64)
    course: str | None = Field(default=None, max_length=120)
    college: str | None = Field(default=None, max_length=64)
    photo_url: str | None = Field(default=None, max_length=500)
    membership_status: str | None = None
    is_core_committee: bool | None = None
    core_order: int | None = None
    show_phone: bool | None = None
    show_email: bool | None = None
    is_duplicate_flagged: bool | None = None


class BulkMemberUpdate(BaseModel):
    member_ids: list[int] = Field(..., min_length=1)
    course: str | None = Field(default=None, max_length=120)
    academic_year: str | None = Field(default=None, max_length=64)
    team: str | None = Field(default=None, max_length=64)
    college: str | None = Field(default=None, max_length=64)
    designation: str | None = Field(default=None, max_length=120)
    action: str | None = Field(default=None, pattern="^(archive|restore|delete)$")


class MemberPublicOut(BaseModel):
    id: int
    serial_no: str | None
    full_name: str
    team: str
    designation: str | None
    phone: str | None
    email: str | None
    phone_visible: bool
    email_visible: bool
    has_phone: bool
    has_email: bool
    academic_year: str | None
    academic_year_group: str | None
    course: str | None
    college: str | None
    photo_url: str | None
    membership_status: str
    is_core_committee: bool
    core_order: int


class MemberAdminOut(BaseModel):
    id: int
    serial_no: str | None
    full_name: str
    team: str
    designation: str | None
    phone: str | None
    email: str | None
    academic_year: str | None
    academic_year_group: str | None
    course: str | None
    college: str | None
    photo_url: str | None
    membership_status: str
    is_core_committee: bool
    core_order: int
    show_phone: bool
    show_email: bool
    is_duplicate_flagged: bool
    duplicate_note: str | None
    source_sheet: str | None
    source_row: int | None
    created_at: datetime
    updated_at: datetime
    archived_at: datetime | None

    model_config = {"from_attributes": True}


class EventPhotoOut(BaseModel):
    id: int
    event_id: int
    image_url: str
    caption: str | None
    display_order: int

    model_config = {"from_attributes": True}


class EventOut(BaseModel):
    id: int
    slug: str
    title: str
    category: str
    description: str
    event_date: str | None
    venue: str | None
    highlights: list[str]
    participating_teams: list[str]
    visual_direction: str
    cover_image_url: str | None
    is_published: bool
    is_archived: bool
    display_order: int
    photos: list[EventPhotoOut] = []


class EventCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=180)
    slug: str | None = Field(default=None, max_length=120)
    category: str = Field(..., min_length=2, max_length=120)
    description: str = Field(..., min_length=5)
    event_date: str | None = Field(default=None, max_length=80)
    venue: str | None = Field(default=None, max_length=180)
    highlights: list[str] = []
    participating_teams: list[str] = []
    visual_direction: str = "editorial"
    cover_image_url: str | None = None
    is_published: bool = True
    display_order: int = 10


class EventUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=180)
    category: str | None = Field(default=None, min_length=2, max_length=120)
    description: str | None = Field(default=None, min_length=5)
    event_date: str | None = Field(default=None, max_length=80)
    venue: str | None = Field(default=None, max_length=180)
    highlights: list[str] | None = None
    participating_teams: list[str] | None = None
    visual_direction: str | None = None
    cover_image_url: str | None = None
    is_published: bool | None = None
    is_archived: bool | None = None
    display_order: int | None = None


class GalleryItemOut(BaseModel):
    id: int
    title: str
    caption: str | None
    album: str
    event_id: int | None
    event_title: str | None = None
    event_slug: str | None = None
    image_url: str
    is_featured: bool
    is_published: bool
    display_order: int
    created_at: datetime


class GalleryItemUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=180)
    caption: str | None = Field(default=None, max_length=400)
    album: str | None = Field(default=None, max_length=80)
    event_id: int | None = None
    is_featured: bool | None = None
    is_published: bool | None = None
    display_order: int | None = None


class ContactCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    subject: str = Field(..., min_length=2, max_length=200)
    message: str = Field(..., min_length=5, max_length=4000)


class ContactOut(BaseModel):
    id: int
    name: str
    email: str
    subject: str
    message: str
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class SiteSettingsOut(BaseModel):
    public_show_phone: bool
    public_show_email: bool
    official_email: str | None
    instagram_url: str | None
    linkedin_url: str | None


class SiteSettingsUpdate(BaseModel):
    public_show_phone: bool | None = None
    public_show_email: bool | None = None
    official_email: str | None = None
    instagram_url: str | None = None
    linkedin_url: str | None = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    admin: dict[str, Any]


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=8, max_length=128)


class ActivityLogOut(BaseModel):
    id: int
    admin_email: str
    action: str
    entity_type: str
    entity_id: str | None
    summary: str
    details_json: str | None
    created_at: datetime

    model_config = {"from_attributes": True}
