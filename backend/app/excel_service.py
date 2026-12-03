"""Excel workbook inspection, validation, duplicate detection, import, and export."""

from dataclasses import dataclass, field
from io import BytesIO
import json
import re
from typing import Any
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from sqlalchemy.orm import Session

from app.models import ImportBatch, Member

EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$")
PHONE_RE = re.compile(r"^\d{10}$")

SECTION_TEAM_MAP = {
    "CORE TEAM": "Core Team",
    "CORE COMMITTEE": "Core Team",
    "MANAGEMENT TEAM": "Management Team",
    "CREATIVE TEAM": "Creative Team",
    "TECHNICAL TEAM": "Technical Team",
    "MEDIA TEAM": "Media Team",
}

TEAM_DISPLAY_ORDER = [
    "Core Team",
    "Management Team",
    "Creative Team",
    "Technical Team",
    "Media Team",
]


def normalize_team_name(raw: str | None) -> str | None:
    if not raw:
        return None
    cleaned = " ".join(str(raw).strip().split()).upper()
    if cleaned in SECTION_TEAM_MAP:
        return SECTION_TEAM_MAP[cleaned]
    for key, val in SECTION_TEAM_MAP.items():
        if key == cleaned or val.upper() == cleaned:
            return val
    return " ".join(str(raw).strip().split()).title()


def normalize_year_group(raw_year: str | None) -> str | None:
    if not raw_year:
        return None
    val = str(raw_year).strip().lower()
    if not val:
        return None
    if val.startswith("1") or "1st" in val:
        return "1st Year"
    if val.startswith("2") and "202" not in val:
        return "2nd Year"
    if "2nd" in val:
        return "2nd Year"
    if val.startswith("3") or "3rd" in val:
        return "3rd Year"
    if val.startswith("4") or "4th" in val:
        return "4th Year"
    return "Batch / Other"


def clean_str(val: Any) -> str | None:
    if val is None:
        return None
    if isinstance(val, float) and val.is_integer():
        s = str(int(val))
    else:
        s = str(val)
    s = " ".join(s.strip().split())
    return s if s else None


def clean_phone(val: Any) -> str | None:
    s = clean_str(val)
    if not s:
        return None
    digits = re.sub(r"\D", "", s)
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    return digits if digits else s


def clean_email(val: Any) -> str | None:
    s = clean_str(val)
    return s.lower() if s else None


@dataclass
class ParsedRecord:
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
    source_sheet: str
    source_row: int
    missing_fields: list[str] = field(default_factory=list)
    validation_warnings: list[str] = field(default_factory=list)
    duplicate_reason: str | None = None
    duplicate_against: str | None = None


def inspect_workbook_bytes(file_bytes: bytes, db: Session | None = None) -> dict[str, Any]:
    """Parse an Excel workbook without mutating the database and return full inspection & validation."""
    wb = load_workbook(filename=BytesIO(file_bytes), data_only=True)
    sheet_summaries: list[dict[str, Any]] = []
    records: list[ParsedRecord] = []

    for sheet_name in wb.sheetnames:
        ws = wb[sheet_name]
        rows = list(ws.iter_rows(values_only=True))
        non_empty_rows = sum(1 for r in rows if any(clean_str(c) is not None for c in r))

        # Skip summary/dashboard sheets when parsing member records
        if "summary" in sheet_name.lower() or "dashboard" in sheet_name.lower():
            sheet_summaries.append({
                "sheet_name": sheet_name,
                "max_row": ws.max_row,
                "max_column": ws.max_column,
                "non_empty_rows": non_empty_rows,
                "detected_type": "summary_sheet",
                "detected_columns": [],
                "parsed_records": 0,
            })
            continue

        current_team: str | None = None
        col_map: dict[str, int] = {}
        sheet_parsed = 0
        detected_columns: list[str] = []

        for r_idx, row in enumerate(rows, start=1):
            cells = [clean_str(c) for c in row]
            if not any(cells):
                continue

            first = cells[0]
            # Check section header row (e.g., "CORE TEAM", "MANAGEMENT TEAM")
            if first and first.upper() in SECTION_TEAM_MAP and sum(1 for c in cells[1:] if c) == 0:
                current_team = SECTION_TEAM_MAP[first.upper()]
                continue

            # Check header row
            upper_cells = [c.upper() if c else "" for c in cells]
            if "NAME" in upper_cells and ("S. NO." in upper_cells or "PHONE NUMBER" in upper_cells or "TEAM" in upper_cells or "GMAIL" in upper_cells or "EMAIL" in upper_cells):
                col_map = {}
                for idx, h in enumerate(upper_cells):
                    if h in {"S. NO.", "S.NO.", "S NO", "SR. NO."}:
                        col_map["serial_no"] = idx
                    elif h in {"NAME", "FULL NAME"}:
                        col_map["full_name"] = idx
                    elif h in {"PHONE NUMBER", "PHONE", "CONTACT", "CONTACT NUMBER", "MOBILE"}:
                        col_map["phone"] = idx
                    elif h in {"COURSE"}:
                        col_map["course"] = idx
                    elif h in {"YEAR", "ACADEMIC YEAR"}:
                        col_map["academic_year"] = idx
                    elif h in {"COLLEGE", "INSTITUTE"}:
                        col_map["college"] = idx
                    elif h in {"GMAIL", "EMAIL", "EMAIL ADDRESS"}:
                        col_map["email"] = idx
                    elif h in {"TEAM"}:
                        col_map["team"] = idx
                    elif h in {"DESIGNATION", "POSITION", "ROLE"}:
                        col_map["designation"] = idx
                detected_columns = [c for c in cells if c]
                continue

            if not col_map or "full_name" not in col_map:
                continue

            name_val = cells[col_map["full_name"]] if col_map["full_name"] < len(cells) else None
            if not name_val:
                continue

            team_val = None
            if "team" in col_map and col_map["team"] < len(cells):
                team_val = normalize_team_name(cells[col_map["team"]])
            if not team_val:
                team_val = current_team or "Unassigned"

            serial_val = cells[col_map["serial_no"]] if "serial_no" in col_map and col_map["serial_no"] < len(cells) else None
            phone_val = clean_phone(cells[col_map["phone"]]) if "phone" in col_map and col_map["phone"] < len(cells) else None
            email_val = clean_email(cells[col_map["email"]]) if "email" in col_map and col_map["email"] < len(cells) else None
            course_val = cells[col_map["course"]] if "course" in col_map and col_map["course"] < len(cells) else None
            year_val = cells[col_map["academic_year"]] if "academic_year" in col_map and col_map["academic_year"] < len(cells) else None
            college_val = cells[col_map["college"]] if "college" in col_map and col_map["college"] < len(cells) else None
            desig_val = cells[col_map["designation"]] if "designation" in col_map and col_map["designation"] < len(cells) else None

            missing: list[str] = []
            if not phone_val:
                missing.append("phone")
            if not email_val:
                missing.append("email")
            if not course_val:
                missing.append("course")
            if not year_val:
                missing.append("academic_year")
            if not college_val:
                missing.append("college")

            warnings: list[str] = []
            if email_val and not EMAIL_RE.match(email_val):
                warnings.append(f"Invalid email format: {email_val}")
            if phone_val and not PHONE_RE.match(phone_val):
                warnings.append(f"Non-standard phone number: {phone_val}")

            records.append(
                ParsedRecord(
                    serial_no=serial_val,
                    full_name=name_val,
                    team=team_val,
                    designation=desig_val,
                    phone=phone_val,
                    email=email_val,
                    academic_year=year_val,
                    academic_year_group=normalize_year_group(year_val),
                    course=course_val,
                    college=college_val,
                    source_sheet=sheet_name,
                    source_row=r_idx,
                    missing_fields=missing,
                    validation_warnings=warnings,
                )
            )
            sheet_parsed += 1

        sheet_summaries.append({
            "sheet_name": sheet_name,
            "max_row": ws.max_row,
            "max_column": ws.max_column,
            "non_empty_rows": non_empty_rows,
            "detected_type": "member_directory" if sheet_parsed > 0 else "other",
            "detected_columns": detected_columns,
            "parsed_records": sheet_parsed,
        })

    # Detect duplicates within workbook and against DB
    seen_phones: dict[str, ParsedRecord] = {}
    seen_emails: dict[str, ParsedRecord] = {}

    db_phones: set[str] = set()
    db_emails: set[str] = set()
    if db is not None:
        for m in db.query(Member).all():
            if m.phone:
                db_phones.add(m.phone.strip())
            if m.email:
                db_emails.add(m.email.strip().lower())

    duplicates: list[dict[str, Any]] = []
    for rec in records:
        reasons: list[str] = []
        against: list[str] = []
        if rec.phone:
            if rec.phone in seen_phones:
                prev = seen_phones[rec.phone]
                reasons.append("duplicate_phone_in_file")
                against.append(f"{prev.full_name} (row {prev.source_row})")
            elif rec.phone in db_phones:
                reasons.append("existing_phone_in_database")
                against.append("Existing database member")
            else:
                seen_phones[rec.phone] = rec

        if rec.email:
            if rec.email in seen_emails:
                prev = seen_emails[rec.email]
                reasons.append("duplicate_email_in_file")
                against.append(f"{prev.full_name} (row {prev.source_row})")
            elif rec.email in db_emails:
                reasons.append("existing_email_in_database")
                against.append("Existing database member")
            else:
                seen_emails[rec.email] = rec

        if reasons:
            rec.duplicate_reason = ", ".join(reasons)
            rec.duplicate_against = "; ".join(dict.fromkeys(against))
            duplicates.append({
                "full_name": rec.full_name,
                "team": rec.team,
                "phone": rec.phone,
                "email": rec.email,
                "source_row": rec.source_row,
                "reason": rec.duplicate_reason,
                "matches": rec.duplicate_against,
            })

    team_counts: dict[str, int] = {}
    missing_summary: dict[str, int] = {"phone": 0, "email": 0, "course": 0, "academic_year": 0, "college": 0}
    warning_rows: list[dict[str, Any]] = []
    missing_rows: list[dict[str, Any]] = []

    for rec in records:
        team_counts[rec.team] = team_counts.get(rec.team, 0) + 1
        for mf in rec.missing_fields:
            missing_summary[mf] = missing_summary.get(mf, 0) + 1
        if rec.missing_fields:
            missing_rows.append({
                "full_name": rec.full_name,
                "team": rec.team,
                "source_row": rec.source_row,
                "missing_fields": rec.missing_fields,
            })
        if rec.validation_warnings:
            warning_rows.append({
                "full_name": rec.full_name,
                "team": rec.team,
                "source_row": rec.source_row,
                "warnings": rec.validation_warnings,
            })

    return {
        "sheets": sheet_summaries,
        "total_records": len(records),
        "team_counts": team_counts,
        "missing_field_counts": missing_summary,
        "rows_with_missing_fields": len(missing_rows),
        "missing_rows_sample": missing_rows[:25],
        "duplicate_count": len(duplicates),
        "duplicates": duplicates,
        "validation_warnings_count": len(warning_rows),
        "validation_warnings": warning_rows[:25],
        "records": records,
    }


def execute_excel_import(
    db: Session,
    file_bytes: bytes,
    filename: str,
    mode: str,
    imported_by: str,
) -> dict[str, Any]:
    """
    Import parsed Excel records into the database.
    mode:
      - 'preserve_all': insert all parsed rows (used for initial source-of-truth import; flags duplicates)
      - 'skip_duplicates': insert only records not matching existing phone/email in DB
      - 'replace_all': replace existing non-archived members ONLY after explicit admin confirmation
    """
    if mode not in {"preserve_all", "skip_duplicates", "replace_all"}:
        raise ValueError("Invalid import mode.")

    if mode == "replace_all":
        db.query(Member).delete()
        db.flush()

    inspection = inspect_workbook_bytes(file_bytes, db=db)
    records: list[ParsedRecord] = inspection["records"]

    imported_count = 0
    skipped_count = 0
    flagged_duplicates = 0
    missing_field_records = 0

    for rec in records:
        is_db_dup = bool(rec.duplicate_reason and ("existing_phone_in_database" in rec.duplicate_reason or "existing_email_in_database" in rec.duplicate_reason))
        if mode == "skip_duplicates" and is_db_dup:
            skipped_count += 1
            continue

        if rec.missing_fields:
            missing_field_records += 1

        is_dup = bool(rec.duplicate_reason)
        if is_dup:
            flagged_duplicates += 1

        member = Member(
            serial_no=rec.serial_no,
            full_name=rec.full_name,
            team=rec.team,
            designation=rec.designation,
            phone=rec.phone,
            email=rec.email,
            academic_year=rec.academic_year,
            academic_year_group=rec.academic_year_group,
            course=rec.course,
            college=rec.college,
            membership_status="active",
            is_core_committee=(rec.team == "Core Team"),
            core_order=int(rec.serial_no) if (rec.team == "Core Team" and rec.serial_no and rec.serial_no.isdigit()) else 100,
            show_phone=True,
            show_email=True,
            is_duplicate_flagged=is_dup,
            duplicate_note=f"{rec.duplicate_reason}: {rec.duplicate_against}" if is_dup else None,
            source_sheet=rec.source_sheet,
            source_row=rec.source_row,
        )
        db.add(member)
        imported_count += 1

    summary_payload = {
        "filename": filename,
        "mode": mode,
        "total_records": len(records),
        "imported_count": imported_count,
        "skipped_count": skipped_count,
        "duplicate_count": flagged_duplicates,
        "missing_field_records": missing_field_records,
        "team_counts": inspection["team_counts"],
        "missing_field_counts": inspection["missing_field_counts"],
    }

    batch = ImportBatch(
        filename=filename,
        mode=mode,
        total_rows_parsed=len(records),
        imported_count=imported_count,
        skipped_count=skipped_count,
        duplicate_count=flagged_duplicates,
        missing_field_count=missing_field_records,
        summary_json=json.dumps(summary_payload),
        imported_by=imported_by,
    )
    db.add(batch)
    db.commit()

    return summary_payload


def export_members_workbook(db: Session, include_archived: bool = False) -> bytes:
    """Export the live member database into a formatted multi-sheet Excel workbook."""
    wb = Workbook()
    ws_main = wb.active
    ws_main.title = "Alankaar"

    teal_fill = PatternFill("solid", fgColor="075E63")
    light_teal_fill = PatternFill("solid", fgColor="DDF1EF")
    header_font = Font(color="FFFFFF", bold=True, size=11)
    section_font = Font(color="075E63", bold=True, size=12)

    query = db.query(Member)
    if not include_archived:
        query = query.filter(Member.membership_status == "active")
    members = query.order_by(Member.team, Member.core_order, Member.id).all()

    grouped: dict[str, list[Member]] = {t: [] for t in TEAM_DISPLAY_ORDER}
    for m in members:
        grouped.setdefault(m.team, []).append(m)

    row_cursor = 1
    headers = ["S. NO.", "NAME", "DESIGNATION", "PHONE NUMBER", "COURSE", "YEAR", "COLLEGE", "GMAIL", "STATUS"]

    for team_name, team_members in grouped.items():
        if not team_members:
            continue
        ws_main.cell(row=row_cursor, column=1, value=team_name.upper()).font = section_font
        ws_main.cell(row=row_cursor, column=1).fill = light_teal_fill
        row_cursor += 1

        for c_idx, h in enumerate(headers, start=1):
            cell = ws_main.cell(row=row_cursor, column=c_idx, value=h)
            cell.fill = teal_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal="left", vertical="center")
        row_cursor += 1

        for idx, m in enumerate(team_members, start=1):
            ws_main.cell(row=row_cursor, column=1, value=m.serial_no or str(idx))
            ws_main.cell(row=row_cursor, column=2, value=m.full_name)
            ws_main.cell(row=row_cursor, column=3, value=m.designation or "")
            ws_main.cell(row=row_cursor, column=4, value=m.phone or "")
            ws_main.cell(row=row_cursor, column=5, value=m.course or "")
            ws_main.cell(row=row_cursor, column=6, value=m.academic_year or "")
            ws_main.cell(row=row_cursor, column=7, value=m.college or "")
            ws_main.cell(row=row_cursor, column=8, value=m.email or "")
            ws_main.cell(row=row_cursor, column=9, value=m.membership_status)
            row_cursor += 1

        row_cursor += 2

    # Sheet 2: Summary & Dashboard
    ws_sum = wb.create_sheet("Summary & Dashboard")
    ws_sum.cell(row=1, column=1, value="ALANKAAR - FINE ARTS FORUM | LIVE DIRECTORY SUMMARY").font = section_font
    sum_headers = ["Team Name", "Total Members", "With Email", "Missing Email", "With Phone", "Email Coverage %"]
    for c_idx, h in enumerate(sum_headers, start=1):
        cell = ws_sum.cell(row=3, column=c_idx, value=h)
        cell.fill = teal_fill
        cell.font = header_font

    r_sum = 4
    total_all = 0
    total_email = 0
    total_phone = 0
    for team_name, team_members in grouped.items():
        cnt = len(team_members)
        with_email = sum(1 for m in team_members if m.email)
        with_phone = sum(1 for m in team_members if m.phone)
        cov = round((with_email / cnt * 100), 1) if cnt else 0.0
        ws_sum.cell(row=r_sum, column=1, value=team_name.upper())
        ws_sum.cell(row=r_sum, column=2, value=cnt)
        ws_sum.cell(row=r_sum, column=3, value=with_email)
        ws_sum.cell(row=r_sum, column=4, value=cnt - with_email)
        ws_sum.cell(row=r_sum, column=5, value=with_phone)
        ws_sum.cell(row=r_sum, column=6, value=f"{cov}%")
        total_all += cnt
        total_email += with_email
        total_phone += with_phone
        r_sum += 1

    cov_all = round((total_email / total_all * 100), 1) if total_all else 0.0
    ws_sum.cell(row=r_sum, column=1, value="TOTAL").font = Font(bold=True)
    ws_sum.cell(row=r_sum, column=2, value=total_all).font = Font(bold=True)
    ws_sum.cell(row=r_sum, column=3, value=total_email).font = Font(bold=True)
    ws_sum.cell(row=r_sum, column=4, value=total_all - total_email).font = Font(bold=True)
    ws_sum.cell(row=r_sum, column=5, value=total_phone).font = Font(bold=True)
    ws_sum.cell(row=r_sum, column=6, value=f"{cov_all}%").font = Font(bold=True)

    # Sheet 3: Flat Directory
    ws_flat = wb.create_sheet("Flat Directory")
    flat_headers = ["S. NO.", "TEAM", "NAME", "DESIGNATION", "PHONE NUMBER", "COURSE", "YEAR", "COLLEGE", "GMAIL", "STATUS"]
    for c_idx, h in enumerate(flat_headers, start=1):
        cell = ws_flat.cell(row=1, column=c_idx, value=h)
        cell.fill = teal_fill
        cell.font = header_font
    for idx, m in enumerate(members, start=2):
        ws_flat.cell(row=idx, column=1, value=m.serial_no or str(idx - 1))
        ws_flat.cell(row=idx, column=2, value=m.team)
        ws_flat.cell(row=idx, column=3, value=m.full_name)
        ws_flat.cell(row=idx, column=4, value=m.designation or "")
        ws_flat.cell(row=idx, column=5, value=m.phone or "")
        ws_flat.cell(row=idx, column=6, value=m.course or "")
        ws_flat.cell(row=idx, column=7, value=m.academic_year or "")
        ws_flat.cell(row=idx, column=8, value=m.college or "")
        ws_flat.cell(row=idx, column=9, value=m.email or "")
        ws_flat.cell(row=idx, column=10, value=m.membership_status)

    for ws in (ws_main, ws_sum, ws_flat):
        for col in ws.columns:
            max_len = max((len(str(cell.value or "")) for cell in col), default=10)
            ws.column_dimensions[col[0].column_letter].width = min(max(max_len + 4, 12), 42)

    buf = BytesIO()
    wb.save(buf)
    return buf.getvalue()
