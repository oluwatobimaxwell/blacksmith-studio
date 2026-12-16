"""Usage-history read model — `UsageHistoryService` bucketing/breakdown
/pagination and the org-scoped endpoint (perms + query validation)."""

from __future__ import annotations

from datetime import date, datetime, timedelta

from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.ai.models import LLMUsage, LLMUsageKind

from apps.billing.services.usage.usage_history_query import UsageHistoryQuery
from apps.billing.services.usage.usage_history_service import UsageHistoryService
from apps.billing.__tests__.factories import make_academy_subject, make_user


def _at(y: int, m: int, d: int) -> datetime:
    # Noon, timezone-aware — keeps `__date` stable across the test tz.
    return timezone.make_aware(datetime(y, m, d, 12, 0))


def _usage(
    org,
    *,
    on: datetime,
    kind: str = LLMUsageKind.AGENT_TURN,
    credits: int = 3,
    cost: int = 0,
    user=None,
    project=None,
    tokens: tuple[int, int, int, int] = (0, 0, 0, 0),
) -> LLMUsage:
    row = LLMUsage.objects.create(
        organization=org,
        kind=kind,
        credits_charged=credits,
        provider='deepseek',
        model='deepseek-v4-flash',
        provider_cost_usd_micros=cost,
        user=user,
        project=project,
        input_tokens=tokens[0],
        output_tokens=tokens[1],
        cached_input_tokens=tokens[2],
        cache_creation_input_tokens=tokens[3],
    )
    # created_at is auto_now_add — override it after insert.
    LLMUsage.objects.filter(pk=row.pk).update(created_at=on)
    return row


@override_settings(BILLING_ENABLED=True)
class UsageHistoryServiceTests(TestCase):
    def setUp(self) -> None:
        self.org = make_academy_subject().organization
        self.svc = UsageHistoryService()

    def _query(self, **kw) -> UsageHistoryQuery:
        base = {
            'organization_id': str(self.org.id),
            'date_from': date(2026, 6, 1),
            'date_to': date(2026, 6, 30),
        }
        base.update(kw)
        return UsageHistoryQuery(**base)

    def test_should_total_credits_and_events(self) -> None:
        _usage(self.org, on=_at(2026, 6, 5), credits=3)
        _usage(self.org, on=_at(2026, 6, 6), credits=7)
        result = self.svc.build(self._query())
        self.assertEqual(result['totals']['credits'], 10)
        self.assertEqual(result['totals']['events'], 2)
        # COGS must never appear in the customer-facing payload.
        self.assertNotIn('cost_usd_micros', result['totals'])

    def test_should_break_down_by_kind_sorted_by_credits(self) -> None:
        _usage(self.org, on=_at(2026, 6, 5), kind=LLMUsageKind.AGENT_TURN, credits=3)
        _usage(self.org, on=_at(2026, 6, 6), kind=LLMUsageKind.AGENT_TURN, credits=3)
        _usage(
            self.org, on=_at(2026, 6, 7),
            kind=LLMUsageKind.VOICE_SETTLEMENT, credits=100,
        )
        by_kind = self.svc.build(self._query())['by_kind']
        self.assertEqual(by_kind[0]['kind'], LLMUsageKind.VOICE_SETTLEMENT)
        self.assertEqual(by_kind[0]['label'], 'Voice settlement')
        self.assertEqual(by_kind[0]['credits'], 100)
        agent = next(r for r in by_kind if r['kind'] == LLMUsageKind.AGENT_TURN)
        self.assertEqual(agent['credits'], 6)
        self.assertEqual(agent['events'], 2)

    def test_should_break_down_by_member_sorted_by_credits(self) -> None:
        ada = make_user(email='ada@x.io', first_name='Ada')
        ben = make_user(email='ben@x.io', first_name='Ben')
        _usage(self.org, on=_at(2026, 6, 5), user=ada, credits=10)
        _usage(self.org, on=_at(2026, 6, 6), user=ada, credits=5)
        _usage(self.org, on=_at(2026, 6, 7), user=ben, credits=3)
        by_member = self.svc.build(self._query())['by_member']
        self.assertEqual(by_member[0]['name'], 'Ada')
        self.assertEqual(by_member[0]['credits'], 15)
        self.assertEqual(by_member[0]['events'], 2)
        self.assertEqual(by_member[1]['name'], 'Ben')

    def test_should_build_daily_series_with_zero_filled_gaps(self) -> None:
        _usage(self.org, on=_at(2026, 6, 10), credits=5)
        _usage(self.org, on=_at(2026, 6, 12), credits=8)
        series = self.svc.build(
            self._query(date_from=date(2026, 6, 10), date_to=date(2026, 6, 14)),
        )['series']
        # One point per day across the 5-day span, ascending.
        self.assertEqual([p['bucket'] for p in series], [
            date(2026, 6, 10), date(2026, 6, 11), date(2026, 6, 12),
            date(2026, 6, 13), date(2026, 6, 14),
        ])
        self.assertEqual([p['credits'] for p in series], [5, 0, 8, 0, 0])

    def test_should_filter_by_kind(self) -> None:
        _usage(self.org, on=_at(2026, 6, 5), kind=LLMUsageKind.AGENT_TURN, credits=3)
        _usage(
            self.org, on=_at(2026, 6, 6),
            kind=LLMUsageKind.VOICE_SETTLEMENT, credits=100,
        )
        result = self.svc.build(self._query(kind=LLMUsageKind.VOICE_SETTLEMENT))
        self.assertEqual(result['totals']['events'], 1)
        self.assertEqual(result['totals']['credits'], 100)

    def test_should_paginate_events_newest_first(self) -> None:
        for day in range(1, 6):  # 5 rows, 6/1 … 6/5
            _usage(self.org, on=_at(2026, 6, day), credits=day)
        page1 = self.svc.build(self._query(limit=2, offset=0))
        self.assertEqual(len(page1['events']), 2)
        self.assertTrue(page1['has_more'])
        # Newest first — 6/5 (credits 5) leads.
        self.assertEqual(page1['events'][0]['credits_charged'], 5)
        last = self.svc.build(self._query(limit=2, offset=4))
        self.assertEqual(len(last['events']), 1)
        self.assertFalse(last['has_more'])

    def test_should_carry_what_the_call_spent(self) -> None:
        # The row shows credits; opening it asks what they were spent
        # on. Neither our COGS nor which vendor ran it is part of
        # that answer.
        _usage(
            self.org, on=_at(2026, 6, 5), credits=4,
            cost=91_000, tokens=(1200, 340, 800, 64),
        )
        event = self.svc.build(self._query())['events'][0]
        self.assertEqual(event['input_tokens'], 1200)
        self.assertEqual(event['output_tokens'], 340)
        self.assertEqual(event['cached_input_tokens'], 800)
        self.assertEqual(event['cache_creation_input_tokens'], 64)
        self.assertNotIn('provider_cost_usd_micros', event)
        self.assertNotIn('model', event)

    def test_should_expose_member_and_project_names(self) -> None:
        from apps.projects.models import (
            Archetype,
            Project,
            SetupPath,
            Specialization,
        )

        user = make_user(email='dev@x.io', first_name='Dev')
        project = Project.objects.create(
            user=user, name='Apollo', organization=self.org,
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        _usage(self.org, on=_at(2026, 6, 5), user=user, project=project)
        event = self.svc.build(self._query())['events'][0]
        self.assertEqual(event['project_name'], 'Apollo')
        self.assertEqual(event['member_name'], 'Dev')

    def test_should_attribute_rows_via_project_when_org_fk_null(self) -> None:
        # Older rows never got the denormalized organization FK — they
        # must still surface through their project's org.
        from apps.projects.models import (
            Archetype,
            Project,
            SetupPath,
            Specialization,
        )

        user = make_user(email='pf@x.io', first_name='Pf')
        project = Project.objects.create(
            user=user, name='Beacon', organization=self.org,
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        row = LLMUsage.objects.create(
            organization=None, project=project, user=user,
            kind=LLMUsageKind.AGENT_TURN, credits_charged=9,
            provider='deepseek', model='deepseek-v4-flash',
        )
        LLMUsage.objects.filter(pk=row.pk).update(created_at=_at(2026, 6, 5))

        result = self.svc.build(self._query())
        self.assertEqual(result['totals']['events'], 1)
        self.assertEqual(result['totals']['credits'], 9)
        self.assertEqual(result['events'][0]['project_name'], 'Beacon')

    def test_should_treat_null_credits_as_zero(self) -> None:
        _usage(self.org, on=_at(2026, 6, 5), credits=None)
        result = self.svc.build(self._query())
        self.assertEqual(result['totals']['credits'], 0)
        self.assertEqual(result['events'][0]['credits_charged'], 0)


@override_settings(BILLING_ENABLED=True)
class UsageHistoryEndpointTests(APITestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@a.io')
        self.org = make_academy_subject(owner=self.owner).organization
        self.client.force_authenticate(self.owner)

    def _url(self, query: str = '') -> str:
        return f'/api/billing/academy/{self.org.id}/usage-history/{query}'

    def test_should_return_history_for_a_billing_manager(self) -> None:
        _usage(self.org, on=timezone.now(), credits=4)
        resp = self.client.get(self._url())
        self.assertEqual(resp.status_code, 200)
        body = resp.json()
        for key in ('series', 'by_kind', 'totals', 'events', 'granularity'):
            self.assertIn(key, body)
        self.assertEqual(body['totals']['credits'], 4)

    def test_should_forbid_a_non_manager(self) -> None:
        self.client.force_authenticate(make_user(email='nobody@x.io'))
        self.assertEqual(self.client.get(self._url()).status_code, 403)

    def test_should_reject_an_inverted_date_range(self) -> None:
        resp = self.client.get(
            self._url('?date_from=2026-06-30&date_to=2026-06-01'),
        )
        self.assertEqual(resp.status_code, 400)

    def test_should_reject_a_span_over_the_ceiling(self) -> None:
        resp = self.client.get(
            self._url('?date_from=2025-01-01&date_to=2026-06-30'),
        )
        self.assertEqual(resp.status_code, 400)

    def test_should_default_to_a_trailing_window(self) -> None:
        body = self.client.get(self._url()).json()
        span = date.fromisoformat(body['date_to']) - date.fromisoformat(
            body['date_from'],
        )
        self.assertEqual(span, timedelta(days=29))
