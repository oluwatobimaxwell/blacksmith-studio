"""Channels are shared across active project members.

Assigning a member adds them to every project channel; creating a
channel adds all active members; removed members and 1:1 threads are
untouched.
"""

from __future__ import annotations

from django.test import TestCase

from apps.ai.models import (
    Conversation,
    ConversationKind,
    ConversationParticipant,
)
from apps.ai.services.channel_membership import ProjectChannelMembership
from apps.projects.models import (
    Archetype,
    Project,
    ProjectMembership,
    SetupPath,
    Specialization,
)
from apps.projects.services import ProjectMembershipService
from apps.users.models import CustomUser


def _user(email: str) -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='x', first_name='U',
    )


def _project(owner: CustomUser, org=None) -> Project:
    kwargs = dict(
        user=owner, name='Atlas',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )
    if org is not None:
        kwargs['organization'] = org
    return Project.objects.create(**kwargs)


def _channel(project, title='general') -> Conversation:
    return Conversation.objects.create(
        project=project, kind=ConversationKind.CHANNEL,
        title=title, topic='Daily',
    )


def _is_participant(channel, user) -> bool:
    return ConversationParticipant.objects.filter(
        conversation=channel, user=user,
    ).exists()


class AddMemberToChannelsTests(TestCase):
    def setUp(self) -> None:
        self.owner = _user('owner@example.com')
        self.member = _user('member@example.com')
        self.project = _project(self.owner)
        self.chan_a = _channel(self.project, 'general')
        self.chan_b = _channel(self.project, 'planning')

    def test_should_add_member_to_all_project_channels(self) -> None:
        ProjectChannelMembership.add_member_to_project_channels(
            project=self.project, user=self.member,
        )
        self.assertTrue(_is_participant(self.chan_a, self.member))
        self.assertTrue(_is_participant(self.chan_b, self.member))

    def test_should_be_idempotent(self) -> None:
        for _ in range(2):
            ProjectChannelMembership.add_member_to_project_channels(
                project=self.project, user=self.member,
            )
        self.assertEqual(
            ConversationParticipant.objects.filter(
                conversation=self.chan_a, user=self.member,
            ).count(),
            1,
        )

    def test_should_not_touch_one_to_one_threads(self) -> None:
        dm = Conversation.objects.create(
            project=self.project, kind=ConversationKind.ONE_TO_ONE,
        )
        ProjectChannelMembership.add_member_to_project_channels(
            project=self.project, user=self.member,
        )
        self.assertFalse(_is_participant(dm, self.member))


class NewChannelGetsAllMembersTests(TestCase):
    def test_should_add_all_active_members_to_a_new_channel(self) -> None:
        owner = _user('owner@example.com')
        member = _user('member@example.com')
        project = _project(owner)
        ProjectMembership.objects.create(project=project, user=member)

        channel = _channel(project, 'code-review')
        ProjectChannelMembership.add_active_members_to_channel(
            channel=channel,
        )
        self.assertTrue(_is_participant(channel, owner))
        self.assertTrue(_is_participant(channel, member))


class AssignAddsToChannelsTests(TestCase):
    def test_assigning_a_member_joins_them_to_channels(self) -> None:
        from apps.organizations.enums import (
            EnrollmentStatus,
            ManagerRole,
            ManagerStatus,
            OrganizationKind,
        )
        from apps.organizations.models import (
            Enrollment,
            Organization,
            OrganizationManager,
        )

        admin = _user('admin@forge.dev')
        owner = _user('owner@forge.dev')
        member = _user('member@forge.dev')
        # A team: a personal workspace takes no members.
        org = Organization.objects.create(
            name='Forge', slug='forge', created_by=admin,
            billing_email='b@forge.dev', kind=OrganizationKind.TEAM,
        )
        OrganizationManager.objects.create(
            organization=org, user=admin,
            role=ManagerRole.OWNER, status=ManagerStatus.ACTIVE,
        )
        for u in (owner, member):
            Enrollment.objects.create(
                organization=org, user=u, status=EnrollmentStatus.ACTIVE,
            )
        project = _project(owner, org=org)
        channel = _channel(project, 'general')

        ProjectMembershipService().assign(project=project, user=member)

        self.assertTrue(_is_participant(channel, member))
