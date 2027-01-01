"""Disposable, TLS-only PostgreSQL 16 lab. Never accepts an existing DSN."""

import secrets
import socket
import subprocess
import tempfile
from contextlib import contextmanager
from pathlib import Path
from uuid import uuid4

from sqlalchemy import URL, create_engine
from store import query, tenant

ISSUER = "https://synthetic.invalid"
AUDIENCE = "sarathi-m6"


@contextmanager
def cluster():
    if not subprocess.check_output(["postgres", "--version"]).startswith(
        b"postgres (PostgreSQL) 16."
    ):
        raise RuntimeError("PostgreSQL 16 required")
    with tempfile.TemporaryDirectory(prefix="sarathi-") as tmp:
        root = Path(tmp)
        data = root / "data"
        key = root / "key.pem"
        cert = root / "cert.pem"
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
        key.chmod(0o600)
        roles = ["m6_app", "m6_lookup", "m6_migrate", "m6_retention"]
        passwords = {role: secrets.token_hex(32) for role in ["lab_admin", *roles]}
        pw = root / "bootstrap"
        pw.write_text(passwords["lab_admin"] + "\n")
        subprocess.run(
            [
                "initdb",
                "-D",
                data,
                "-U",
                "lab_admin",
                "--pwfile",
                pw,
                "-A",
                "scram-sha-256",
                "--locale=C",
                "-E",
                "UTF8",
            ],
            check=True,
            stdout=subprocess.DEVNULL,
        )
        pw.unlink()
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        (data / "pg_hba.conf").write_text("hostssl all all 127.0.0.1/32 scram-sha-256\n")
        with (data / "postgresql.conf").open("a") as config:
            config.write(f"""
listen_addresses='127.0.0.1'
unix_socket_directories=''
port={port}
ssl=on
ssl_cert_file='{cert}'
ssl_key_file='{key}'
log_min_error_statement=panic
log_parameter_max_length_on_error=0
""")
        ctl = ["pg_ctl", "-D", data, "-w"]
        engines = {}
        subprocess.run([*ctl, "-l", root / "pg.log", "start"], check=True)
        try:
            for role, password in passwords.items():
                url = URL.create(
                    "postgresql+psycopg",
                    username=role,
                    password=password,
                    host="127.0.0.1",
                    port=port,
                    database="postgres",
                )
                engines[role] = create_engine(
                    url,
                    hide_parameters=True,
                    pool_size=1,
                    max_overflow=4,
                    pool_timeout=3,
                    connect_args={
                        "sslmode": "verify-full",
                        "sslrootcert": str(cert),
                        "connect_timeout": 3,
                        "options": "-c statement_timeout=5000 -c lock_timeout=3000",
                    },
                )
            with engines["lab_admin"].begin() as db:
                for role in roles:
                    # Fixed identifiers and internally generated hex values only.
                    db.exec_driver_sql(
                        f"CREATE ROLE {role} LOGIN NOBYPASSRLS PASSWORD '{passwords[role]}'"
                    )
                db.exec_driver_sql("REVOKE CREATE ON SCHEMA public FROM PUBLIC")
                db.exec_driver_sql("GRANT CREATE ON SCHEMA public TO m6_migrate")
            engines.pop("lab_admin").dispose()
            yield engines
        finally:
            for engine in engines.values():
                engine.dispose()
            subprocess.run([*ctl, "-m", "fast", "stop"], check=True)


def seed(engine):
    ids = {}
    for subject in ("fixture-a", "fixture-b"):
        uid = uuid4()
        with tenant(engine, uid) as db:
            query(
                db,
                "INSERT INTO users(id,issuer,subject) VALUES(:id,:issuer,:sub)",
                id=uid,
                issuer=ISSUER,
                sub=subject,
            )
        ids[subject] = uid
    return ids
