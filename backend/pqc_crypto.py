"""Post-Quantum Cryptography module: ML-KEM-768 (FIPS 203) + AES-256-GCM & ML-DSA-65 (FIPS 204)."""

import base64
from datetime import datetime, timedelta, timezone
import hashlib
import json
import os
from pathlib import Path
from typing import Any, Dict, Optional
import uuid

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
import pqcrypto
import pqcrypto.kem.ml_kem_768 as ml_kem_768
import pqcrypto.sign.ml_dsa_65 as ml_dsa_65

from config import settings

_AAD = b"supply-chain-pqc-v1"
_HKDF_INFO = b"supply-chain-mlkem768-aes256gcm"


def _b64u_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64u_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode((data + padding).encode("ascii"))


class PQCKeyRing:
    """Manages ML-KEM-768 and ML-DSA-65 keypairs for the server."""

    def __init__(self, key_dir: Path) -> None:
        self.key_dir = key_dir
        self.key_file = key_dir / "pqc_keys.json"
        self.kem_pk: bytes = b""
        self.kem_sk: bytes = b""
        self.sig_pk: bytes = b""
        self.sig_sk: bytes = b""
        self._load_or_create()

    def _load_or_create(self) -> None:
        if self.key_file.exists():
            data = json.loads(self.key_file.read_text(encoding="utf-8"))
            self.kem_pk = base64.b64decode(data["kem_pk"])
            self.kem_sk = base64.b64decode(data["kem_sk"])
            self.sig_pk = base64.b64decode(data["sig_pk"])
            self.sig_sk = base64.b64decode(data["sig_sk"])
            return

        self.kem_pk, self.kem_sk = ml_kem_768.keygen()
        self.sig_pk, self.sig_sk = ml_dsa_65.keygen()
        self.key_dir.mkdir(parents=True, exist_ok=True)
        payload = {
            "kem_alg": ml_kem_768.ALGORITHM,
            "sig_alg": ml_dsa_65.ALGORITHM,
            "kem_pk": base64.b64encode(self.kem_pk).decode("ascii"),
            "kem_sk": base64.b64encode(self.kem_sk).decode("ascii"),
            "sig_pk": base64.b64encode(self.sig_pk).decode("ascii"),
            "sig_sk": base64.b64encode(self.sig_sk).decode("ascii"),
        }
        self.key_file.write_text(json.dumps(payload, indent=2), encoding="utf-8")


_keyring: Optional[PQCKeyRing] = None


def get_keyring() -> PQCKeyRing:
    global _keyring
    if _keyring is None:
        _keyring = PQCKeyRing(settings.pqc_key_dir)
    return _keyring


def _derive_aes_key(shared_secret: bytes) -> bytes:
    return HKDF(
        algorithm=hashes.SHA256(),
        length=32,
        salt=None,
        info=_HKDF_INFO,
    ).derive(shared_secret)


def encrypt_envelope(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Encrypt a JSON-serializable payload using ML-KEM-768 + HKDF-SHA256 + AES-256-GCM."""
    kr = get_keyring()
    kem_ct, shared_secret = ml_kem_768.encaps(kr.kem_pk)
    aes_key = _derive_aes_key(shared_secret)
    nonce = os.urandom(12)
    plaintext = json.dumps(payload, sort_keys=True, default=str).encode("utf-8")
    ciphertext = AESGCM(aes_key).encrypt(nonce, plaintext, _AAD)

    return {
        "alg": "ML-KEM-768+HKDF-SHA256+AES-256-GCM",
        "fips": "FIPS-203",
        "kem_ct": _b64u_encode(kem_ct),
        "nonce": _b64u_encode(nonce),
        "ciphertext": _b64u_encode(ciphertext),
    }


def decrypt_envelope(envelope: Dict[str, Any]) -> Dict[str, Any]:
    """Decrypt an ML-KEM-768 + AES-256-GCM envelope back to its original dict."""
    kr = get_keyring()
    kem_ct = _b64u_decode(envelope["kem_ct"])
    nonce = _b64u_decode(envelope["nonce"])
    ciphertext = _b64u_decode(envelope["ciphertext"])

    shared_secret = ml_kem_768.decaps(kr.kem_sk, kem_ct)
    aes_key = _derive_aes_key(shared_secret)
    plaintext = AESGCM(aes_key).decrypt(nonce, ciphertext, _AAD)
    return json.loads(plaintext.decode("utf-8"))


def create_pqc_jwt(user: Dict[str, Any], expires_minutes: Optional[int] = None) -> str:
    """Create a JWT signed with NIST FIPS 204 ML-DSA-65."""
    kr = get_keyring()
    ttl = expires_minutes if expires_minutes is not None else settings.jwt_expire_minutes
    now = datetime.now(timezone.utc)
    exp = now + timedelta(minutes=ttl)

    header = {"alg": "ML-DSA-65", "typ": "JWT", "fips": "FIPS-204"}
    payload = {
        "sub": user["id"],
        "email": user["email"],
        "role": user["role"],
        "name": user["name"],
        "city": user["city"],
        "iat": int(now.timestamp()),
        "exp": int(exp.timestamp()),
        "jti": str(uuid.uuid4()),
    }

    header_b64 = _b64u_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    payload_b64 = _b64u_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")

    signature = ml_dsa_65.sign(kr.sig_sk, signing_input)
    sig_b64 = _b64u_encode(signature)
    return f"{header_b64}.{payload_b64}.{sig_b64}"


def verify_pqc_jwt(token: str) -> Dict[str, Any]:
    """Verify an ML-DSA-65 JWT and return decoded claims, raising ValueError on failure."""
    parts = token.split(".")
    if len(parts) != 3:
        raise ValueError("Malformed JWT token")

    header_b64, payload_b64, sig_b64 = parts
    try:
        header = json.loads(_b64u_decode(header_b64).decode("utf-8"))
        payload = json.loads(_b64u_decode(payload_b64).decode("utf-8"))
        signature = _b64u_decode(sig_b64)
    except Exception as exc:
        raise ValueError("Invalid token encoding") from exc

    if header.get("alg") != "ML-DSA-65":
        raise ValueError("Unsupported token algorithm")

    kr = get_keyring()
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    try:
        ml_dsa_65.verify(kr.sig_pk, signing_input, signature)
    except pqcrypto.InvalidSignatureError as exc:
        raise ValueError("Invalid post-quantum signature") from exc
    except Exception as exc:
        raise ValueError("Signature verification error") from exc

    exp = payload.get("exp")
    if not isinstance(exp, int) or datetime.now(timezone.utc).timestamp() >= exp:
        raise ValueError("Token expired")

    return payload


def sign_receipt(receipt_payload: Dict[str, Any]) -> str:
    """Generate a detached ML-DSA-65 signature for an order receipt."""
    kr = get_keyring()
    canonical = json.dumps(receipt_payload, sort_keys=True, separators=(",", ":"), default=str).encode("utf-8")
    return _b64u_encode(ml_dsa_65.sign(kr.sig_sk, canonical))


def verify_receipt(receipt_payload: Dict[str, Any], signature_b64: str) -> bool:
    """Verify a detached ML-DSA-65 order receipt signature."""
    kr = get_keyring()
    canonical = json.dumps(receipt_payload, sort_keys=True, separators=(",", ":"), default=str).encode("utf-8")
    try:
        ml_dsa_65.verify(kr.sig_pk, canonical, _b64u_decode(signature_b64))
        return True
    except Exception:
        return False


def get_pqc_metadata() -> Dict[str, Any]:
    """Return public post-quantum algorithm specs and key fingerprints."""
    kr = get_keyring()
    return {
        "kem": {
            "algorithm": "ML-KEM-768",
            "standard": "NIST FIPS 203",
            "symmetric_cipher": "AES-256-GCM (HKDF-SHA256)",
            "public_key_bytes": len(kr.kem_pk),
            "ciphertext_bytes": ml_kem_768.CIPHERTEXT_SIZE,
            "public_key_fingerprint": hashlib.sha256(kr.kem_pk).hexdigest()[:16],
        },
        "signature": {
            "algorithm": "ML-DSA-65",
            "standard": "NIST FIPS 204",
            "token_format": "JWT (alg=ML-DSA-65)",
            "public_key_bytes": len(kr.sig_pk),
            "signature_bytes": ml_dsa_65.SIGNATURE_SIZE,
            "public_key_fingerprint": hashlib.sha256(kr.sig_pk).hexdigest()[:16],
        },
        "password_kdf": "bcrypt",
    }
