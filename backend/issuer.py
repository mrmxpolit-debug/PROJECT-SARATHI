"""Local test issuer only. The private key is never passed to the API."""

from datetime import UTC, datetime

import jwt
from cryptography.hazmat.primitives.asymmetric import ec
from lab import AUDIENCE, ISSUER


class FixtureIssuer:
    def __init__(self):
        self.key = ec.generate_private_key(ec.SECP256R1())

    def issue(self, nonce, subject, purpose, device=None, **overrides):
        now = int(datetime.now(UTC).timestamp())
        claims = {
            "iss": ISSUER,
            "aud": AUDIENCE,
            "sub": subject,
            "purpose": purpose,
            "device": device,
            "iat": now,
            "exp": now + 120,
            "nonce": nonce,
            "auth_time": now,
            "amr": ["mfa"],
        }
        return jwt.encode({**claims, **overrides}, self.key, algorithm="ES256")
