"""The morning digest — one email per teammate, replacing the four
separate 07:00–08:15 sends.

`morning_digest_tick` fires hourly and, like the standups pipeline it
grew out of, only processes the orgs whose LOCAL clock reads the
delivery hour — a global fleet drains across 24 waves instead of one
spike, and everyone gets the digest in their own morning rather than at
a fixed UTC hour. Nothing goes out on the org's Saturday or Sunday.

Deliberately NOT gated on `STANDUPS_ENABLED`: the digest carries unread
DMs, unread docs, overdue sprints and unclaimed work as well as the
standups roll-up, and those handlers no longer ship their own emails.
Gating the whole send on standups would silently drop them. When
standups is off the roll-up section is simply empty.
"""

from __future__ import annotations

import logging
from datetime import date

from celery import shared_task
from django.conf import settings
from django.utils import timezone

logger = logging.getLogger(__name__)


@shared_task(name='notifications.morning_digest_tick', ignore_result=True)
def morning_digest_tick() -> dict[str, int | str]:
    from apps.standups.services import StandupScheduler

    now = timezone.now()
    scheduler = StandupScheduler()
    orgs = scheduler.due_organizations(
        now=now, target_hour=settings.STANDUPS_DELIVERY_HOUR,
    )
    dispatched = 0
    for org in orgs.iterator():
        # Nobody needs the workspace's news on their weekend.
        if scheduler.is_weekend(org=org, now=now):
            continue
        covered = scheduler.covered_day(org=org, now=now)
        deliver_org_morning_digest.delay(str(org.id), covered.isoformat())
        dispatched += 1
    return {'orgs_dispatched': dispatched}


@shared_task(
    name='notifications.deliver_org_morning_digest', ignore_result=True,
)
def deliver_org_morning_digest(
    org_id: str, summary_date_iso: str,
) -> dict[str, int | str]:
    """One org's digests for the local day that just ended.

    Recipients are every active member of the org's active projects,
    not just managers — the roll-up is what makes the workspace feel
    staffed, so the whole team sees it.

    Dedupe keys embed the org id (`<org_id>:<date>`) so someone in two
    orgs gets one digest per org rather than one being swallowed by the
    other's dedupe.
    """
    from apps.organizations.models import Organization

    from apps.notifications.enums import NotificationEvent
    from apps.notifications.services import MorningDigestService, NotificationDispatcher

    org = Organization.objects.active().filter(pk=org_id).first()
    if org is None:
        return {'status': 'missing_org'}

    summary_date = date.fromisoformat(summary_date_iso)
    subject_id = f'{org_id}:{summary_date_iso}'
    digests = MorningDigestService()
    dispatcher = NotificationDispatcher()
    org_sections = digests.org_sections(
        organization=org, summary_date=summary_date,
    )

    # Identical for every recipient — the per-recipient part of the
    # digest is the DM/doc/prompt sections, not the roll-up.
    team_context = {
        'date': org_sections['date'],
        'org_id': org_sections['org_id'],
        'org_name': org_sections['org_name'],
        'developer_count': org_sections['developer_count'],
        'rows': org_sections['team_rows'],
        'site_url': org_sections['site_url'],
        'team_projects_url': org_sections['team_projects_url'],
    }

    sent = 0
    quiet = 0
    for recipient in digests.recipients_for(org):
        try:
            context = digests.context_for(
                user=recipient,
                organization=org,
                org_sections=org_sections,
            )
        except Exception:
            logger.exception(
                'morning digest build failed for user %s in org %s',
                recipient.pk, org_id,
            )
            continue

        # Nothing in any section — stay quiet rather than ship an
        # empty digest.
        if context is None:
            quiet += 1
            continue

        if org_sections['team_rows']:
            dispatcher.dispatch(
                user=recipient,
                event=NotificationEvent.TEAM_ACTIVITY_DIGEST,
                subject_id=subject_id,
                context=team_context,
            )

        dispatcher.dispatch(
            user=recipient,
            event=NotificationEvent.MORNING_DIGEST,
            subject_id=subject_id,
            context=context,
        )
        sent += 1

    return {'org': org_id, 'digests_sent': sent, 'skipped_quiet': quiet}
