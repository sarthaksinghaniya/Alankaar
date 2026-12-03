"""Storage abstraction for uploaded images and seeded visual assets."""

import shutil
import uuid
from pathlib import Path
from fastapi import HTTPException, UploadFile, status

from app.config import get_settings

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_IMAGE_BYTES = 10 * 1024 * 1024  # 10 MB


class LocalStorageBackend:
    """Local filesystem storage with clean URL generation (swappable for S3/GCS)."""

    def __init__(self, base_dir: Path):
        self.base_dir = base_dir
        self.base_dir.mkdir(parents=True, exist_ok=True)
        for sub in ("members", "events", "gallery", "brand"):
            (self.base_dir / sub).mkdir(parents=True, exist_ok=True)

    async def save_image(self, upload: UploadFile, category: str) -> str:
        if category not in {"members", "events", "gallery", "brand"}:
            raise HTTPException(status_code=400, detail="Unsupported upload category.")

        orig_name = Path(upload.filename or "image.jpg").name
        ext = Path(orig_name).suffix.lower()
        if ext not in ALLOWED_IMAGE_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only JPG, JPEG, PNG, and WEBP image files are permitted.",
            )

        data = await upload.read()
        if not data:
            raise HTTPException(status_code=400, detail="Uploaded image file is empty.")
        if len(data) > MAX_IMAGE_BYTES:
            raise HTTPException(status_code=400, detail="Image exceeds the 10 MB size limit.")

        filename = f"{uuid.uuid4().hex}{ext}"
        dest = self.base_dir / category / filename
        dest.write_bytes(data)
        return f"/uploads/{category}/{filename}"

    def copy_project_asset(self, src_path: Path, category: str, target_filename: str | None = None) -> str:
        name = target_filename or src_path.name
        dest = self.base_dir / category / name
        if not dest.exists() and src_path.exists():
            shutil.copy2(src_path, dest)
        return f"/uploads/{category}/{name}"


def get_storage() -> LocalStorageBackend:
    settings = get_settings()
    return LocalStorageBackend(settings.upload_path)
