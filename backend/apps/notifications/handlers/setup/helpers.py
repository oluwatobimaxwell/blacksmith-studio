"""Shared helpers for setup/activation notification handlers."""

from __future__ import annotations


def fetch_project(project_id):
    if not project_id:
        return None
    from apps.projects.models import Project
    return (
        Project.objects.filter(pk=project_id)
        .select_related('user', 'organization')
        .first()
    )


def fetch_call(call_id):
    if not call_id:
        return None
    from apps.ai.models import Call
    return (
        Call.objects.filter(pk=call_id)
        .select_related('project__organization', 'user')
        .first()
    )
