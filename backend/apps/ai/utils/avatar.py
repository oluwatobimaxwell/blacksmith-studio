from __future__ import annotations

from typing import Optional

from django.http import HttpRequest
from django.templatetags.static import static

AVATAR_DIR = 'agents'
AVATAR_THUMB_SIZE = 512
AVATAR_THUMB_DIR = f'{AVATAR_DIR}/{AVATAR_THUMB_SIZE}'


def agent_avatar_path(stem: str) -> str:
    return f'{AVATAR_THUMB_DIR}/{stem}.webp'


def agent_portrait_path(stem: str) -> str:
    return f'{AVATAR_DIR}/{stem}.png'


def resolve_avatar_url(
    stored: str, request: Optional[HttpRequest] = None,
) -> str:
    if stored.startswith(('http://', 'https://', '//')):
        return stored
    relative = static(stored)
    if request is not None:
        return request.build_absolute_uri(relative)
    return relative
