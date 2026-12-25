"""Encryption of the service tokens stored in the database.

A token gives access to someone's Gmail: it is never stored in clear. The key
comes from TOKEN_ENCRYPTION_KEY, or is derived from SECRET_KEY when absent.
"""

import base64
import hashlib

from cryptography.fernet import Fernet, InvalidToken

from app.config import get_settings


def _fernet() -> Fernet:
    settings = get_settings()
    secret = settings.token_encryption_key.get_secret_value() or settings.secret_key.get_secret_value()
    key = base64.urlsafe_b64encode(hashlib.sha256(secret.encode()).digest())
    return Fernet(key)


def encrypt(text: str) -> bytes:
    return _fernet().encrypt(text.encode())


def decrypt(data: bytes) -> str | None:
    """The clear text, or None when the data was not encrypted with the current key."""
    try:
        return _fernet().decrypt(data).decode()
    except InvalidToken:
        return None
