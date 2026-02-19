import hashlib
import secrets
from datetime import datetime, timedelta

def generate_token():
    return secrets.token_urlsafe(32)

def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()

def expiry(minutes: int):
    return datetime.utcnow() + timedelta(minutes=minutes)
