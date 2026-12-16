"""HTTP-layer tests for enrollment endpoints."""

from __future__ import annotations

from io import BytesIO
from unittest import mock

from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APITestCase

from apps.organizations.__tests__.factories import make_user, on_plan

from apps.organizations.enums import EnrollmentStatus, ManagerRole, ManagerStatus
from apps.organizations.models import Enrollment, OrganizationManager
from apps.organizations.services import OrganizationService


class _NoEmail:
    def __enter__(self):
        self._patches = [
            mock.patch(f'apps.organizations.tasks.{name}.delay')
            for name in (
                'send_enrollment_invite_email',
                'send_enrollment_accepted_email',
                'send_enrollment_revoked_email',
            )
        ]
        return [p.start() for p in self._patches]

    def __exit__(self, *exc):
        for p in self._patches:
            p.stop()


class EnrollmentInviteViewTests(APITestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@x.io')
        self.outsider = make_user(email='out@x.io')
        self.org = OrganizationService().create_academy(
            name='A', owner=self.owner, billing_email='b@x.io',
        )
        on_plan(self.org, 'school_starter')

    def test_outsider_returns_403(self) -> None:
        self.client.force_authenticate(self.outsider)
        response = self.client.post(
            f'/api/organizations/{self.org.pk}/enrollments/invite/',
            {'email': 'stu@x.io'}, format='json',
        )
        self.assertEqual(response.status_code, 403)

    def test_billing_manager_cannot_enroll(self) -> None:
        billing = make_user(email='b2@x.io')
        OrganizationManager.objects.create(
            organization=self.org, user=billing,
            role=ManagerRole.BILLING, status=ManagerStatus.ACTIVE,
        )
        self.client.force_authenticate(billing)
        response = self.client.post(
            f'/api/organizations/{self.org.pk}/enrollments/invite/',
            {'email': 'stu@x.io'}, format='json',
        )
        self.assertEqual(response.status_code, 403)

    def test_instructor_can_enroll(self) -> None:
        instructor = make_user(email='inst@x.io')
        OrganizationManager.objects.create(
            organization=self.org, user=instructor,
            role=ManagerRole.INSTRUCTOR, status=ManagerStatus.ACTIVE,
        )
        self.client.force_authenticate(instructor)
        with _NoEmail():
            response = self.client.post(
                f'/api/organizations/{self.org.pk}/enrollments/invite/',
                {'email': 'stu@x.io'}, format='json',
            )
        self.assertEqual(response.status_code, 201)
        body = response.json()
        self.assertEqual(body['invited_email'], 'stu@x.io')
        self.assertEqual(body['status'], EnrollmentStatus.INVITED)


class EnrollmentBulkInviteViewTests(APITestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@x.io')
        self.org = OrganizationService().create_academy(
            name='A', owner=self.owner, billing_email='b@x.io',
        )
        on_plan(self.org, 'school_starter')

    def test_owner_can_bulk_invite(self) -> None:
        csv = SimpleUploadedFile(
            'roster.csv',
            b'email\nalice@x.io\nbob@x.io\n',
            content_type='text/csv',
        )
        self.client.force_authenticate(self.owner)
        with _NoEmail():
            response = self.client.post(
                f'/api/organizations/{self.org.pk}/enrollments/bulk-invite/',
                {'file': csv}, format='multipart',
            )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(len(response.json()), 2)

    def test_bad_csv_returns_400(self) -> None:
        csv = SimpleUploadedFile(
            'roster.csv', b'\n\n\n', content_type='text/csv',
        )
        self.client.force_authenticate(self.owner)
        response = self.client.post(
            f'/api/organizations/{self.org.pk}/enrollments/bulk-invite/',
            {'file': csv}, format='multipart',
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()['code'], 'bulk_csv_error')


class EnrollmentRevokeViewTests(APITestCase):
    def test_owner_can_revoke(self) -> None:
        owner = make_user(email='owner@x.io')
        org = OrganizationService().create_academy(
            name='A', owner=owner, billing_email='b@x.io',
        )
        enrollment = Enrollment.objects.create(
            organization=org, invited_email='stu@x.io',
            status=EnrollmentStatus.INVITED, invite_token='tok',
        )
        self.client.force_authenticate(owner)
        with _NoEmail():
            response = self.client.delete(
                f'/api/organizations/{org.pk}/enrollments/{enrollment.pk}/',
            )
        self.assertEqual(response.status_code, 204)
        enrollment.refresh_from_db()
        self.assertEqual(enrollment.status, EnrollmentStatus.REMOVED)


class AcceptEnrollmentInviteViewTests(APITestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@x.io')
        self.invitee = make_user(email='claim@x.io')
        self.org = OrganizationService().create_academy(
            name='A', owner=self.owner, billing_email='b@x.io',
        )
        on_plan(self.org, 'school_starter')
        self.enrollment = Enrollment.objects.create(
            organization=self.org, invited_email='claim@x.io',
            status=EnrollmentStatus.INVITED,
            invite_token='live-token',
        )

    def test_accept_with_valid_token_succeeds(self) -> None:
        self.client.force_authenticate(self.invitee)
        with _NoEmail():
            response = self.client.post(
                '/api/organizations/enrollments/accept/',
                {'token': 'live-token'}, format='json',
            )
        self.assertEqual(response.status_code, 200)
        self.enrollment.refresh_from_db()
        self.assertEqual(self.enrollment.user, self.invitee)
        self.assertEqual(self.enrollment.status, EnrollmentStatus.ACTIVE)

    def test_accept_unauthenticated_returns_401(self) -> None:
        response = self.client.post(
            '/api/organizations/enrollments/accept/',
            {'token': 'live-token'}, format='json',
        )
        self.assertEqual(response.status_code, 401)

    def test_accept_with_unknown_token_returns_400(self) -> None:
        self.client.force_authenticate(self.invitee)
        response = self.client.post(
            '/api/organizations/enrollments/accept/',
            {'token': 'fake'}, format='json',
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()['code'], 'invite_invalid')


class EnrollmentInvitePreviewViewTests(APITestCase):
    def setUp(self) -> None:
        owner = make_user(email='owner@x.io')
        self.org = OrganizationService().create_academy(
            name='Lagos Code', owner=owner, billing_email='b@x.io',
        )
        on_plan(self.org, 'school_starter')
        self.enrollment = Enrollment.objects.create(
            organization=self.org, invited_email='hopeful@x.io',
            status=EnrollmentStatus.INVITED,
            invite_token='visible-token',
        )

    def test_should_return_org_name_anonymously(self) -> None:
        # Endpoint is intentionally public — invitees need to see the
        # org name before they sign in / sign up.
        response = self.client.get(
            '/api/organizations/enrollments/invite/visible-token/',
        )
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body['organization_name'], 'Lagos Code')
        self.assertEqual(body['organization_slug'], self.org.slug)
        self.assertEqual(body['invited_email'], 'hopeful@x.io')

    def test_should_show_the_invite_to_a_browser_signed_in_as_a_deleted_user(self) -> None:
        from rest_framework_simplejwt.settings import api_settings
        from rest_framework_simplejwt.tokens import AccessToken

        token = AccessToken.for_user(make_user(email='gone@x.io'))
        token[api_settings.USER_ID_CLAIM] = 10**12

        response = self.client.get(
            '/api/organizations/enrollments/invite/visible-token/', HTTP_AUTHORIZATION=f'Bearer {token}',
        )

        self.assertEqual(response.status_code, 200)

    def test_should_return_404_for_unknown_token(self) -> None:
        response = self.client.get(
            '/api/organizations/enrollments/invite/no-such-token/',
        )
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()['code'], 'invite_invalid')


class EnrollmentNameSerializationTests(APITestCase):
    """`user_name` powers the team-dashboard roster — full name when the
    member has one, else the email as a stable fallback."""

    def setUp(self) -> None:
        self.owner = make_user(email='owner@x.io', first_name='Ada')
        self.org = OrganizationService().create_academy(
            name='A', owner=self.owner, billing_email='b@x.io',
        )
        on_plan(self.org, 'school_starter')
        self.client.force_authenticate(self.owner)

    def _enroll(self, user) -> None:
        Enrollment.objects.create(
            organization=self.org, user=user, invited_email=user.email,
            status=EnrollmentStatus.ACTIVE,
        )

    def _row_for(self, email: str) -> dict:
        response = self.client.get(
            f'/api/organizations/{self.org.pk}/enrollments/',
        )
        self.assertEqual(response.status_code, 200)
        return next(r for r in response.json() if r['user_email'] == email)

    def test_should_expose_the_members_full_name(self) -> None:
        self._enroll(make_user(email='dev@x.io', first_name='Dev'))
        self.assertEqual(self._row_for('dev@x.io')['user_name'], 'Dev')

    def test_should_fall_back_to_email_when_no_name(self) -> None:
        self._enroll(make_user(email='noname@x.io', first_name=''))
        self.assertEqual(self._row_for('noname@x.io')['user_name'], 'noname@x.io')
