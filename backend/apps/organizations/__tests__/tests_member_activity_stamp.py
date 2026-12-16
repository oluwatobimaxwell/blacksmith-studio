"""When a member counts as having been at work.

The dashboard used to answer this with their most recent AI call,
which was wrong twice over: real work leaves no call when it happens
in an editor, and the EM's nightly summary of anyone holding an open
ticket bills a call to *them*, so a fortnight of silence read as a
busy week.

So the signals are written where the work is. What matters here is
that each of those places writes one, that the watermark only ever
moves forwards, and that work on somebody's own project is not this
organisation's business.
"""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from apps.ai.models import Conversation, ConversationKind, Message, MessageRole
from apps.comments.services import CommentService
from apps.comments.subjects import subjects
from apps.projects.models import Archetype, Project, SetupPath, Specialization
from apps.sprints.models import (
    Sprint,
    SprintEventAction,
    SprintStatus,
    Task,
    TaskStatus,
)
from apps.sprints.services import ActorContext
from apps.sprints.services.audit import record_event

from apps.organizations.models import Enrollment
from apps.organizations.services import MemberActivityStamp
from apps.organizations.__tests__.factories import make_academy, make_enrollment, make_user


def _project(user, org=None, *, name: str = 'Atlas') -> Project:
    return Project.objects.create(
        user=user, name=name,
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
        organization=org,
    )


class MemberActivityStampTests(TestCase):
    def setUp(self) -> None:
        self.org = make_academy()
        self.dev = make_user(email='dev@x.io')
        make_enrollment(self.org, user=self.dev)
        self.project = _project(self.dev, self.org)

    def _watermark(self):
        return Enrollment.objects.get(
            organization=self.org, user=self.dev,
        ).last_active_at

    def test_should_record_work_against_the_project_s_organisation(
        self,
    ) -> None:
        at = timezone.now() - timedelta(hours=3)

        MemberActivityStamp().record(user=self.dev, project=self.project, at=at)

        self.assertAlmostEqual(
            self._watermark(), at, delta=timedelta(seconds=1),
        )

    def test_should_only_ever_move_forwards(self) -> None:
        # A webhook GitHub redelivers carries an older timestamp than
        # the row already holds, and "last active" walking backwards
        # is how somebody who worked this morning reads as quiet.
        now = timezone.now()
        stamp = MemberActivityStamp()
        stamp.record(user=self.dev, project=self.project, at=now)

        stamp.record(
            user=self.dev, project=self.project,
            at=now - timedelta(days=3),
        )

        self.assertAlmostEqual(
            self._watermark(), now, delta=timedelta(seconds=1),
        )

    def test_should_leave_another_organisation_alone(self) -> None:
        # Real work, and none of this organisation's business.
        other = make_academy(
            owner=make_user(email='other-owner@x.io'),
            name='Other', slug='other', billing_email='b@other.example',
        )
        make_enrollment(other, user=self.dev)

        MemberActivityStamp().record(
            user=self.dev, project=_project(self.dev, other, name='Beacon'),
        )

        self.assertIsNone(self._watermark())

    def test_should_do_nothing_for_a_project_of_their_own(self) -> None:
        MemberActivityStamp().record(
            user=self.dev, project=_project(self.dev, None, name='Hobby'),
        )

        self.assertIsNone(self._watermark())

    def test_should_never_raise_at_the_call_site(self) -> None:
        # Every caller is in the middle of the work this describes.
        MemberActivityStamp().record(user=None, project=self.project)
        MemberActivityStamp().record(user=self.dev, project=None)

        self.assertIsNone(self._watermark())


class WhereTheWorkIsTests(TestCase):
    """The places that write it, each exercised through the code that
    does the work rather than through the stamp."""

    def setUp(self) -> None:
        self.org = make_academy()
        self.dev = make_user(email='dev@x.io')
        make_enrollment(self.org, user=self.dev)
        self.project = _project(self.dev, self.org)
        today = timezone.now().date()
        self.sprint = Sprint.objects.create(
            project=self.project, name='S', code='TXN', number=1,
            status=SprintStatus.ACTIVE,
            start_date=today, end_date=today + timedelta(days=14),
        )

    def _watermark(self):
        return Enrollment.objects.get(
            organization=self.org, user=self.dev,
        ).last_active_at

    def test_should_count_a_ticket_moving(self) -> None:
        task = Task.objects.create(
            sprint=self.sprint, code='TXN-001', title='Add button',
            status=TaskStatus.IN_PROGRESS,
        )

        record_event(
            sprint=self.sprint,
            action=SprintEventAction.TASK_STATUS_CHANGED,
            actor=ActorContext(user=self.dev),
            task=task,
            payload={'from': 'todo', 'to': 'in_progress'},
        )

        self.assertIsNotNone(self._watermark())

    def test_should_not_count_an_agent_moving_it_for_them(self) -> None:
        # An agent's actor carries the user it is acting for — the
        # audit trail wants to know whose project it was — so the
        # planner drafting tickets overnight arrives looking exactly
        # like the apprentice drafting them. The slug is what tells
        # them apart, and counting it is the bug this replaced.
        record_event(
            sprint=self.sprint,
            action=SprintEventAction.TASKS_DRAFTED,
            actor=ActorContext(user=self.dev, agent_slug='lars'),
        )

        self.assertIsNone(self._watermark())

    def test_should_count_a_comment_on_a_ticket(self) -> None:
        task = Task.objects.create(
            sprint=self.sprint, code='TXN-002', title='Fix header',
            status=TaskStatus.TODO,
        )

        from django.contrib.contenttypes.models import ContentType

        CommentService().post_comment(
            subject=subjects.resolve('task', task.id),
            subject_type=ContentType.objects.get_for_model(Task),
            subject_id=task.id,
            author=self.dev,
            body='Pushed the fix, over to you.',
        )

        self.assertIsNotNone(self._watermark())

    def test_should_count_what_they_typed(self) -> None:
        conversation = Conversation.objects.create(
            kind=ConversationKind.CHANNEL, project=self.project,
        )

        Message.objects.create(
            conversation=conversation,
            role=MessageRole.USER,
            content_blocks=[{'type': 'text', 'text': 'Morning.'}],
            sender_user=self.dev,
        )

        self.assertIsNotNone(self._watermark())

    def test_should_not_count_what_an_agent_typed(self) -> None:
        conversation = Conversation.objects.create(
            kind=ConversationKind.CHANNEL, project=self.project,
        )

        Message.objects.create(
            conversation=conversation,
            role=MessageRole.ASSISTANT,
            content_blocks=[{'type': 'text', 'text': 'Morning!'}],
        )

        self.assertIsNone(self._watermark())
