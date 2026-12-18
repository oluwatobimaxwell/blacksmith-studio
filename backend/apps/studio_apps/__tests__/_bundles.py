"""Building app bundles for tests."""

from __future__ import annotations

import io
import json
import zipfile
from typing import Any

MANIFEST: dict[str, Any] = {
    'id': 'acme.roadmap',
    'version': '1.0.0',
    'studioApi': '2026-12',
    'name': 'Roadmap',
    'group': {'label': 'Roadmap', 'hint': "The quarter's plan", 'section': 'Work', 'icon': 'map'},
    'shows': {'in': ['chat', 'session']},
    'adds': {'tab': {'ui': 'ui/index.html'}},
    'network': {'connect': ['api.acme.dev']},
}


#: Asks to read tickets, and lets the admin choose whether it may change artifacts.
PERMISSIONS: dict[str, Any] = {
    'required': [{'scope': 'tickets:read', 'reason': "Shows each sprint's tickets."}],
    'optional': [{'scope': 'artifacts:change', 'reason': 'Saves the plan as an artifact.'}],
}


def manifest(**over: Any) -> dict[str, Any]:
    return {**MANIFEST, **over}


def bundle_zip(raw_manifest: Any = None, files: dict[str, str] | None = None) -> bytes:
    """A zip with `manifest.json` (unless `raw_manifest` is False) and the files given, by path."""
    out = io.BytesIO()
    with zipfile.ZipFile(out, 'w') as archive:
        if raw_manifest is not False:
            archive.writestr('manifest.json', json.dumps(manifest() if raw_manifest is None else raw_manifest))
        for path, text in (files if files is not None else {'ui/index.html': '<h1>Roadmap</h1>'}).items():
            archive.writestr(path, text)
    return out.getvalue()
