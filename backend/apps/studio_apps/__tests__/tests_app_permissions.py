"""The permissions a manifest asks for, each with its reason, and what a grant of them allows."""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.grants import AppGrant
from apps.studio_apps.manifests import ManifestReader
from apps.studio_apps.__tests__._bundles import PERMISSIONS, manifest

FILES = {'ui/index.html': b'<h1>Roadmap</h1>'}


class AppPermissionTests(SimpleTestCase):
    def test_should_read_what_an_app_requires_and_what_is_optional(self) -> None:
        read = ManifestReader().read(manifest(permissions=PERMISSIONS), FILES)

        self.assertEqual(
            [(each.scope, each.is_optional, each.reason) for each in read.permissions],
            [
                ('tickets:read', False, "Shows each sprint's tickets."),
                ('artifacts:change', True, 'Saves the plan as an artifact.'),
            ],
        )
        self.assertEqual(read.required, {'tickets:read'})
        self.assertEqual(read.optional, {'artifacts:change'})
        self.assertEqual(ManifestReader().read(manifest(), FILES).permissions, ())

    def test_should_name_each_permission_as_an_admin_reads_it(self) -> None:
        read = ManifestReader().read(manifest(permissions=PERMISSIONS), FILES)

        self.assertEqual([each.label for each in read.permissions], ['Read tickets', 'Read and change artifacts'])

    def test_should_say_what_to_fix_in_the_permissions(self) -> None:
        reason = 'Shows the tickets.'
        cases = {
            'may hold only a "required" and an "optional" list': {'always': []},
            'needs a "scope" such as "tickets:read". The areas are tickets, artifacts, code, environments, members': {
                'required': [{'scope': 'tickets:write', 'reason': reason}]
            },
            '"tickets:read" is asked for twice': {
                'required': [{'scope': 'tickets:read', 'reason': reason}],
                'optional': [{'scope': 'tickets:read', 'reason': reason}],
            },
            '"code:read" needs a "reason"': {'optional': [{'scope': 'code:read', 'reason': ' '}]},
            '"permissions.required" must be a list': {'required': 'tickets:read'},
        }
        for said, permissions in cases.items():
            with self.subTest(said=said), self.assertRaisesMessage(AppRefused, said):
                ManifestReader().read(manifest(permissions=permissions), FILES)

    def test_should_grant_what_is_required_and_the_optional_ones_chosen(self) -> None:
        read = ManifestReader().read(manifest(permissions=PERMISSIONS), FILES)

        self.assertEqual(AppGrant.chosen(read, []), ['tickets:read'])
        self.assertEqual(AppGrant.chosen(read, ['artifacts:change']), ['artifacts:change', 'tickets:read'])
        with self.assertRaisesMessage(AppRefused, 'does not ask for code:read as an optional permission'):
            AppGrant.chosen(read, ['code:read'])

    def test_should_let_change_include_read(self) -> None:
        self.assertTrue(AppGrant.allows(['artifacts:change'], 'artifacts', 'read'))
        self.assertTrue(AppGrant.allows(['artifacts:change'], 'artifacts', 'change'))
        self.assertFalse(AppGrant.allows(['tickets:read'], 'tickets', 'change'))
        self.assertFalse(AppGrant.allows(['tickets:read'], 'artifacts', 'read'))
