"""`/me` payload exposes the user's workspaces + subscription
summaries. Every workspace the caller is an active manager of shows
up, including the default one auto-created on signup."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.organizations.enums import ManagerRole, ManagerStatus
from apps.organizations.models import OrganizationManager
from apps.organizations.services import OrganizationService
from apps.organizations.__tests__.factories import make_user


class MeWorkspacesTests(APITestCase):
    def test_solo_user_sees_only_default_workspace(self) -> None:
        # Every new user gets a default workspace via the signup
        # signal, so `workspaces` always has at least one entry.
        user = make_user(email='solo@x.io')
        self.client.force_authenticate(user)
        response = self.client.get('/api/auth/me/')
        self.assertEqual(response.status_code, 200)
        workspaces = response.json()['workspaces']
        self.assertEqual(len(workspaces), 1)
        self.assertEqual(workspaces[0]['role'], ManagerRole.OWNER)

    def test_owner_sees_academy_with_subscription_summary(self) -> None:
        owner = make_user(email='owner@x.io')
        org = OrganizationService().create_academy(
            name='Academy', owner=owner, billing_email='b@x.io',
        )
        self.client.force_authenticate(owner)
        response = self.client.get('/api/auth/me/')
        workspaces = response.json()['workspaces']
        # Default workspace + the academy. Order is creation-time,
        # so the default workspace lands first.
        self.assertEqual(len(workspaces), 2)
        academy = next(w for w in workspaces if w['id'] == str(org.pk))
        self.assertEqual(academy['role'], ManagerRole.OWNER)
        summary = academy['subscription_summary']
        self.assertEqual(summary['plan_slug'], 'school_trial')
        self.assertEqual(summary['plan_name'], 'School trial')

    def test_instructor_sees_academy_without_subscription_summary(self) -> None:
        owner = make_user(email='owner@x.io')
        instructor = make_user(email='inst@x.io')
        org = OrganizationService().create_academy(
            name='A', owner=owner, billing_email='b@x.io',
        )
        OrganizationManager.objects.create(
            organization=org, user=instructor,
            role=ManagerRole.INSTRUCTOR, status=ManagerStatus.ACTIVE,
        )
        self.client.force_authenticate(instructor)
        response = self.client.get('/api/auth/me/')
        workspaces = response.json()['workspaces']
        academy = next(w for w in workspaces if w['id'] == str(org.pk))
        self.assertEqual(academy['role'], ManagerRole.INSTRUCTOR)
        # Instructors don't manage billing — no summary surfaced.
        self.assertNotIn('subscription_summary', academy)

    def test_removed_manager_does_not_appear(self) -> None:
        owner = make_user(email='owner@x.io')
        revoked = make_user(email='gone@x.io')
        org = OrganizationService().create_academy(
            name='A', owner=owner, billing_email='b@x.io',
        )
        OrganizationManager.objects.create(
            organization=org, user=revoked,
            role=ManagerRole.ADMIN, status=ManagerStatus.REMOVED,
        )
        self.client.force_authenticate(revoked)
        response = self.client.get('/api/auth/me/')
        workspaces = response.json()['workspaces']
        # Revoked user still has their default workspace, but the
        # academy row (with status=REMOVED) drops off.
        self.assertTrue(all(w['id'] != str(org.pk) for w in workspaces))

    def test_archived_workspace_drops_off_managed_list(self) -> None:
        owner = make_user(email='owner@x.io')
        org = OrganizationService().create_academy(
            name='A', owner=owner, billing_email='b@x.io',
        )
        OrganizationService().archive(org)

        self.client.force_authenticate(owner)
        response = self.client.get('/api/auth/me/')
        workspaces = response.json()['workspaces']
        # Owner still has their personal workspace; the archived
        # academy is invisible so the workspace picker doesn't offer
        # a workspace nobody can reach.
        self.assertTrue(all(w['id'] != str(org.pk) for w in workspaces))

    def test_archived_workspace_drops_off_apprentice_list(self) -> None:
        from apps.organizations.enums import EnrollmentStatus
        from apps.organizations.models import Enrollment

        owner = make_user(email='owner@x.io')
        apprentice = make_user(email='student@x.io')
        org = OrganizationService().create_academy(
            name='A', owner=owner, billing_email='b@x.io',
        )
        Enrollment.objects.create(
            organization=org, user=apprentice,
            status=EnrollmentStatus.ACTIVE,
        )
        OrganizationService().archive(org)

        self.client.force_authenticate(apprentice)
        response = self.client.get('/api/auth/me/')
        body = response.json()
        # The archived org must not surface as a workspace the
        # apprentice can pick.
        self.assertTrue(
            all(w['id'] != str(org.pk) for w in body['workspaces'])
        )
        self.assertTrue(
            all(
                e['id'] != str(org.pk)
                for e in body.get('apprentice_enrollments', [])
            ),
        )
