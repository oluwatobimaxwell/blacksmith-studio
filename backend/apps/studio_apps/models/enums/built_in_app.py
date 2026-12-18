"""`BuiltInApp` — the apps that ship with Studio: its tabs, and its artifact types. The one list of their ids; the
frontend's manifests name them through the generated `BuiltInAppEnum`."""

from __future__ import annotations

from django.db import models

__all__ = ['BuiltInApp']


class BuiltInApp(models.TextChoices):
    TICKETS = 'studio.tickets', 'Tickets'
    ARTIFACTS = 'studio.artifacts', 'Artifacts'
    CODE = 'studio.code', 'Code'
    CHANGES = 'studio.changes', 'Changes'
    TEST_CASES = 'studio.test-cases', 'Test cases'
    REVIEWS = 'studio.reviews', 'Reviews'
    SECURITY = 'studio.security', 'Security'
    PREVIEWS = 'studio.previews', 'Previews'
    INFRASTRUCTURES = 'studio.infrastructures', 'Infrastructures'
    GO_LIVE = 'studio.go-live', 'Go live'
    DOC = 'studio.doc', 'Doc'
    PAGE = 'studio.page', 'Page'
    WHITEBOARD = 'studio.whiteboard', 'Whiteboard'
    SHEET = 'studio.sheet', 'Sheet'
    SLIDES = 'studio.slides', 'Slides'
    DATA = 'studio.data', 'Data'
    DESIGN = 'studio.design', 'Design'
    DESIGN_SYSTEM = 'studio.design-system', 'Design system'
