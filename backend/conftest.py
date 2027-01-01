from datetime import UTC, datetime, timedelta
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from issuer import FixtureIssuer
from lab import cluster, seed
from service import create_app
from store import migrate, purge


@pytest.fixture(scope="module")
def engines():
    with cluster() as engines:
        migrate(engines["m6_migrate"])
        yield engines


@pytest.fixture
def lab(engines):
    l = SimpleNamespace(**{k.removeprefix("m6_"): v for k, v in engines.items()})
    l.ids = seed(l.migrate)
    l.uid, l.other = l.ids.values()
    l.issuer = FixtureIssuer()
    l.now = datetime.now(UTC) + timedelta(seconds=2)
    l.api = create_app(l.app, l.lookup, l.issuer.key.public_key(), lambda: l.now)
    with TestClient(l.api, base_url="https://lab.invalid") as client:
        l.client = client
        yield l
    for uid in l.ids.values():
        purge(l.retention, uid, l.now, teardown=True)
