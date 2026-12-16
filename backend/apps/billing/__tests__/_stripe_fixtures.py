"""Stripe test helpers: captured event payloads, and the SDK mocked."""

from __future__ import annotations

import json
from contextlib import ExitStack, contextmanager
from pathlib import Path
from unittest import mock

_FIXTURES_DIR = Path(__file__).parent / 'fixtures' / 'stripe'


def stripe_event(name: str) -> dict:
    path = _FIXTURES_DIR / f'{name}.json'
    with path.open() as f:
        return json.load(f)

#: Every module of the Stripe package that calls the SDK.
STRIPE_MODULES = ('provider', 'webhooks', 'checkout', 'changes', 'prices')


@contextmanager
def mock_stripe(**configure):
    """One stand-in for the Stripe SDK, in every module that calls it;
    `configure` as `MagicMock.configure_mock` takes it."""
    sdk = mock.MagicMock()
    sdk.configure_mock(**configure)
    with ExitStack() as stack:
        for module in STRIPE_MODULES:
            stack.enter_context(mock.patch(f'apps.billing.providers.stripe.{module}.stripe', sdk))
        yield sdk
