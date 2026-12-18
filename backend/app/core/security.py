from enum import Enum
from pathlib import Path
from typing import Iterable
from fastapi import Header, HTTPException, status


class UserRole(str, Enum):
    INDUSTRY = "industry"
    CONSUMER = "consumer"
    ADMINISTRATOR = "administrator"


ALLOWED_UPLOAD_EXTENSIONS = {".pdf", ".txt", ".md"}


def get_current_user_context(
    x_user_role: str | None = Header(default=None, alias="X-User-Role"),
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
) -> dict[str, str]:
    """
    Resolve caller role and user identifier for RBAC checks.

    In production, this dependency will verify Supabase Auth JWT claims.
    During local foundation development, explicit role headers are validated
    against known UserRole enum values, defaulting to 'consumer' with least privilege.
    """
    raw_role = (x_user_role or UserRole.CONSUMER.value).strip().lower()
    try:
        role = UserRole(raw_role)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid role '{raw_role}'. Expected one of: industry, consumer, administrator.",
        ) from exc

    user_id = (x_user_id or "demo-local-user").strip()
    return {"user_id": user_id, "role": role.value}


def require_roles(allowed_roles: Iterable[UserRole]):
    """FastAPI dependency factory enforcing role-based access control."""
    allowed_values = {role.value for role in allowed_roles}

    def _checker(
        x_user_role: str | None = Header(default=None, alias="X-User-Role"),
        x_user_id: str | None = Header(default=None, alias="X-User-Id"),
    ) -> dict[str, str]:
        context = get_current_user_context(x_user_role=x_user_role, x_user_id=x_user_id)
        if context["role"] not in allowed_values:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: this action requires authorized administrator privileges.",
            )
        return context

    return _checker


def validate_upload_filename(filename: str) -> str:
    """Validate and sanitize uploaded document filenames."""
    if not filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file must include a valid filename.",
        )

    safe_name = Path(filename).name
    ext = Path(safe_name).suffix.lower()
    if ext not in ALLOWED_UPLOAD_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '{ext}'. Allowed types: {', '.join(sorted(ALLOWED_UPLOAD_EXTENSIONS))}.",
        )
    return safe_name
