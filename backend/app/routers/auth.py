"""Authentication endpoints for ALANKAAR administrators."""

from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import create_access_token, get_current_admin, hash_password, verify_password
from app.database import get_db
from app.models import ActivityLog, AdminUser
from app.schemas import ChangePasswordRequest, LoginRequest, TokenResponse

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    admin = db.query(AdminUser).filter(AdminUser.email == payload.email.strip().lower()).first()
    if not admin or not verify_password(payload.password, admin.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email address or password.",
        )
    if not admin.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator account is disabled.",
        )

    admin.last_login_at = datetime.now(timezone.utc)
    db.add(
        ActivityLog(
            admin_email=admin.email,
            action="ADMIN_LOGIN",
            entity_type="auth",
            entity_id=str(admin.id),
            summary=f"{admin.full_name} signed into the Admin Dashboard.",
        )
    )
    db.commit()

    token = create_access_token(admin)
    return TokenResponse(
        access_token=token,
        admin={
            "id": admin.id,
            "email": admin.email,
            "full_name": admin.full_name,
            "role": admin.role,
        },
    )


@router.get("/me")
def get_me(current_admin: AdminUser = Depends(get_current_admin)):
    return {
        "id": current_admin.id,
        "email": current_admin.email,
        "full_name": current_admin.full_name,
        "role": current_admin.role,
        "last_login_at": current_admin.last_login_at,
    }


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_admin: AdminUser = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, current_admin.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    current_admin.password_hash = hash_password(payload.new_password)
    db.add(
        ActivityLog(
            admin_email=current_admin.email,
            action="PASSWORD_CHANGED",
            entity_type="auth",
            entity_id=str(current_admin.id),
            summary="Administrator password updated.",
        )
    )
    db.commit()
    return {"message": "Password updated successfully."}
