"""Backfill `Task.domain` for legacy rows via the keyword heuristic
the old `TaskDomainRouter` used.

Going forward, the planner sets `domain` authoritatively at draft
creation (via `draft_sprint_tasks` / `create_task`). For rows that
existed before this migration, we run the same keyword heuristic
the router used to use — that way legacy tasks keep landing on
the same enricher voice they would have today, with no observable
behaviour change on the back-catalogue.

The heuristic is intentionally inlined here rather than imported
from `apps.ai.enrichment.router`: data migrations should be
self-contained so they keep working if the source code moves or
the keyword set is later tightened. Idempotent — re-running this
migration is a no-op because `domain != GENERIC` rows are skipped.
"""

from __future__ import annotations

from django.db import migrations


# Mirrors `TaskDomainRouter._HEURISTICS` at the time this migration
# was authored. Order matters — the first matching domain wins.
_HEURISTICS: tuple[tuple[str, tuple[str, ...]], ...] = (
    (
        'design',
        ('mockup', 'wireframe', 'figma', 'redesign', 'visual', 'illustration'),
    ),
    (
        'devops',
        (
            'deploy', 'pipeline', 'ci ', 'ci/', 'docker', 'kubernetes',
            'k8s', 'terraform', 'infra', 'iam ', 'env var', 'secrets',
            'observability', 'metrics', 'logging', 'alerts',
        ),
    ),
    (
        'qa',
        (
            'test ', 'tests ', 'qa ', 'e2e', 'integration test',
            'unit test', 'regression', 'coverage',
        ),
    ),
    (
        'frontend',
        (
            'ui', 'ux', 'page', 'screen', 'component', 'button',
            'modal', 'form', 'react', 'chakra', 'tailwind', 'css',
            'a11y', 'accessibility', 'responsive',
        ),
    ),
    (
        'backend',
        (
            'api', 'endpoint', 'serializer', 'viewset', 'queryset',
            'migration', 'model field', 'celery', 'task queue',
            'webhook', 'permission', 'sql', 'postgres', 'database',
        ),
    ),
)


def _heuristic_domain(title: str, description: str) -> str:
    haystack = f'{title or ""} {description or ""}'.lower()
    for domain, keywords in _HEURISTICS:
        if any(keyword in haystack for keyword in keywords):
            return domain
    return 'generic'


def backfill(apps, schema_editor):
    Task = apps.get_model('sprints', 'Task')
    # Only touch rows that still hold the default 'generic'. A row
    # that's already non-generic was either touched by code that
    # set it correctly, or this migration ran before and assigned
    # it — leave it alone either way.
    for task in Task.objects.filter(domain='generic').iterator():
        guessed = _heuristic_domain(task.title or '', task.description or '')
        if guessed == 'generic':
            continue
        task.domain = guessed
        task.save(update_fields=['domain'])


def reverse_noop(apps, schema_editor):
    """No reverse — the heuristic guess is a strict superset of
    information the row started with, and forcing every row back
    to 'generic' on rollback would silently change behaviour for
    rows that were never run through the heuristic in the first
    place. Reverting this migration is intentionally a no-op."""
    return


class Migration(migrations.Migration):
    dependencies = [
        ('sprints', '0017_task_domain_task_secondary_domains'),
    ]
    operations = [
        migrations.RunPython(backfill, reverse_noop),
    ]
