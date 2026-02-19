from fastapi import APIRouter, HTTPException, BackgroundTasks
from datetime import datetime
import os
from bson import ObjectId
from pydantic import BaseModel, EmailStr

from db import users_col, password_reset_col
from models.user import UserCreate, UserLogin
from auth.utils import hash_password, verify_password
from auth.jwt import create_access_token
from auth.reset_utils import generate_token, hash_token, expiry
from auth.email_utils import send_reset_email


router = APIRouter(prefix="/auth", tags=["Auth"])


# ===================== REQUEST MODELS =====================

class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


# ===================== SIGNUP =====================

@router.post("/signup")
def signup(user: UserCreate):
    if users_col.find_one({"username": user.username}):
        raise HTTPException(status_code=400, detail="Username already exists")

    if users_col.find_one({"email": user.email}):
        raise HTTPException(status_code=400, detail="Email already exists")

    users_col.insert_one({
        "username": user.username,
        "email": user.email,
        "password_hash": hash_password(user.password),
        "created_at": datetime.utcnow()
    })

    return {"message": "Signup successful"}


# ===================== LOGIN =====================

@router.post("/login")
def login(user: UserLogin):
    db_user = users_col.find_one({"username": user.username})

    if not db_user:
        raise HTTPException(
            status_code=404,
            detail="Account does not exist"
        )

    if not verify_password(user.password, db_user["password_hash"]):
        raise HTTPException(
            status_code=401,
            detail="Incorrect password"
        )

    token = create_access_token(
        {"sub": str(db_user["_id"])},
        int(os.getenv("JWT_EXPIRE_MINUTES", 60))
    )

    return {
        "access_token": token,
        "token_type": "bearer"
    }



# ===================== FORGOT PASSWORD =====================

@router.post("/forgot-password")
def forgot_password(
    payload: ForgotPasswordRequest,
    background_tasks: BackgroundTasks
):
    user = users_col.find_one({"email": payload.email})

    # Security: never reveal whether email exists
    if not user:
        return {"message": "If the email exists, a reset link has been sent"}

    token = generate_token()
    token_hash = hash_token(token)

    # Remove old reset tokens
    password_reset_col.delete_many(
        {"user_id": str(user["_id"])}
    )

    password_reset_col.insert_one({
        "user_id": str(user["_id"]),
        "token_hash": token_hash,
        "expires_at": expiry(
            int(os.getenv("RESET_TOKEN_EXPIRE_MINUTES", 15))
        )
    })

    reset_link = f"http://localhost:3000/reset-password?token={token}"

    background_tasks.add_task(
        send_reset_email,
        user["email"],
        reset_link
    )

    return {"message": "If the email exists, a reset link has been sent"}


# ===================== RESET PASSWORD =====================

@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest):
    token_hash = hash_token(payload.token)

    record = password_reset_col.find_one({"token_hash": token_hash})
    if not record:
        raise HTTPException(status_code=400, detail="Invalid or expired token")

    if record["expires_at"] < datetime.utcnow():
        password_reset_col.delete_one({"_id": record["_id"]})
        raise HTTPException(status_code=400, detail="Token expired")

    users_col.update_one(
        {"_id": ObjectId(record["user_id"])},
        {"$set": {"password_hash": hash_password(payload.new_password)}}
    )

    password_reset_col.delete_one({"_id": record["_id"]})

    return {"message": "Password reset successful"}
