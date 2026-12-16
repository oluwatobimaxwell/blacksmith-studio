"""Architectural guard: each realtime vendor's host is confined to its
own provider module.

The provider docstrings declare themselves the ONLY file allowed to hit
their vendor endpoint; this realizes the "CI enforces it via grep"
intent so a stray `requests`/`websockets` call to a vendor host from
elsewhere in `apps.ai` or `apps.teammates` fails loud.
"""

from __future__ import annotations

from pathlib import Path

from django.test import TestCase

_APPS = Path(__file__).resolve().parents[2]
_PROVIDERS = _APPS / 'teammates' / 'voice'
_SELF = Path(__file__).resolve()

# vendor host → the single module permitted to open a connection to it.
# The sentinel keys the URL scheme (`://host`) so prose mentions of a
# bare hostname in docstrings don't trip the guard.
_HOST_OWNERS = {
    '://api.openai.com': _PROVIDERS / 'openai_realtime.py',
    '://api.x.ai': _PROVIDERS / 'xai_realtime.py',
}


class RealtimeHostBoundaryTests(TestCase):
    def test_each_vendor_host_lives_only_in_its_provider(self) -> None:
        for host, owner in _HOST_OWNERS.items():
            offenders = [
                path.relative_to(_APPS)
                for area in ('ai', 'teammates')
                for path in (_APPS / area).rglob('*.py')
                if path not in (owner, _SELF)
                and host in path.read_text(encoding='utf-8')
            ]
            self.assertEqual(
                offenders, [],
                f'{host!r} may only be referenced in {owner.name}; '
                f'found in: {offenders}',
            )
