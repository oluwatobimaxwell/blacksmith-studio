"""Internal helpers shared by `UserBriefSerializer` / `ActorSerializer`."""

from __future__ import annotations

from apps.users.models import CustomUser


def initials_from(text: str) -> str:
    tokens = [
        token
        for token in (text or '').replace('-', ' ').replace('_', ' ').split()
        if token
    ]
    if len(tokens) >= 2:
        return (tokens[0][0] + tokens[1][0]).upper()
    if tokens:
        return tokens[0][:2].upper()
    return '??'


def user_full_name(user: CustomUser) -> str:
    return f'{user.first_name or ""} {user.last_name or ""}'.strip()


def user_display_name(user: CustomUser) -> str:
    return user_full_name(user) or user.email


def user_initials(user: CustomUser) -> str:
    return initials_from(user_full_name(user) or user.email)


def agent_persona(slug: str):
    if not slug:
        return None
    try:
        from apps.ai.agent_registry import agent_registry
    except Exception:
        return None
    agent_cls = agent_registry.team.get(slug)
    return getattr(agent_cls, 'persona', None) if agent_cls else None

