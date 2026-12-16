"""Tests for the link helpers that belong to no single project.

Links into a project are `ProjectUrls`; see `tests_project_urls.py`.
"""

from __future__ import annotations

from django.test import TestCase, override_settings

from apps.notifications.utils.links import repair_action_url, workspace_id_for


class WorkspaceIdForTests(TestCase):
    def test_should_prefer_project_organization_id(self) -> None:
        project = type('P', (), {'organization_id': 'org-9'})()
        self.assertEqual(workspace_id_for(project, {}), 'org-9')

    def test_should_fall_back_to_context_workspace_id(self) -> None:
        self.assertEqual(
            workspace_id_for(None, {'workspace_id': 'org-ctx'}), 'org-ctx',
        )

    def test_should_return_empty_when_unresolvable(self) -> None:
        # No project object and no `workspace_id` on the context — the
        # helper must not reach for the DB. Callsites are responsible
        # for planting `workspace_id`.
        self.assertEqual(workspace_id_for(None, {}), '')
        self.assertEqual(workspace_id_for(None, {'project_id': 'p1'}), '')


@override_settings(FRONTEND_URL='https://app.example.dev')
class RepairActionUrlTests(TestCase):
    """Guards the read-time salvage for legacy receipts whose
    `action_url` was baked without the workspace segment. The backfill
    migration puts `workspace_id` on the context; this helper reads
    it and rewrites the URL on read — no DB access at serialize time."""

    def test_should_insert_workspace_segment_when_missing(self) -> None:
        broken = 'https://app.example.dev/projects/p1/growth'
        self.assertEqual(
            repair_action_url(broken, {'workspace_id': 'w1', 'project_id': 'p1'}),
            'https://app.example.dev/w1/projects/p1/growth',
        )

    def test_should_leave_canonical_url_untouched(self) -> None:
        good = 'https://app.example.dev/w1/projects/p1/growth'
        self.assertEqual(
            repair_action_url(good, {'workspace_id': 'w1'}), good,
        )

    def test_should_leave_non_project_url_untouched(self) -> None:
        inbox = 'https://app.example.dev/notifications'
        self.assertEqual(repair_action_url(inbox, {}), inbox)

    def test_should_leave_url_alone_when_context_missing_workspace(self) -> None:
        # Pre-backfill receipts land here — the FE legacy peel still
        # catches them, so we don't corrupt the URL when the context
        # can't answer.
        broken = 'https://app.example.dev/projects/p1/growth'
        self.assertEqual(
            repair_action_url(broken, {'project_id': 'p1'}), broken,
        )

    def test_should_return_empty_input_verbatim(self) -> None:
        self.assertEqual(repair_action_url('', {}), '')

