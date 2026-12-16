"""`TrialSettings` — how a new workspace's trial runs, one row per kind.

The trial's credits, limits and features are a plan's (`plan`, an
unlisted trial plan), edited in the plan editor like any other. This row
holds what a plan doesn't: how long the trial lasts and how long an
expired workspace keeps its previews.
"""

from __future__ import annotations

from django.db import models

from apps.organizations.enums import OrganizationKind
from utils.models import BaseModel

__all__ = ['TrialSettings']


class TrialSettings(BaseModel):
    #: kind → (trial plan slug, days): what a kind starts with before staff
    #: change it. Only the kinds that trial (`TRIAL_KINDS`).
    DEFAULTS = {
        OrganizationKind.PERSONAL: ('trial', 7),
        OrganizationKind.SCHOOL: ('school_trial', 30),
    }

    kind = models.CharField(
        max_length=20, choices=OrganizationKind.choices, unique=True, default=OrganizationKind.PERSONAL,
    )
    plan = models.ForeignKey('billing.Plan', on_delete=models.PROTECT, related_name='+')
    length_days = models.PositiveIntegerField(default=7)
    #: Days an expired workspace's previews are kept, asleep, before removal.
    expired_preview_days = models.PositiveIntegerField(default=7)

    class Meta:
        verbose_name_plural = 'trial settings'

    def __str__(self) -> str:
        return f'{self.kind}: {self.length_days}-day trial on {self.plan.slug}'

    @classmethod
    def for_kind(cls, kind: str) -> 'TrialSettings':
        """The kind's row, made on first use from `DEFAULTS`."""
        from apps.billing.models.plan import Plan

        row = cls.objects.select_related('plan').filter(kind=kind).first()
        if row is not None:
            return row
        slug, days = cls.DEFAULTS[OrganizationKind(kind)]
        return cls.objects.create(kind=kind, plan=Plan.objects.get(slug=slug), length_days=days)

    @classmethod
    def expired_preview_days_for(cls, kind: str) -> int:
        """How long an expired workspace of this kind keeps its previews:
        its row's setting, or the default for a kind with no trial row."""
        days = cls.objects.filter(kind=kind).values_list('expired_preview_days', flat=True).first()
        return days if days is not None else cls._meta.get_field('expired_preview_days').default

    @staticmethod
    def offers_trial(kind: str) -> bool:
        """Whether a new workspace of this kind starts on a free trial."""
        from apps.billing.defaults import TRIAL_KINDS

        return kind in TRIAL_KINDS

    @classmethod
    def length_for(cls, kind: str) -> int:
        """How many days a new workspace of this kind trials, without
        making its row: none for a kind with no trial."""
        if not cls.offers_trial(kind):
            return 0
        days = cls.objects.filter(kind=kind).values_list('length_days', flat=True).first()
        return days if days is not None else cls.DEFAULTS[OrganizationKind(kind)][1]

    @classmethod
    def trial_plan_slugs(cls) -> set[str]:
        """Every plan a trial runs on, configured or by default."""
        configured = set(cls.objects.values_list('plan__slug', flat=True))
        return configured | {slug for slug, _ in cls.DEFAULTS.values()}
