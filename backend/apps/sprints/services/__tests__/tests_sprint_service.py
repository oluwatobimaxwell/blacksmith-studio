"""Service-layer tests for `SprintService`."""

from __future__ import annotations

from datetime import date

from django.test import TestCase

from apps.sprints.models import (
    Sprint,
    SprintEvent,
    SprintEventAction,
    SprintMember,
    SprintMemberRole,
    SprintStatus,
    Task,
    TaskStatus,
)
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.exceptions import SprintTransitionError
from apps.sprints.services.sprint.sprint_service import SprintService
from apps.sprints.services.__tests__._factories import (
    actor_for,
    seed_project,
    seed_sprint,
    seed_user,
)


class CreateSprintTests(TestCase):
    def test_should_assign_sequential_numbers_per_project(self) -> None:
        user = seed_user()
        project = seed_project(user)
        actor = actor_for(user)
        svc = SprintService()

        s1 = svc.create_sprint(
            awaiting_acceptance=False, actor=actor, project=project, name='First', code='ONE',
            start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
        )
        s2 = svc.create_sprint(
            awaiting_acceptance=False, actor=actor, project=project, name='Second', code='TWO',
            start_date=date(2026, 5, 16), end_date=date(2026, 5, 30),
        )
        self.assertEqual(s1.number, 1)
        self.assertEqual(s2.number, 2)
        self.assertEqual(s1.status, SprintStatus.PLANNED)

    def test_should_record_sprint_planned_event(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = SprintService().create_sprint(
            awaiting_acceptance=False, actor=actor_for(user), project=project, name='S', code='SP',
            start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
        )
        event = SprintEvent.objects.get(sprint=sprint)
        self.assertEqual(event.action, SprintEventAction.SPRINT_PLANNED)
        self.assertEqual(event.actor_user, user)
        self.assertEqual(event.payload['number'], 1)

    def test_should_auto_derive_code_from_name_when_blank(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = SprintService().create_sprint(
            awaiting_acceptance=False, actor=actor_for(user), project=project,
            name='Onboarding polish',
            start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
        )
        self.assertEqual(sprint.code, 'OP')

    def test_should_suffix_derived_code_on_collision(self) -> None:
        user = seed_user()
        project = seed_project(user)
        svc = SprintService()
        s1 = svc.create_sprint(
            awaiting_acceptance=False, actor=actor_for(user), project=project,
            name='Onboarding polish',
            start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
        )
        # Same name → same derived code → collision triggers suffix.
        s2 = svc.create_sprint(
            awaiting_acceptance=False, actor=actor_for(user), project=project,
            name='Onboarding polish',
            start_date=date(2026, 5, 16), end_date=date(2026, 5, 30),
        )
        s3 = svc.create_sprint(
            awaiting_acceptance=False, actor=actor_for(user), project=project,
            name='Onboarding polish',
            start_date=date(2026, 6, 1), end_date=date(2026, 6, 15),
        )
        self.assertEqual(s1.code, 'OP')
        self.assertEqual(s2.code, 'OP2')
        self.assertEqual(s3.code, 'OP3')

    def test_should_fall_back_to_number_when_name_has_no_letters(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = SprintService().create_sprint(
            awaiting_acceptance=False, actor=actor_for(user), project=project, name='2024',
            start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
        )
        self.assertEqual(sprint.code, 'S01')

    def test_should_trust_caller_supplied_code(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = SprintService().create_sprint(
            awaiting_acceptance=False, actor=actor_for(user), project=project,
            name='Onboarding polish', code='TXN',
            start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
        )
        self.assertEqual(sprint.code, 'TXN')  # not auto-derived

    def test_should_snapshot_level_from_project_when_unset(self) -> None:
        user = seed_user()
        project = seed_project(user)
        project.level = 3
        project.save(update_fields=['level'])

        sprint = SprintService().create_sprint(
            awaiting_acceptance=False, actor=actor_for(user), project=project, name='L3 sprint', code='L3',
            start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
        )
        self.assertEqual(sprint.level, 3)

        # Advancing the project later doesn't rewrite the sprint level.
        project.level = 4
        project.save(update_fields=['level'])
        sprint.refresh_from_db()
        self.assertEqual(sprint.level, 3)

    def test_should_honor_explicit_level_for_stretch_sprints(self) -> None:
        user = seed_user()
        project = seed_project(user)  # level defaults to 1
        sprint = SprintService().create_sprint(
            awaiting_acceptance=False, actor=actor_for(user), project=project, name='Stretch', code='STR',
            level=3,
            start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
        )
        self.assertEqual(sprint.level, 3)
        self.assertEqual(project.level, 1)  # project's own level unchanged

    def test_should_create_initial_members_in_same_transaction(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = SprintService().create_sprint(
            awaiting_acceptance=False, actor=actor_for(user), project=project, name='S', code='SP',
            start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
            members=[
                {'user_id': user.id, 'role': SprintMemberRole.LEAD},
                {'agent_slug': 'adaeze'},
            ],
        )
        self.assertEqual(SprintMember.objects.filter(sprint=sprint).count(), 2)


class StartSprintTests(TestCase):
    def test_should_start_alongside_a_sprint_already_active(self) -> None:
        user = seed_user()
        project = seed_project(user)
        seed_sprint(project, number=1, status=SprintStatus.ACTIVE)
        new = seed_sprint(project, number=2, status=SprintStatus.PLANNED,
                          start=date(2026, 6, 1), end=date(2026, 6, 15))

        SprintService().start_sprint(actor=actor_for(user), sprint=new)

        self.assertEqual(project.sprints.filter(status=SprintStatus.ACTIVE).count(), 2)

    def test_should_set_started_at_and_record_event(self) -> None:
        user = seed_user()
        project = seed_project(user)
        planned = seed_sprint(project, status=SprintStatus.PLANNED)
        sprint = SprintService().start_sprint(
            actor=actor_for(user), sprint=planned,
        )
        self.assertEqual(sprint.status, SprintStatus.ACTIVE)
        self.assertIsNotNone(sprint.started_at)
        self.assertTrue(
            SprintEvent.objects.filter(
                sprint=sprint, action=SprintEventAction.SPRINT_STARTED,
            ).exists(),
        )

    def test_should_be_idempotent_on_already_active_sprint(self) -> None:
        user = seed_user()
        project = seed_project(user)
        active = seed_sprint(project, status=SprintStatus.ACTIVE)
        result = SprintService().start_sprint(
            actor=actor_for(user), sprint=active,
        )
        self.assertEqual(result.status, SprintStatus.ACTIVE)

    def test_should_reject_non_planned_non_active_sprint(self) -> None:
        user = seed_user()
        project = seed_project(user)
        archived = seed_sprint(project, status=SprintStatus.ARCHIVED)
        with self.assertRaises(SprintTransitionError):
            SprintService().start_sprint(actor=actor_for(user), sprint=archived)


class CompleteSprintTests(TestCase):
    def test_should_return_open_tasks_so_caller_can_offer_carry_over(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.ACTIVE)
        done = Task.objects.create(sprint=sprint, title='Done', status=TaskStatus.DONE)
        in_flight = Task.objects.create(sprint=sprint, title='Open', status=TaskStatus.IN_PROGRESS)
        result, open_tasks = SprintService().complete_sprint(
            actor=actor_for(user), sprint=sprint,
        )
        self.assertEqual(result.status, SprintStatus.COMPLETED)
        self.assertIsNotNone(result.completed_at)
        self.assertEqual([t.id for t in open_tasks], [in_flight.id])
        # Sanity: done task is not in the carry-over set.
        self.assertNotIn(done.id, [t.id for t in open_tasks])

    def test_should_count_a_walkthrough_ticket_as_still_open(self) -> None:
        # The PR passed, the conversation has not happened, and the
        # ticket is not finished. A sprint that wraps up on top of it
        # would carry a completed stamp over work nobody has been
        # asked to account for.
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.ACTIVE)
        Task.objects.create(sprint=sprint, title='Done', status=TaskStatus.DONE)
        walking = Task.objects.create(
            sprint=sprint, title='Talking it through',
            status=TaskStatus.WALKTHROUGH,
        )

        _, open_tasks = SprintService().complete_sprint(
            actor=actor_for(user), sprint=sprint,
        )

        self.assertEqual([t.id for t in open_tasks], [walking.id])

    def test_should_reject_when_sprint_not_active(self) -> None:
        user = seed_user()
        project = seed_project(user)
        planned = seed_sprint(project, status=SprintStatus.PLANNED)
        with self.assertRaises(SprintTransitionError):
            SprintService().complete_sprint(actor=actor_for(user), sprint=planned)

    def test_should_refuse_a_completed_at_in_the_future(self) -> None:
        from datetime import timedelta

        from django.utils import timezone

        user = seed_user()
        sprint = seed_sprint(seed_project(user), status=SprintStatus.ACTIVE)

        with self.assertRaises(SprintTransitionError):
            sprint.stamp_completed(timezone.now() + timedelta(days=1))

        self.assertIsNone(sprint.completed_at)

    def test_should_stamp_completed_at_no_later_than_now(self) -> None:
        from django.utils import timezone

        user = seed_user()
        sprint = seed_sprint(seed_project(user), status=SprintStatus.ACTIVE)

        result, _ = SprintService().complete_sprint(
            actor=actor_for(user), sprint=sprint,
        )

        self.assertLessEqual(result.completed_at, timezone.now())

class UpdateSprintTests(TestCase):
    def test_should_reject_on_completed_sprint(self) -> None:
        user = seed_user()
        project = seed_project(user)
        completed = seed_sprint(project, status=SprintStatus.COMPLETED)
        with self.assertRaises(SprintTransitionError):
            SprintService().update_sprint(
                actor=actor_for(user), sprint=completed, name='nope',
            )

    def test_should_record_only_changed_fields(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, name='Old')
        SprintService().update_sprint(
            actor=actor_for(user), sprint=sprint, name='New',
        )
        event = SprintEvent.objects.get(
            sprint=sprint, action=SprintEventAction.SPRINT_UPDATED,
        )
        self.assertIn('name', event.payload)
        self.assertNotIn('goal', event.payload)


class ReopenSprintTests(TestCase):
    def test_should_route_back_to_active_when_sprint_had_been_started(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.ARCHIVED)
        from django.utils import timezone
        sprint.started_at = timezone.now()
        sprint.save(update_fields=['started_at'])

        result = SprintService().reopen_sprint(actor=actor_for(user), sprint=sprint)
        self.assertEqual(result.status, SprintStatus.ACTIVE)
        self.assertIsNone(result.archived_at)

    def test_should_route_back_to_planned_when_never_started(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.ARCHIVED)
        result = SprintService().reopen_sprint(actor=actor_for(user), sprint=sprint)
        self.assertEqual(result.status, SprintStatus.PLANNED)


class DeleteSprintTests(TestCase):
    """Hard-delete is allowed for `planned` and `archived` only.
    Active/completed sprints carry audit-worthy history; they must
    be archived first to avoid losing the trail."""

    def test_should_delete_a_planned_sprint(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.PLANNED)
        sprint_id = sprint.id

        SprintService().delete_sprint(actor=actor_for(user), sprint=sprint)
        self.assertFalse(Sprint.objects.filter(id=sprint_id).exists())

    def test_should_delete_an_archived_sprint(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.ARCHIVED)
        sprint_id = sprint.id

        SprintService().delete_sprint(actor=actor_for(user), sprint=sprint)
        self.assertFalse(Sprint.objects.filter(id=sprint_id).exists())

    def test_should_reject_delete_on_active_sprint(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.ACTIVE)
        with self.assertRaises(SprintTransitionError):
            SprintService().delete_sprint(actor=actor_for(user), sprint=sprint)
        self.assertTrue(Sprint.objects.filter(id=sprint.id).exists())

    def test_should_reject_delete_on_completed_sprint(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.COMPLETED)
        with self.assertRaises(SprintTransitionError):
            SprintService().delete_sprint(actor=actor_for(user), sprint=sprint)
        self.assertTrue(Sprint.objects.filter(id=sprint.id).exists())

    def test_should_cascade_tasks(self) -> None:
        # Tasks have on_delete=CASCADE on their sprint FK, so the
        # sprint's tasks should vanish with it. Test the contract.
        from apps.sprints.models import Task
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.PLANNED)
        Task.objects.create(sprint=sprint, code='T01', title='do it')
        Task.objects.create(sprint=sprint, code='T02', title='also')
        self.assertEqual(sprint.tasks.count(), 2)

        SprintService().delete_sprint(actor=actor_for(user), sprint=sprint)
        self.assertEqual(
            Task.objects.filter(sprint_id=sprint.id).count(), 0,
        )

    def test_should_delete_ceremony_calls_explicitly(self) -> None:
        # Sprint.kickoff_call / .retro_call are SET_NULL FKs (forward
        # pointers from Sprint to Call). The service deletes those
        # Call rows explicitly so they don't orphan.
        from apps.ai.models import Call, CallKind, CallType
        user = seed_user()
        project = seed_project(user)
        kickoff = Call.objects.create(
            user=user, project=project, kind=CallKind.GROUP,
            type=CallType.SCHEDULED, ceremony_kind='sprint_kickoff',
        )
        retro = Call.objects.create(
            user=user, project=project, kind=CallKind.GROUP,
            type=CallType.SCHEDULED, ceremony_kind='sprint_retro',
        )
        sprint = seed_sprint(project, status=SprintStatus.PLANNED)
        sprint.kickoff_call = kickoff
        sprint.retro_call = retro
        sprint.save(update_fields=['kickoff_call', 'retro_call'])

        SprintService().delete_sprint(actor=actor_for(user), sprint=sprint)
        self.assertFalse(Call.objects.filter(id=kickoff.id).exists())
        self.assertFalse(Call.objects.filter(id=retro.id).exists())


class AuditProvenanceTests(TestCase):
    def test_should_thread_agent_slug_and_conversation_id_into_event(self) -> None:
        from apps.ai.models import Conversation, ConversationKind

        user = seed_user()
        project = seed_project(user)
        conversation = Conversation.objects.create(
            kind=ConversationKind.CHANNEL, project=project, topic='Planning',
        )
        actor = ActorContext(
            user=user,
            agent_slug='adaeze',
            source_conversation_id=conversation.id,
        )
        sprint = SprintService().create_sprint(
            awaiting_acceptance=False, actor=actor, project=project, name='S', code='SP',
            start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
        )
        event = SprintEvent.objects.get(sprint=sprint)
        self.assertEqual(event.actor_agent_slug, 'adaeze')
        self.assertEqual(event.source_conversation_id, conversation.id)


class SetBriefTests(TestCase):
    def setUp(self) -> None:
        self.user = seed_user()
        self.project = seed_project(self.user)
        self.sprint = seed_sprint(self.project)
        self.actor = actor_for(self.user, agent_slug='adaeze')
        self.service = SprintService()

    def test_should_persist_brief_with_agent_attribution(self) -> None:
        updated = self.service.set_brief(
            actor=self.actor, sprint=self.sprint,
            brief='## Why this sprint\nLong-form requirements doc.',
        )
        self.assertIn('Long-form', updated.brief)
        self.assertEqual(updated.brief_set_by_agent, 'adaeze')
        self.assertIsNotNone(updated.brief_set_at)

    def test_should_record_audit_event(self) -> None:
        self.service.set_brief(
            actor=self.actor, sprint=self.sprint, brief='First draft.',
        )
        events = SprintEvent.objects.filter(
            sprint=self.sprint, action=SprintEventAction.BRIEF_SET,
        )
        self.assertEqual(events.count(), 1)
        self.assertEqual(events[0].payload['previous_length'], 0)
        self.assertEqual(events[0].payload['length'], len('First draft.'))

    def test_should_overwrite_previous_brief(self) -> None:
        self.service.set_brief(
            actor=self.actor, sprint=self.sprint, brief='First.',
        )
        self.service.set_brief(
            actor=self.actor, sprint=self.sprint, brief='Second.',
        )
        self.sprint.refresh_from_db()
        self.assertEqual(self.sprint.brief, 'Second.')

    def test_should_reject_human_actor(self) -> None:
        from apps.sprints.services.actor import HumanActorRejected

        human = actor_for(self.user)
        with self.assertRaises(HumanActorRejected):
            self.service.set_brief(
                actor=human, sprint=self.sprint, brief='Nope.',
            )

    def test_should_noop_when_brief_unchanged(self) -> None:
        self.service.set_brief(
            actor=self.actor, sprint=self.sprint, brief='Same brief.',
        )
        first_count = SprintEvent.objects.filter(
            sprint=self.sprint, action=SprintEventAction.BRIEF_SET,
        ).count()
        self.service.set_brief(
            actor=self.actor, sprint=self.sprint, brief='Same brief.',
        )
        second_count = SprintEvent.objects.filter(
            sprint=self.sprint, action=SprintEventAction.BRIEF_SET,
        ).count()
        self.assertEqual(first_count, second_count)

    def test_should_allow_clearing_the_brief(self) -> None:
        self.service.set_brief(
            actor=self.actor, sprint=self.sprint, brief='Filled.',
        )
        updated = self.service.set_brief(
            actor=self.actor, sprint=self.sprint, brief='',
        )
        self.assertEqual(updated.brief, '')


class SetEmNoteTests(TestCase):
    def setUp(self) -> None:
        self.user = seed_user()
        self.project = seed_project(self.user)
        self.sprint = seed_sprint(self.project)
        self.actor = actor_for(self.user, agent_slug='adaeze')
        self.service = SprintService()

    def test_should_persist_note_with_agent_attribution(self) -> None:
        updated = self.service.set_em_note(
            actor=self.actor, sprint=self.sprint,
            note='Solid sprint — keep the momentum.',
        )
        self.assertEqual(updated.em_note, 'Solid sprint — keep the momentum.')
        self.assertEqual(updated.em_note_set_by_agent, 'adaeze')
        self.assertIsNotNone(updated.em_note_set_at)

    def test_should_record_audit_event(self) -> None:
        self.service.set_em_note(
            actor=self.actor, sprint=self.sprint, note='First read.',
        )
        events = SprintEvent.objects.filter(
            sprint=self.sprint, action=SprintEventAction.EM_NOTE_SET,
        )
        self.assertEqual(events.count(), 1)
        self.assertEqual(events[0].payload['from'], '')
        self.assertEqual(events[0].payload['to'], 'First read.')

    def test_should_overwrite_previous_note(self) -> None:
        self.service.set_em_note(
            actor=self.actor, sprint=self.sprint, note='First read.',
        )
        self.service.set_em_note(
            actor=self.actor, sprint=self.sprint, note='Second read.',
        )
        self.sprint.refresh_from_db()
        self.assertEqual(self.sprint.em_note, 'Second read.')

    def test_should_reject_human_actor(self) -> None:
        from apps.sprints.services.actor import HumanActorRejected

        human = actor_for(self.user)
        with self.assertRaises(HumanActorRejected):
            self.service.set_em_note(
                actor=human, sprint=self.sprint, note='Nope.',
            )

    def test_should_noop_when_note_unchanged(self) -> None:
        self.service.set_em_note(
            actor=self.actor, sprint=self.sprint, note='Same note.',
        )
        first_count = SprintEvent.objects.filter(
            sprint=self.sprint, action=SprintEventAction.EM_NOTE_SET,
        ).count()
        self.service.set_em_note(
            actor=self.actor, sprint=self.sprint, note='Same note.',
        )
        second_count = SprintEvent.objects.filter(
            sprint=self.sprint, action=SprintEventAction.EM_NOTE_SET,
        ).count()
        self.assertEqual(first_count, second_count)

    def test_should_allow_clearing_the_note(self) -> None:
        self.service.set_em_note(
            actor=self.actor, sprint=self.sprint, note='Filled in.',
        )
        updated = self.service.set_em_note(
            actor=self.actor, sprint=self.sprint, note='',
        )
        self.assertEqual(updated.em_note, '')


class SetSprintFocusTests(TestCase):
    def setUp(self) -> None:
        self.user = seed_user()
        self.project = seed_project(self.user)
        self.sprint = seed_sprint(self.project)
        self.actor = actor_for(self.user, agent_slug='adaeze')
        self.service = SprintService()

    def test_should_persist_focus_with_agent_attribution(self) -> None:
        updated = self.service.set_focus_competency(
            actor=self.actor, sprint=self.sprint,
            competency_slug='technical_depth',
        )
        self.assertEqual(updated.focus_competency_slug, 'technical_depth')
        self.assertEqual(updated.focus_set_by_agent, 'adaeze')
        self.assertIsNotNone(updated.focus_set_at)

    def test_should_record_audit_event(self) -> None:
        self.service.set_focus_competency(
            actor=self.actor, sprint=self.sprint,
            competency_slug='technical_depth',
        )
        events = SprintEvent.objects.filter(
            sprint=self.sprint, action=SprintEventAction.FOCUS_SET,
        )
        self.assertEqual(events.count(), 1)
        self.assertEqual(events[0].payload['from'], '')
        self.assertEqual(events[0].payload['to'], 'technical_depth')

    def test_should_reject_human_actor(self) -> None:
        from apps.sprints.services.actor import HumanActorRejected

        human = actor_for(self.user)
        with self.assertRaises(HumanActorRejected):
            self.service.set_focus_competency(
                actor=human, sprint=self.sprint,
                competency_slug='technical_depth',
            )

    def test_should_allow_clearing_the_focus(self) -> None:
        self.service.set_focus_competency(
            actor=self.actor, sprint=self.sprint,
            competency_slug='technical_depth',
        )
        updated = self.service.set_focus_competency(
            actor=self.actor, sprint=self.sprint, competency_slug='',
        )
        self.assertEqual(updated.focus_competency_slug, '')

    def test_should_noop_when_focus_unchanged(self) -> None:
        self.service.set_focus_competency(
            actor=self.actor, sprint=self.sprint,
            competency_slug='technical_depth',
        )
        first_count = SprintEvent.objects.filter(
            sprint=self.sprint, action=SprintEventAction.FOCUS_SET,
        ).count()
        self.service.set_focus_competency(
            actor=self.actor, sprint=self.sprint,
            competency_slug='technical_depth',
        )
        second_count = SprintEvent.objects.filter(
            sprint=self.sprint, action=SprintEventAction.FOCUS_SET,
        ).count()
        self.assertEqual(first_count, second_count)
