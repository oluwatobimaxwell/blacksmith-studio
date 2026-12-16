"""Backfill `LLMUsage` attribution for the billing Usage page.

Older usage rows predate two write-path additions:
  * `organization` — the denormalized paying-org FK, and
  * `credits_charged` — the token-derived credit figure.

Both are recomputable from data already on the row, so this command
repairs history in place:
  1. `organization`  ← the row's `project.organization`, else the
     conversation's project's org, else the caller's own workspace
     (the last one matching `BillingSubjectService.for_project`, which
     is the wallet a project-less call was actually charged to).
  2. `credits_charged` ← recomputed from the token columns via the
     model's own credit formula (chat/embedding only; voice rows can't
     be recomputed from the combined token columns and are left as-is).

Idempotent — only null columns are touched, so re-running is a no-op.
Rows on models missing from the catalog (e.g. local embedding models)
are skipped and stay null, which the Usage page reads as zero credits.

Usage:
  python manage.py backfill_llm_usage_attribution --dry-run
  python manage.py backfill_llm_usage_attribution
"""

from __future__ import annotations

from django.core.management.base import BaseCommand
from django.db import transaction
from django.db.models import OuterRef, Subquery


class Command(BaseCommand):
    help = 'Backfill LLMUsage.organization (from project) and credits_charged (from tokens).'

    def add_arguments(self, parser) -> None:
        parser.add_argument(
            '--dry-run', action='store_true',
            help='Report what would change without writing.',
        )
        parser.add_argument(
            '--batch', type=int, default=500,
            help='Rows per bulk_update page (default 500).',
        )

    def handle(self, *args, **options) -> None:
        from apps.ai.models import LLMUsage, LLMUsageKind
        from apps.organizations.models import Organization
        from apps.projects.models import Project

        dry = options['dry_run']
        batch_size = options['batch']

        # 1 ── organization ← project.organization ────────────────────
        by_project = LLMUsage.objects.filter(
            organization__isnull=True,
            project__organization__isnull=False,
        )
        by_project_count = by_project.count()
        if not dry and by_project_count:
            with transaction.atomic():
                by_project.update(
                    organization=Subquery(
                        Project.objects.filter(pk=OuterRef('project_id'))
                        .values('organization_id')[:1],
                    ),
                )

        # …then the conversation's project, for project-less rows (voice
        # settlements, embeddings) that still ran inside an owned thread.
        by_convo = LLMUsage.objects.filter(
            organization__isnull=True,
            project__isnull=True,
            conversation__project__organization__isnull=False,
        )
        by_convo_count = by_convo.count()
        if not dry and by_convo_count:
            with transaction.atomic():
                by_convo.update(
                    organization=Subquery(
                        LLMUsage.objects.filter(pk=OuterRef('pk'))
                        .values('conversation__project__organization_id')[:1],
                    ),
                )
        # …then the caller's own workspace, for rows with no project
        # and no thread. These are the ones the write path used to
        # leave null while the meter charged the user's personal org,
        # so they were paid for and shown against nobody.
        by_user = LLMUsage.objects.filter(
            organization__isnull=True,
            project__isnull=True,
            conversation__isnull=True,
            user__isnull=False,
        )
        by_user_count = by_user.count()
        if not dry and by_user_count:
            with transaction.atomic():
                by_user.update(
                    organization=Subquery(
                        # Same pick as `DefaultOrganizationService
                        # .find_for`, which takes `.first()` under
                        # `Organization.Meta.ordering = ['-created_at']`.
                        # Ordering explicitly so this keeps agreeing
                        # with the meter if that Meta ever changes.
                        Organization.objects
                        .filter(created_by=OuterRef('user_id'))
                        .order_by('-created_at')
                        .values('id')[:1],
                    ),
                )
        self.stdout.write(
            f'organization: {by_project_count} via project, '
            f'{by_convo_count} via conversation, '
            f'{by_user_count} via the caller\'s workspace',
        )

        # 2 ── credits_charged ← recompute from tokens ────────────────
        cred_gap = LLMUsage.objects.filter(credits_charged__isnull=True).exclude(
            kind=LLMUsageKind.VOICE_SETTLEMENT,
        )
        updated = 0
        skipped = 0
        pending: list[LLMUsage] = []
        for row in cred_gap.iterator(chunk_size=batch_size):
            credits = self._chat_credits(row)
            if credits is None:
                skipped += 1
                continue
            row.credits_charged = credits
            pending.append(row)
            if len(pending) >= batch_size:
                updated += self._flush(pending, dry)
                pending = []
        updated += self._flush(pending, dry)

        self.stdout.write(
            f'credits: {updated} rows recomputed, '
            f'{skipped} skipped (model not in catalog / voice)',
        )
        if dry:
            self.stdout.write(self.style.WARNING('DRY RUN — nothing written.'))
        else:
            self.stdout.write(self.style.SUCCESS('Backfill complete.'))

    @staticmethod
    def _flush(rows: list, dry: bool) -> int:
        if rows and not dry:
            from apps.ai.models import LLMUsage

            LLMUsage.objects.bulk_update(rows, ['credits_charged'])
        return len(rows)

    @staticmethod
    def _chat_credits(row) -> int | None:
        try:
            from apps.ai.framework.models import get_model
            from apps.ai.framework.models.base import ChatUsage

            return get_model(row.model).credits_for_chat(ChatUsage(
                input_tokens=row.input_tokens,
                output_tokens=row.output_tokens,
                cached_input_tokens=row.cached_input_tokens,
                cache_creation_input_tokens=row.cache_creation_input_tokens,
            ))
        except Exception:
            return None
