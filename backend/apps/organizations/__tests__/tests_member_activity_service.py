"""`MemberActivityService` — the roster as a queryset the database
pages, filters and counts.

What is worth holding: the two different clocks (`calls` counts the
window's spend, `last_active_at` is when they last did something and
is not windowed at all, because "quiet for eleven days" is the answer
a manager needs from a seven-day window), the state each row is in —
decided in SQL, so a filter and a count cannot disagree with the rows
— and an order stable enough to page.
"""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from apps.ai.models import LLMUsage, LLMUsageKind
from apps.projects.models import Archetype, Project, SetupPath, Specialization

from apps.organizations.enums import EnrollmentStatus, ManagerRole, OrganizationKind
from apps.organizations.models import Enrollment
from apps.organizations.services import MemberActivityService, MemberProjectsService, OrganizationService, TeamRoles
from apps.organizations.__tests__.factories import make_academy, make_enrollment, make_manager, make_user


def _project(user, org, *, name: str = 'Atlas', level: int = 2) -> Project:
    return Project.objects.create(
        user=user, name=name, level=level,
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
        organization=org,
    )


def _usage(org, user, *, when, credits: int = 5) -> None:
    """What they spent. Says nothing about whether they were working:
    the nightly summary spends on their behalf while they sleep."""
    row = LLMUsage.objects.create(
        organization=org, user=user, kind=LLMUsageKind.AGENT_TURN,
        credits_charged=credits, provider='deepseek', model='deepseek-v4',
    )
    LLMUsage.objects.filter(pk=row.pk).update(created_at=when)


def _worked(org, user, *, when) -> None:
    """What `MemberActivityStamp` writes when they move a ticket, push
    to a pull request, answer a review or say something."""
    Enrollment.objects.filter(organization=org, user=user).update(
        last_active_at=when,
    )


class MemberActivityServiceTests(TestCase):
    def setUp(self) -> None:
        self.org = make_academy()
        self.svc = MemberActivityService()

    def _roster(self, **kwargs):
        return list(self.svc.roster(org_id=self.org.id, **kwargs))

    def _row_for(self, email: str):
        return next(r for r in self._roster() if r.user.email == email)

    def test_should_carry_the_window_and_the_last_seen_separately(self) -> None:
        # Two clocks with different jobs. Spend is what the window
        # cost; the watermark is when they were last at work, and a
        # seven-day window cannot say "quiet for eleven days".
        now = timezone.now()
        dev = make_user(email='dev@x.io')
        make_enrollment(self.org, user=dev)
        _usage(self.org, dev, when=now - timedelta(days=2), credits=7)
        _usage(self.org, dev, when=now - timedelta(days=40), credits=9)
        _worked(self.org, dev, when=now - timedelta(days=11))

        row = self._row_for('dev@x.io')

        self.assertEqual(row.calls, 1)
        self.assertEqual(row.credits, 7)
        self.assertAlmostEqual(
            row.last_active_at, now - timedelta(days=11),
            delta=timedelta(seconds=5),
        )

    def test_should_not_call_a_quiet_member_busy_for_spending(self) -> None:
        # The bug this replaced: the EM summarises anyone holding an
        # open ticket every night and bills the call to them, so a
        # fortnight of silence read as somebody hard at work.
        now = timezone.now()
        dev = make_user(email='asleep@x.io')
        make_enrollment(self.org, user=dev)
        _usage(self.org, dev, when=now - timedelta(hours=6))
        _worked(self.org, dev, when=now - timedelta(days=14))

        self.assertEqual(self._row_for('asleep@x.io').state, 'quiet')

    def test_should_count_the_window_before_this_one_separately(self) -> None:
        now = timezone.now()
        dev = make_user(email='dev@x.io')
        make_enrollment(self.org, user=dev)
        _usage(self.org, dev, when=now - timedelta(days=1), credits=3)
        _usage(self.org, dev, when=now - timedelta(days=9), credits=4)

        row = self._row_for('dev@x.io')

        self.assertEqual((row.calls, row.credits), (1, 3))
        self.assertEqual((row.previous_calls, row.previous_credits), (1, 4))

    def test_should_say_nothing_rather_than_zero_for_somebody_never_seen(
        self,
    ) -> None:
        make_enrollment(self.org, user=make_user(email='new@x.io'))

        row = self._row_for('new@x.io')

        self.assertIsNone(row.last_active_at)
        self.assertEqual(row.calls, 0)

    def test_should_carry_the_org_projects_and_the_level_on_them(self) -> None:
        dev = make_user(email='dev@x.io')
        make_enrollment(self.org, user=dev)
        _project(dev, self.org, level=3)

        rows = MemberProjectsService().attach(
            org_id=self.org.id, rows=self._roster(),
        )
        row = next(r for r in rows if r.user.email == 'dev@x.io')

        self.assertEqual([p.name for p in row.projects], ['Atlas'])
        self.assertEqual(row.level, 3)

    def test_should_leave_out_somebody_who_manages_even_when_enrolled(
        self,
    ) -> None:
        # An owner who enrolled themselves is still the owner. This
        # page measures whose week the organisation is paying for.
        both = make_user(email='both@x.io', first_name='Both')
        make_manager(self.org, user=both, role=ManagerRole.INSTRUCTOR)
        make_enrollment(self.org, user=both)
        make_enrollment(self.org, user=make_user(email='dev@x.io'))

        emails = [r.user.email for r in self._roster()]

        self.assertEqual(emails, ['dev@x.io'])

    def test_should_list_a_team_workspaces_owner_and_admins_as_members(self) -> None:
        owner = make_user(email='owner@forge.dev')
        team = OrganizationService().create_workspace(
            owner=owner, kind=OrganizationKind.TEAM, name='Forge', billing_email='pay@forge.dev',
        )
        admin = make_user(email='admin@forge.dev')
        TeamRoles().change(member=TeamRoles().enrol(team, admin), role='admin', actor=owner)

        emails = sorted(r.user.email for r in MemberActivityService().roster(org_id=team.pk))

        self.assertEqual(emails, ['admin@forge.dev', 'owner@forge.dev'])

    def test_should_leave_out_somebody_who_was_removed(self) -> None:
        gone = make_user(email='gone@x.io')
        make_enrollment(self.org, user=gone, status=EnrollmentStatus.REMOVED)

        self.assertEqual(self._roster(), [])

    def test_should_say_what_state_each_row_is_in(self) -> None:
        now = timezone.now()
        invited = make_user(email='invited@x.io')
        make_enrollment(
            self.org, user=invited, status=EnrollmentStatus.INVITED,
        )
        never = make_user(email='never@x.io')
        make_enrollment(self.org, user=never)
        quiet = make_user(email='quiet@x.io')
        make_enrollment(self.org, user=quiet)
        _worked(self.org, quiet, when=now - timedelta(days=11))
        working = make_user(email='working@x.io')
        make_enrollment(self.org, user=working)
        _worked(self.org, working, when=now - timedelta(hours=2))

        states = {r.user.email: r.state for r in self._roster()}

        self.assertEqual(states['invited@x.io'], 'invited')
        self.assertEqual(states['never@x.io'], 'never')
        self.assertEqual(states['quiet@x.io'], 'quiet')
        self.assertEqual(states['working@x.io'], 'working')

    def test_should_put_whoever_needs_looking_at_first(self) -> None:
        now = timezone.now()
        invited = make_user(email='invited@x.io')
        make_enrollment(
            self.org, user=invited, status=EnrollmentStatus.INVITED,
        )
        never = make_user(email='never@x.io')
        make_enrollment(self.org, user=never)
        working = make_user(email='working@x.io')
        make_enrollment(self.org, user=working)
        _worked(self.org, working, when=now - timedelta(hours=2))

        order = [r.user.email for r in self._roster()]

        self.assertEqual(
            order, ['invited@x.io', 'never@x.io', 'working@x.io'],
        )

    def test_should_narrow_to_the_slice_a_filter_names(self) -> None:
        now = timezone.now()
        quiet = make_user(email='quiet@x.io')
        make_enrollment(self.org, user=quiet)
        _worked(self.org, quiet, when=now - timedelta(days=11))
        working = make_user(email='working@x.io')
        make_enrollment(self.org, user=working)
        _worked(self.org, working, when=now - timedelta(hours=2))

        attention = [r.user.email for r in self._roster(state='attention')]
        busy = [r.user.email for r in self._roster(state='working')]

        self.assertEqual(attention, ['quiet@x.io'])
        self.assertEqual(busy, ['working@x.io'])

    def test_should_order_stably_enough_to_page(self) -> None:
        # Four rows that tie on everything the ordering looks at. A
        # page boundary in an unstable order drops rows and repeats
        # others, which is the bug you only see in production.
        for i in range(4):
            make_enrollment(self.org, user=make_user(email=f'dev{i}@x.io'))

        first = [r.id for r in self._roster()]
        again = [r.id for r in self._roster()]

        self.assertEqual(first, again)
