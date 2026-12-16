from __future__ import annotations

from django.test import SimpleTestCase
from rest_framework import serializers

from apps.github.services.repo_name import InvalidRepoNameError, RepoName


class RepoNameNormalizeTests(SimpleTestCase):
    def test_lowercases_and_trims(self) -> None:
        self.assertEqual(RepoName.normalize('  Acme/Repo  '), 'acme/repo')

    def test_empty_passes_through(self) -> None:
        self.assertEqual(RepoName.normalize(''), '')
        self.assertEqual(RepoName.normalize('   '), '')

    def test_none_passes_through(self) -> None:
        self.assertEqual(RepoName.normalize(None), '')  # type: ignore[arg-type]

    def test_rejects_missing_slash(self) -> None:
        with self.assertRaises(InvalidRepoNameError):
            RepoName.normalize('acme')

    def test_rejects_extra_segments(self) -> None:
        with self.assertRaises(InvalidRepoNameError):
            RepoName.normalize('acme/repo/extra')

    def test_rejects_whitespace_inside(self) -> None:
        with self.assertRaises(InvalidRepoNameError):
            RepoName.normalize('acme / repo')

    def test_accepts_dashes_dots_underscores(self) -> None:
        self.assertEqual(
            RepoName.normalize('Acme-Org.io/my_repo.v2'),
            'acme-org.io/my_repo.v2',
        )

    def test_serializer_path_wraps_validation_error(self) -> None:
        with self.assertRaises(serializers.ValidationError):
            RepoName.normalize_for_serializer('nope')
