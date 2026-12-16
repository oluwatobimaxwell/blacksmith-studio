"""A team pays only with credits, so no one takes a seat in it."""

from __future__ import annotations

from django.test import TestCase

from apps.billing.models import Subscription, SubscriptionStatus
from apps.billing.services import SeatGate, SeatUsage
from apps.organizations.enums import OrganizationKind
from apps.organizations.__tests__.factories import make_invite, make_workspace
from apps.projects.models import Archetype, Project, SetupPath, Specialization


def project_in(workspace, owner) -> Project:
    return Project.objects.create(
        user=owner, name='Atlas', organization=workspace, archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )


class TeamSeatTests(TestCase):
    def setUp(self) -> None:
        self.team = make_workspace(OrganizationKind.TEAM)
        self.owner = self.team.created_by

    def test_should_count_no_seats_for_a_team(self) -> None:
        project_in(self.team, self.owner)
        make_invite(self.team, 'next@forge.dev')

        self.assertEqual(SeatUsage().taken(self.team), 0)

    def test_should_let_a_team_invite_any_number_whatever_its_subscription_says(self) -> None:
        Subscription.objects.filter(organization=self.team).update(status=SubscriptionStatus.EXPIRED)
        for i in range(20):
            make_invite(self.team, f'd{i}@forge.dev')

        SeatGate().require_room_to_invite(self.team)
