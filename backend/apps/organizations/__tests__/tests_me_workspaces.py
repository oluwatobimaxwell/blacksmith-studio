"""`/me` payload exposes the user's workspaces (every workspace they
manage, default first) and any team orgs they're actively enrolled in
as an apprentice."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.organizations.services import DefaultOrganizationService

from apps.organizations.__tests__.factories import make_academy, make_enrollment, make_user


class MeWorkspacesTests(APITestCase):
    def test_solo_user_sees_default_workspace_and_no_enrollments(self) -> None:
        user = make_user(email='solo@x.io')
        self.client.force_authenticate(user)
        body = self.client.get('/api/auth/me/').json()
        default_ws = DefaultOrganizationService.ensure_for(user)
        # The signup signal seeds the default workspace, so it's
        # already in `workspaces` before we call ensure_for.
        self.assertEqual(len(body['workspaces']), 1)
        self.assertEqual(body['workspaces'][0]['id'], str(default_ws.pk))
        self.assertEqual(body['workspaces'][0]['slug'], default_ws.slug)
        self.assertEqual(body['apprentice_enrollments'], [])

    def test_enrolled_user_sees_each_active_team_org(self) -> None:
        user = make_user(email='ap@x.io')
        org_a = make_academy(name='Acme', slug='acme', owner=make_user(email='a@x.io'))
        org_b = make_academy(name='Initech', slug='initech', owner=make_user(email='b@x.io'))
        make_enrollment(org_a, user=user)
        make_enrollment(org_b, user=user)

        self.client.force_authenticate(user)
        body = self.client.get('/api/auth/me/').json()
        ids = {row['id'] for row in body['apprentice_enrollments']}
        self.assertEqual(ids, {str(org_a.pk), str(org_b.pk)})

    def test_invited_only_enrollment_does_not_surface(self) -> None:
        from apps.organizations.enums import EnrollmentStatus
        from apps.organizations.models import Enrollment
        user = make_user(email='pending@x.io')
        org = make_academy(name='Pending', slug='pending', owner=make_user(email='c@x.io'))
        Enrollment.objects.create(
            user=user,
            organization=org,
            invited_email=user.email,
            status=EnrollmentStatus.INVITED,
        )
        self.client.force_authenticate(user)
        body = self.client.get('/api/auth/me/').json()
        self.assertEqual(body['apprentice_enrollments'], [])
