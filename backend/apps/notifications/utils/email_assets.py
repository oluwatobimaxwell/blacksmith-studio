"""Absolute-URL helpers for static assets that ship inside email
HTML.

Email clients fetch images from public URLs — they can't follow
relative paths or hit a localhost dev server. These helpers build
fully-qualified URLs against `SITE_URL` (the backend origin that
serves `/static/`) so every <img src=…> in a template resolves
regardless of where the mail is opened.

Agent avatars live at `apps/teammates/static/agents/<slug>.png`; the
display label (`<name> (<role tag>)`) is composed from the persona
name plus the `AgentSlug` role tag, and is used alongside the avatar
(or the fallback coloured circle + initial when the image is
missing)."""

from __future__ import annotations

from utils.brand import BrandAssets


def site_origin() -> str:
    """Backend origin — where `static/` is served from. Trims any
    trailing slash so callers can confidently concatenate paths."""
    return BrandAssets().site_origin()


def agent_avatar_url(slug: str) -> str:
    """Absolute URL for an agent's avatar PNG. Empty string when the
    slug is falsy — handlers can pass through the result and the
    template falls back to the initial circle."""
    slug = (slug or '').strip().lower()
    if not slug:
        return ''
    return f'{site_origin()}/static/agents/{slug}.png'


def agent_display_name(slug: str) -> str:
    """Human-readable label for an agent slug — `'<name> (<role tag>)'`,
    e.g. `'Adaeze (EM)'`. The name is resolved from the persona (single
    source), the tag from `AgentSlug`; a title-cased slug is the
    fallback."""
    slug = (slug or '').strip().lower()
    if not slug:
        return ''
    try:
        from apps.ai.utils.agent_identity import agent_display_label
        return agent_display_label(slug)
    except Exception:
        return slug.replace('_', ' ').title()


def agent_initial(slug_or_name: str) -> str:
    """First letter for the fallback avatar circle. Defaults to '?'
    so the partial never renders an empty circle."""
    label = (slug_or_name or '').strip()
    if not label:
        return '?'
    return label[0].upper()
