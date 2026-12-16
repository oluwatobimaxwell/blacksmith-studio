"""Fixture for the search tests.

Users, projects, sprints and tasks come from the sprints app's
factories rather than a second set here — the boilerplate is already
written, and two copies of "how you build a project" drift.

What this adds is the rest of what a federated search has to reach:
a doc, a note, a channel. Plus the point most worth asserting — a
second project belonging to somebody else, so every test can check
what search refuses to return.
"""

from __future__ import annotations

from apps.ai.models import Conversation, ConversationKind
from apps.projects.models import DocumentKind, Project, ProjectDocument, ProjectNote
from apps.sprints.__tests__.factories import make_project, make_sprint, make_task, make_user
from apps.users.models import CustomUser

__all__ = ['fill', 'make_project', 'make_user', 'seed_project']


def fill(project: Project) -> dict:
    sprint = make_sprint(project, name='Sprint 4 — Harden the session layer')
    task = make_task(
        sprint,
        title='Refresh the access token before it expires',
        description='The client only refreshes on a 401.',
    )
    doc = ProjectDocument.objects.create(
        project=project, kind=DocumentKind.EXECUTIVE_SUMMARY,
        title='Auth flow — decisions and dead ends',
        body='Why we hold the refresh token in memory.',
        created_by_agent_slug='adaeze',
    )
    note = ProjectNote.objects.create(
        project=project, body='Token refresh keeps biting us.',
    )
    channel = Conversation.objects.create(
        project=project, kind=ConversationKind.CHANNEL, title='code-review',
    )
    return {
        'sprint': sprint, 'task': task, 'doc': doc,
        'note': note, 'channel': channel,
    }


def seed_project(email: str = 'owner@example.com') -> tuple[CustomUser, Project, dict]:
    user = make_user(email)
    project = make_project(user)
    return user, project, fill(project)
