"""
Sandesh AI - Authentication Router (/api/auth/*)
================================================
"""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    slugify_handle,
    verify_password,
)
from db_store import store

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


class SignupRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    email: str = Field(..., min_length=3, max_length=120)
    password: str = Field(..., min_length=6, max_length=128)
    handle: Optional[str] = Field(None, max_length=32)


class LoginRequest(BaseModel):
    email: str
    password: str


@router.post("/signup")
async def signup(req: SignupRequest):
    email_clean = req.email.strip().lower()
    if "@" not in email_clean:
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")

    if store.get_user_by_email(email_clean):
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    base_handle = slugify_handle(req.handle or req.name)
    candidate = base_handle
    suffix = 1
    while store.get_user_by_handle(candidate):
        candidate = f"{base_handle}{suffix}"
        suffix += 1

    pw_hash = hash_password(req.password)
    user = store.create_user(name=req.name, email=email_clean, password_hash=pw_hash, handle=candidate)
    token = create_access_token({"sub": user["id"], "handle": user["handle"]})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {**user, "call_url": f"/call/{user['handle']}"},
    }


@router.post("/login")
async def login(req: LoginRequest):
    user_doc = store.get_user_by_email(req.email)
    if not user_doc or not verify_password(req.password, user_doc["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token({"sub": user_doc["id"], "handle": user_doc["handle"]})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user_doc["id"],
            "name": user_doc["name"],
            "email": user_doc["email"],
            "handle": user_doc["handle"],
            "is_demo": bool(user_doc.get("is_demo", False)),
            "call_url": f"/call/{user_doc['handle']}",
        },
    }


@router.post("/demo-login")
async def demo_login():
    store.seed_demo_data()
    user_doc = store.get_user_by_email("demo@sandesh.ai")
    if not user_doc:
        raise HTTPException(status_code=500, detail="Demo account unavailable.")

    token = create_access_token({"sub": user_doc["id"], "handle": user_doc["handle"]})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user_doc["id"],
            "name": user_doc["name"],
            "email": user_doc["email"],
            "handle": user_doc["handle"],
            "is_demo": True,
            "call_url": f"/call/{user_doc['handle']}",
        },
    }


@router.get("/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    settings = store.get_settings(current_user["id"]) or {}
    return {
        **current_user,
        "call_url": f"/call/{current_user['handle']}",
        "settings": settings,
    }
