from __future__ import annotations

from rest_framework.test import APITestCase

from apps.github.services.project_lookup import ProjectLookup

from apps.github.tests._factories import make_project, make_user


class ProjectLookupTests(APITestCase):
    def test_by_repo_full_name(self) -> None:
        project = make_project(repo_full_name='octo/repo')
        self.assertEqual(ProjectLookup.by_repo_full_name('octo/repo'), project)

    def test_by_repo_full_name_missing(self) -> None:
        self.assertIsNone(ProjectLookup.by_repo_full_name('nope/nope'))
        self.assertIsNone(ProjectLookup.by_repo_full_name(''))


class SetInstallationIdTests(APITestCase):
    def test_stamps_only_empty_or_matching_rows(self) -> None:
        alice = make_user(email='alice@x.io')
        bob = make_user(email='bob@x.io')
        carol = make_user(email='carol@x.io')
        empty = make_project(user=alice, repo_full_name='octo/repo')
        already = make_project(
            user=bob, repo_full_name='octo/repo',
            github_installation_id=42,
        )
        foreign = make_project(
            user=carol, repo_full_name='octo/repo', name='Other',
            github_installation_id=99,
        )

        updated = ProjectLookup.set_installation_id('octo/repo', 42)

        self.assertEqual(updated, 2)
        empty.refresh_from_db()
        already.refresh_from_db()
        foreign.refresh_from_db()
        self.assertEqual(empty.github_installation_id, 42)
        self.assertEqual(already.github_installation_id, 42)
        self.assertEqual(foreign.github_installation_id, 99)

    def test_blank_inputs_short_circuit(self) -> None:
        self.assertEqual(ProjectLookup.set_installation_id('', 1), 0)
        self.assertEqual(ProjectLookup.set_installation_id('octo/repo', 0), 0)


class ClearInstallationIdTests(APITestCase):
    def test_clears_every_project_with_matching_installation(self) -> None:
        alice = make_user(email='alice@x.io')
        bob = make_user(email='bob@x.io')
        a = make_project(
            user=alice, repo_full_name='octo/a',
            github_installation_id=42,
        )
        b = make_project(
            user=bob, repo_full_name='octo/b',
            github_installation_id=42,
        )
        unrelated = make_project(
            user=alice, repo_full_name='octo/c', name='Other',
            github_installation_id=99,
        )

        cleared = ProjectLookup.clear_installation_id(42)

        self.assertEqual(cleared, 2)
        a.refresh_from_db()
        b.refresh_from_db()
        unrelated.refresh_from_db()
        self.assertIsNone(a.github_installation_id)
        self.assertIsNone(b.github_installation_id)
        self.assertEqual(unrelated.github_installation_id, 99)

    def test_repo_subset_scopes_the_clear(self) -> None:
        alice = make_user(email='alice@x.io')
        kept = make_project(
            user=alice, repo_full_name='octo/keep',
            github_installation_id=42,
        )
        cleared_row = make_project(
            user=alice, repo_full_name='octo/drop', name='Drop',
            github_installation_id=42,
        )

        cleared = ProjectLookup.clear_installation_id(
            42, repo_full_names=['octo/drop'],
        )

        self.assertEqual(cleared, 1)
        kept.refresh_from_db()
        cleared_row.refresh_from_db()
        self.assertEqual(kept.github_installation_id, 42)
        self.assertIsNone(cleared_row.github_installation_id)
