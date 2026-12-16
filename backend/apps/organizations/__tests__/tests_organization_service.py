"""`OrganizationService.create_academy` tests — slug derivation,
collision handling, atomic owner-manager creation, fallback for
non-slug-friendly names."""

from __future__ import annotations

from unittest import mock

from django.db import IntegrityError, transaction
from django.test import TestCase

from apps.organizations.enums import ManagerRole, ManagerStatus
from apps.organizations.models import Organization, OrganizationManager
from apps.organizations.services import OrganizationService
from apps.organizations.__tests__.factories import make_user


class CreateAcademyTests(TestCase):
    def setUp(self) -> None:
        self.svc = OrganizationService()
        self.owner = make_user(email='founder@bootcamp.io', first_name='Ada')

    def test_should_create_org_with_owner_manager(self) -> None:
        org = self.svc.create_academy(
            name='Lagos Code Bootcamp',
            owner=self.owner,
            billing_email='billing@lagoscode.io',
        )

        self.assertEqual(org.name, 'Lagos Code Bootcamp')
        self.assertEqual(org.slug, 'lagos-code-bootcamp')
        self.assertEqual(org.billing_email, 'billing@lagoscode.io')
        self.assertEqual(org.created_by, self.owner)

        managers = list(org.managers.all())
        self.assertEqual(len(managers), 1)
        self.assertEqual(managers[0].user, self.owner)
        self.assertEqual(managers[0].role, ManagerRole.OWNER)
        self.assertEqual(managers[0].status, ManagerStatus.ACTIVE)
        self.assertIsNotNone(managers[0].accepted_at)

    def test_should_append_numeric_suffix_on_slug_collision(self) -> None:
        first = self.svc.create_academy(
            name='Code Bootcamp', owner=self.owner,
            billing_email='a@x.io',
        )
        second_owner = make_user(email='second@x.io')
        second = self.svc.create_academy(
            name='Code Bootcamp', owner=second_owner,
            billing_email='b@x.io',
        )
        third_owner = make_user(email='third@x.io')
        third = self.svc.create_academy(
            name='Code Bootcamp', owner=third_owner,
            billing_email='c@x.io',
        )

        self.assertEqual(first.slug, 'code-bootcamp')
        self.assertEqual(second.slug, 'code-bootcamp-2')
        self.assertEqual(third.slug, 'code-bootcamp-3')

    def test_should_fall_back_to_default_slug_when_slugify_strips_everything(self) -> None:
        # Slugify of an all-emoji / all-symbol name returns ''. We fall
        # back to 'academy' so the row still has a slug.
        org = self.svc.create_academy(
            name='🚀🚀🚀', owner=self.owner,
            billing_email='a@x.io',
        )
        self.assertEqual(org.slug, 'academy')

    def test_should_rollback_when_manager_creation_fails(self) -> None:
        # If the manager insert blows up mid-transaction, the org row
        # must not survive — atomicity is the whole point.
        with mock.patch(
            'apps.organizations.services.organization_service.OrganizationManager.objects.create',
            side_effect=IntegrityError('boom'),
        ):
            with self.assertRaises(IntegrityError):
                self.svc.create_academy(
                    name='Doomed Academy', owner=self.owner,
                    billing_email='x@x.io',
                )

        self.assertFalse(Organization.objects.filter(name='Doomed Academy').exists())


class OrgManagerConstraintTests(TestCase):
    """Direct constraint checks on `OrganizationManager` — these guard
    the DB-level invariants that `ManagerInvitationService` (Phase 4)
    will rely on."""

    def setUp(self) -> None:
        self.svc = OrganizationService()
        self.owner = make_user(email='owner@x.io')
        self.org = self.svc.create_academy(
            name='Test Academy', owner=self.owner,
            billing_email='b@x.io',
        )

    def test_should_reject_duplicate_active_manager_for_same_user(self) -> None:
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                OrganizationManager.objects.create(
                    organization=self.org, user=self.owner,
                    role=ManagerRole.ADMIN, status=ManagerStatus.ACTIVE,
                )

    def test_should_reject_duplicate_pending_invite_for_same_email(self) -> None:
        OrganizationManager.objects.create(
            organization=self.org, invited_email='instructor@x.io',
            role=ManagerRole.INSTRUCTOR, status=ManagerStatus.INVITED,
        )
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                OrganizationManager.objects.create(
                    organization=self.org, invited_email='instructor@x.io',
                    role=ManagerRole.INSTRUCTOR, status=ManagerStatus.INVITED,
                )
