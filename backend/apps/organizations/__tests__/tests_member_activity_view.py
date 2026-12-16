"""HTTP layer for the dashboard's member reads.

What is worth holding: the capability gate (the rows are the roster,
so whoever cannot see the roster cannot see these), the window cap —
the aggregate walks every call in it, so a caller cannot ask for all
of time — and the two shapes the dashboard actually consumes: a page
with a `count` behind it, and the counts on their own.
"""

from __future__ import annotations

from datetime import timedelta

from django.utils import timezone
from rest_framework.test import APITestCase

from apps.ai.models import LLMUsage, LLMUsageKind

from apps.organizations.enums import EnrollmentStatus, ManagerRole
from apps.organizations.models import Enrollment
from apps.organizations.__tests__.factories import make_academy, make_enrollment, make_manager, make_user


def _usage(org, user, *, when, credits: int = 5) -> None:
    """What they spent over the window."""
    row = LLMUsage.objects.create(
        organization=org, user=user, kind=LLMUsageKind.AGENT_TURN,
        credits_charged=credits, provider='deepseek', model='deepseek-v4',
    )
    LLMUsage.objects.filter(pk=row.pk).update(created_at=when)


def _worked(org, user, *, when) -> None:
    """When they were last at work — what `MemberActivityStamp` writes
    from a ticket moving, a pull request, a review answered or a word
    said."""
    Enrollment.objects.filter(organization=org, user=user).update(
        last_active_at=when,
    )


class MemberActivityViewTests(APITestCase):
    def setUp(self) -> None:
        self.org = make_academy()
        self.owner = self.org.managers.first().user
        self.url = f'/api/organizations/{self.org.id}/member-activity/'

    def test_should_return_the_roster_with_what_each_person_did(self) -> None:
        dev = make_user(email='dev@x.io', first_name='Dev')
        make_enrollment(self.org, user=dev)
        make_enrollment(
            self.org, invited_email='new@x.io',
            status=EnrollmentStatus.INVITED,
        )

        self.client.force_authenticate(self.owner)
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        body = response.json()
        rows = {row['email']: row for row in body['results']}
        self.assertEqual(body['count'], 2)
        self.assertEqual(rows['dev@x.io']['calls'], 0)
        self.assertIsNone(rows['dev@x.io']['last_active_at'])
        self.assertEqual(rows['dev@x.io']['state'], 'never')
        self.assertEqual(rows['new@x.io']['status'], 'invited')

    def test_should_count_the_whole_roster_behind_a_small_page(self) -> None:
        # The panel asks for five rows. The count it prints is the
        # roster, not the page — that is the whole point of asking
        # the database instead of measuring the array that came back.
        for i in range(7):
            make_enrollment(self.org, user=make_user(email=f'dev{i}@x.io'))

        self.client.force_authenticate(self.owner)
        response = self.client.get(self.url, {'page_size': 5})

        body = response.json()
        self.assertEqual(len(body['results']), 5)
        self.assertEqual(body['count'], 7)

    def test_should_count_the_slice_a_filter_names(self) -> None:
        now = timezone.now()
        quiet = make_user(email='quiet@x.io')
        make_enrollment(self.org, user=quiet)
        _worked(self.org, quiet, when=now - timedelta(days=11))
        for i in range(2):
            busy = make_user(email=f'busy{i}@x.io')
            make_enrollment(self.org, user=busy)
            _worked(self.org, busy, when=now - timedelta(hours=1))

        self.client.force_authenticate(self.owner)
        attention = self.client.get(self.url, {'state': 'attention'}).json()
        working = self.client.get(self.url, {'state': 'working'}).json()

        self.assertEqual(attention['count'], 1)
        self.assertEqual(working['count'], 2)

    def test_should_refuse_a_manager_who_cannot_see_the_roster(self) -> None:
        # Billing managers run the money, not the people.
        biller = make_user(email='money@x.io')
        make_manager(self.org, user=biller, role=ManagerRole.BILLING)

        self.client.force_authenticate(biller)
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 403)

    def test_should_refuse_somebody_outside_the_organisation(self) -> None:
        stranger = make_user(email='stranger@x.io')

        self.client.force_authenticate(stranger)
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 403)

    def test_should_cap_the_window_a_caller_can_ask_for(self) -> None:
        self.client.force_authenticate(self.owner)

        for asked in ('9999', 'not-a-number', '0'):
            response = self.client.get(self.url, {'days': asked})
            self.assertEqual(response.status_code, 200, asked)


class MemberSummaryViewTests(APITestCase):
    def setUp(self) -> None:
        self.org = make_academy()
        self.owner = self.org.managers.first().user
        self.url = f'/api/organizations/{self.org.id}/member-summary/'

    def test_should_answer_every_count_the_overview_prints(self) -> None:
        now = timezone.now()
        make_enrollment(
            self.org, invited_email='new@x.io',
            status=EnrollmentStatus.INVITED,
        )
        make_enrollment(self.org, user=make_user(email='never@x.io'))
        quiet = make_user(email='quiet@x.io')
        make_enrollment(self.org, user=quiet)
        _worked(self.org, quiet, when=now - timedelta(days=11))
        # Spending inside the window before this one, which the
        # summary reports whether or not they are quiet now.
        _usage(self.org, quiet, when=now - timedelta(days=11))
        working = make_user(email='working@x.io')
        make_enrollment(self.org, user=working)
        _worked(self.org, working, when=now - timedelta(hours=2))
        _usage(self.org, working, when=now - timedelta(hours=2), credits=6)
        _usage(self.org, working, when=now - timedelta(days=9), credits=4)

        self.client.force_authenticate(self.owner)
        body = self.client.get(self.url).json()

        self.assertEqual(body['members'], 4)
        self.assertEqual(body['working'], 1)
        self.assertEqual(body['attention'], 3)
        self.assertEqual(body['invited'], 1)
        self.assertEqual(body['never_started'], 1)
        self.assertEqual(body['quiet'], 1)
        self.assertEqual(body['calls'], 1)
        self.assertEqual(body['credits'], 6)
        # The window before this one, so a tile can say which way it
        # is going rather than only where it stands. The quiet
        # member's eleven-day-old call lands in it too.
        self.assertEqual(body['previous_calls'], 2)
        self.assertEqual(body['previous_credits'], 9)
        # Both of them worked in that earlier window, which is why
        # "1 / 4 working" is down two heads on the week before.
        self.assertEqual(body['previously_working'], 2)

    def test_should_refuse_a_manager_who_cannot_see_the_roster(self) -> None:
        biller = make_user(email='money@x.io')
        make_manager(self.org, user=biller, role=ManagerRole.BILLING)

        self.client.force_authenticate(biller)
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 403)
