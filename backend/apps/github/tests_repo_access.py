"""`RepoAccessService` — teammates get collaborator access to the
shared project repo, added with the owner's token, idempotently, only
when both sides have connected GitHub.
"""

from __future__ import annotations

from unittest import mock

from django.test import TestCase

from apps.github.models import GithubConnection
from apps.github.services.repo_access_service import RepoAccessService
from apps.projects.models import (
    Archetype,
    Project,
    ProjectMembership,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser


def _user(email: str) -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='x', first_name='U',
    )


def _connect(
    user: CustomUser, login: str, gh_id: int, *,
    access_token: str | None = None,
) -> GithubConnection:
    return GithubConnection.objects.create(
        user=user,
        access_token=f'tok-{login}' if access_token is None else access_token,
        scope='repo',
        github_user_id=gh_id, github_username=login,
    )


def _project(owner: CustomUser) -> Project:
    return Project.objects.create(
        user=owner, name='Atlas', repo_full_name='owner/atlas',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )


class RepoAccessGrantTests(TestCase):
    def setUp(self) -> None:
        self.owner = _user('owner@example.com')
        self.member = _user('member@example.com')
        self.project = _project(self.owner)

    def test_should_add_member_as_collaborator_with_owner_token(self) -> None:
        _connect(self.owner, 'ownerlogin', 1)
        _connect(self.member, 'memberlogin', 2)

        with mock.patch(
            'apps.github.services.repo_access_service.GithubClient',
        ) as Client:
            ok = RepoAccessService.grant(
                project=self.project, member=self.member,
            )

        self.assertTrue(ok)
        Client.assert_called_once_with('tok-ownerlogin')
        Client.return_value.add_collaborator.assert_called_once_with(
            'owner/atlas', 'memberlogin', permission='push',
        )

    def test_should_skip_when_member_has_no_github(self) -> None:
        _connect(self.owner, 'ownerlogin', 1)
        with mock.patch(
            'apps.github.services.repo_access_service.GithubClient',
        ) as Client:
            ok = RepoAccessService.grant(
                project=self.project, member=self.member,
            )
        self.assertFalse(ok)
        Client.assert_not_called()

    def test_should_skip_when_owner_has_no_github(self) -> None:
        _connect(self.member, 'memberlogin', 2)
        with mock.patch(
            'apps.github.services.repo_access_service.GithubClient',
        ) as Client:
            ok = RepoAccessService.grant(
                project=self.project, member=self.member,
            )
        self.assertFalse(ok)
        Client.assert_not_called()

    def test_should_skip_when_project_has_no_repo(self) -> None:
        self.project.repo_full_name = ''
        self.project.save(update_fields=['repo_full_name'])
        _connect(self.owner, 'ownerlogin', 1)
        _connect(self.member, 'memberlogin', 2)
        with mock.patch(
            'apps.github.services.repo_access_service.GithubClient',
        ) as Client:
            ok = RepoAccessService.grant(
                project=self.project, member=self.member,
            )
        self.assertFalse(ok)
        Client.assert_not_called()

    def test_should_not_invite_owner_to_their_own_repo(self) -> None:
        _connect(self.owner, 'ownerlogin', 1)
        with mock.patch(
            'apps.github.services.repo_access_service.GithubClient',
        ) as Client:
            ok = RepoAccessService.grant(
                project=self.project, member=self.owner,
            )
        self.assertTrue(ok)
        Client.assert_not_called()

    def test_grant_all_memberships_covers_every_active_project(self) -> None:
        _connect(self.member, 'memberlogin', 2)
        _connect(self.owner, 'ownerlogin', 1)
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
        )
        with mock.patch(
            'apps.github.services.repo_access_service.GithubClient',
        ) as Client:
            count = RepoAccessService.grant_all_memberships(member=self.member)
        self.assertEqual(count, 1)
        Client.return_value.add_collaborator.assert_called_once()

    def test_should_skip_when_owner_token_is_blank(self) -> None:
        """The credential registry's OAuth self-heal blanks the
        owner's `access_token` when GitHub rejects it. Without this
        guard, `GithubClient('')` gets built, GitHub 401s, the error
        gets swallowed as a warning log, and no member ever gets
        added to the repo — silently. Skipping upfront makes the
        precondition visible to the caller (returns False) so the
        retry-on-next-trigger path can kick in when the owner
        reconnects."""
        _connect(self.owner, 'ownerlogin', 1, access_token='')
        _connect(self.member, 'memberlogin', 2)
        with mock.patch(
            'apps.github.services.repo_access_service.GithubClient',
        ) as Client:
            ok = RepoAccessService.grant(
                project=self.project, member=self.member,
            )
        self.assertFalse(ok)
        Client.assert_not_called()

    def test_should_skip_when_member_token_is_blank(self) -> None:
        """A member whose OAuth was cleared can't actually push to the
        repo even if we grant them collaborator access, so wasting a
        grant call on them just puts junk in the GitHub audit trail.
        `grant_all_memberships` retries the sweep on their next
        connect, so the linkage repairs itself when they reconnect."""
        _connect(self.owner, 'ownerlogin', 1)
        _connect(self.member, 'memberlogin', 2, access_token='')
        with mock.patch(
            'apps.github.services.repo_access_service.GithubClient',
        ) as Client:
            ok = RepoAccessService.grant(
                project=self.project, member=self.member,
            )
        self.assertFalse(ok)
        Client.assert_not_called()


class RepoAccessRevokeTests(TestCase):
    """`revoke` had no test coverage before. The empty-token guard
    fix touches its precondition path too, so add a smoke test for
    the happy path + the same-shape guard tests grant already has."""

    def setUp(self) -> None:
        self.owner = _user('owner@example.com')
        self.member = _user('member@example.com')
        self.project = _project(self.owner)

    def test_should_remove_member_with_owner_token(self) -> None:
        _connect(self.owner, 'ownerlogin', 1)
        _connect(self.member, 'memberlogin', 2)
        with mock.patch(
            'apps.github.services.repo_access_service.GithubClient',
        ) as Client:
            ok = RepoAccessService.revoke(
                project=self.project, member=self.member,
            )
        self.assertTrue(ok)
        Client.assert_called_once_with('tok-ownerlogin')
        Client.return_value.remove_collaborator.assert_called_once_with(
            'owner/atlas', 'memberlogin',
        )

    def test_should_skip_when_owner_token_is_blank(self) -> None:
        _connect(self.owner, 'ownerlogin', 1, access_token='')
        _connect(self.member, 'memberlogin', 2)
        with mock.patch(
            'apps.github.services.repo_access_service.GithubClient',
        ) as Client:
            ok = RepoAccessService.revoke(
                project=self.project, member=self.member,
            )
        self.assertFalse(ok)
        Client.assert_not_called()
