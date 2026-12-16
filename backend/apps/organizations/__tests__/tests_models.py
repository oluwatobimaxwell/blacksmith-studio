"""Direct model-level tests — constraints + __str__ rendering."""

from __future__ import annotations

from django.db import IntegrityError, transaction
from django.test import TestCase

from apps.organizations.enums import EnrollmentStatus, ManagerRole, ManagerStatus
from apps.organizations.models import Enrollment, Organization, OrganizationManager
from apps.organizations.__tests__.factories import make_academy, make_user


class OrganizationModelTests(TestCase):
    def test_should_reject_duplicate_slugs(self) -> None:
        owner = make_user(email='a@x.io')
        Organization.objects.create(
            name='First', slug='shared', billing_email='a@x.io',
            created_by=owner,
        )
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Organization.objects.create(
                    name='Second', slug='shared', billing_email='b@x.io',
                    created_by=owner,
                )

    def test_str_renders_name_and_slug(self) -> None:
        org = make_academy(name='Foo Academy', slug='foo')
        self.assertEqual(str(org), 'Foo Academy (foo)')


class EnrollmentConstraintTests(TestCase):
    def setUp(self) -> None:
        self.org = make_academy()
        self.student = make_user(email='student@x.io')

    def test_should_reject_duplicate_enrollment_for_same_user(self) -> None:
        Enrollment.objects.create(
            organization=self.org, user=self.student,
            status=EnrollmentStatus.ACTIVE,
        )
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Enrollment.objects.create(
                    organization=self.org, user=self.student,
                    status=EnrollmentStatus.ACTIVE,
                )

    def test_should_reject_duplicate_pending_invite_for_same_email(self) -> None:
        Enrollment.objects.create(
            organization=self.org, invited_email='kid@x.io',
            status=EnrollmentStatus.INVITED,
        )
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Enrollment.objects.create(
                    organization=self.org, invited_email='kid@x.io',
                    status=EnrollmentStatus.INVITED,
                )

    def test_should_allow_separate_pending_invites_after_revoke(self) -> None:
        # Once an invite is revoked (status='removed') the partial-unique
        # constraint releases the email — a fresh invite can be issued.
        first = Enrollment.objects.create(
            organization=self.org, invited_email='kid@x.io',
            status=EnrollmentStatus.INVITED,
        )
        first.status = EnrollmentStatus.REMOVED
        first.save()

        # Should not raise.
        Enrollment.objects.create(
            organization=self.org, invited_email='kid@x.io',
            status=EnrollmentStatus.INVITED,
        )

    def test_str_renders_user_email_when_user_set(self) -> None:
        enrollment = Enrollment.objects.create(
            organization=self.org, user=self.student,
            status=EnrollmentStatus.ACTIVE,
        )
        self.assertIn('student@x.io', str(enrollment))
        self.assertIn(self.org.slug, str(enrollment))

    def test_str_renders_invited_email_when_user_unset(self) -> None:
        enrollment = Enrollment.objects.create(
            organization=self.org, invited_email='pending@x.io',
            status=EnrollmentStatus.INVITED,
        )
        self.assertIn('pending@x.io', str(enrollment))
