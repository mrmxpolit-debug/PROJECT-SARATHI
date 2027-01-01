"""Run the R1 journey through a real, short-lived HTTPS listener."""

import socket
import ssl
import subprocess
import tempfile
import time
from contextlib import contextmanager
from datetime import UTC, datetime
from pathlib import Path
from threading import Thread

import httpx
import uvicorn
from issuer import FixtureIssuer
from lab import cluster, seed
from service import create_app
from store import migrate, purge


@contextmanager
def https_client(api):
    with tempfile.TemporaryDirectory() as tmp, socket.socket() as sock:
        key, cert = (Path(tmp) / part for part in ("key.pem", "cert.pem"))
        subprocess.run(
            [
                "openssl",
                "req",
                "-x509",
                "-newkey",
                "rsa:2048",
                "-nodes",
                "-subj",
                "/CN=localhost",
                "-addext",
                "subjectAltName=IP:127.0.0.1",
                "-days",
                "1",
                "-keyout",
                key,
                "-out",
                cert,
            ],
            check=True,
            stderr=subprocess.DEVNULL,
        )
        sock.bind(("127.0.0.1", 0))
        url = f"https://127.0.0.1:{sock.getsockname()[1]}"
        config = uvicorn.Config(
            api,
            ssl_keyfile=str(key),
            ssl_certfile=str(cert),
            access_log=False,
            proxy_headers=False,
            log_level="warning",
        )
        server = uvicorn.Server(config)
        thread = Thread(target=server.run, kwargs={"sockets": [sock]}, daemon=True)
        thread.start()
        try:
            for _ in range(100):
                if server.started:
                    break
                time.sleep(0.05)
            if not server.started:
                raise RuntimeError("HTTPS listener failed")
            with httpx.Client(
                base_url=url,
                verify=ssl.create_default_context(cafile=str(cert)),
                trust_env=False,
                timeout=5,
            ) as client:
                yield client
        finally:
            server.should_exit = True
            thread.join(6)
            if thread.is_alive():
                raise RuntimeError("HTTPS shutdown failed")


def journey(client, issuer):
    def confirm(purpose, target=None, headers=None):
        data = {"purpose": purpose, "device": target}
        nonce = (
            client.post("/v1/auth/challenge", json=data, headers=headers)
            .raise_for_status()
            .json()["nonce"]
        )
        proof = issuer.issue(nonce, "fixture-a", purpose, target)
        return {"assertion": proof, "device": target}

    def register():
        data = client.post("/v1/auth/login", json=confirm("login")).raise_for_status().json()
        return data["device"], {"Authorization": "Bearer " + data["token"]}

    first, old = register()
    second, current = register()
    client.request(
        "DELETE", f"/v1/devices/{first}", headers=current, json=confirm("revoke", first, current)
    ).raise_for_status()
    if client.get("/v1/devices", headers=old).status_code != 401:
        raise RuntimeError("Revocation failed")
    if client.get("/v1/devices", headers=current).json() != [second]:
        raise RuntimeError("Unexpected device list")
    events = client.get("/v1/audit", headers=current).raise_for_status().json()
    if sum(row["operation"] == "device_revoked" for row in events) != 1:
        raise RuntimeError("Missing revocation evidence")
    with client.stream(
        "POST", "/v1/assistant/turn", headers=current, json={"mode": "research", "fixture": "study"}
    ) as response:
        response.raise_for_status()
        events = [line for line in response.iter_lines() if line.startswith("event:")]
        if not events or events[-1] != "event: done" or "event: chunk" not in events:
            raise RuntimeError("Assistant SSE failed")
    usage = client.get("/v1/assistant/usage", headers=current).raise_for_status().json()
    if usage["attempts"] != 1 or usage["spend_usd"] != 0:
        raise RuntimeError("Usage check failed")
    print(
        "M7 HTTPS verified. Research SSE completed with one synthetic reservation and zero spend."
    )
    print("HTTPS verified. Two synthetic devices, one revoked, one active, audit confirmed.")


if __name__ == "__main__":
    with cluster() as roles:
        migrate(roles["m6_migrate"])
        ids = seed(roles["m6_migrate"])
        issuer = FixtureIssuer()
        api = create_app(roles["m6_app"], roles["m6_lookup"], issuer.key.public_key())
        try:
            with https_client(api) as client:
                journey(client, issuer)
        finally:
            for uid in ids.values():
                purge(roles["m6_retention"], uid, datetime.now(UTC), teardown=True)
