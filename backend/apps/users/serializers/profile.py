"""`UserSerializer` — drives the `/api/auth/me/` payload.

The FE reads `workspaces` as the single list of "workspaces I
belong to as a manager". The first entry is the auto-created default
workspace (owned by the caller); subsequent entries are workspaces
created explicitly or joined via manager invite. Every entry carries
its subscription summary for the roles that can see billing.

`apprentice_enrollments` lists workspaces the caller was enrolled in
by someone else — these aren't manager-visible workspaces but the
apprentice can create Projects inside them.
"""

from __future__ import annotations

from django.db import transaction
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.uploads.exceptions import UploadRefused

from apps.users.models import CustomUser
from apps.users.serializers.summary import UserSummarySerializer

_BILLING_VISIBLE_ROLES = frozenset({'owner', 'billing'})


class UserSerializer(serializers.ModelSerializer):
    workspaces = serializers.SerializerMethodField()
    apprentice_enrollments = serializers.SerializerMethodField()
    #: The kinds of workspace whose free trial they have had: a new one of those starts without.
    used_trial_kinds = serializers.SerializerMethodField()
    summary = serializers.SerializerMethodField()
    #: Their photo, or '' for their initials. Set by sending the
    #: `profile_photo` upload it went up as; null takes it off.
    avatar_url = serializers.CharField(read_only=True)
    photo_upload_id = serializers.UUIDField(write_only=True, required=False, allow_null=True)
    #: The CV on their profile, or '' when there is none. Set by sending
    #: the `profile_cv` upload it went up as; null takes it off.
    cv_url = serializers.CharField(read_only=True)
    cv_upload_id = serializers.UUIDField(write_only=True, required=False, allow_null=True)

    class Meta:
        model = CustomUser
        fields = [
            'id', 'email', 'first_name', 'last_name', 'date_joined',
            'is_staff',
            'archetype', 'specialization',
            'workspaces', 'apprentice_enrollments',
            'used_trial_kinds',
            'summary',
            'avatar_url', 'photo_upload_id',
            'cv_url', 'cv_upload_id',
        ]
        read_only_fields = [
            'id', 'email', 'date_joined', 'is_staff',
            'starting_level',
            'workspaces', 'apprentice_enrollments',
            'used_trial_kinds',
            'summary',
        ]

    def get_workspaces(self, user: CustomUser) -> list[dict]:
        from apps.billing.services import BillingSubjectService
        from apps.organizations.models import OrganizationManager

        # Every workspace where the caller is an active manager AND
        # the workspace hasn't been soft-archived, in the order they
        # joined — the one they set up first leads.
        memberships = (
            OrganizationManager.objects
            .filter(
                user=user, status='active',
                organization__archived_at__isnull=True,
            )
            .select_related('organization')
            .order_by('created_at')
        )
        out: list[dict] = []
        for membership in memberships:
            org = membership.organization
            entry = {
                'id': str(org.pk),
                'name': org.name,
                'slug': org.slug,
                'kind': org.kind,
                'interview_required': org.interview_required,
                'role': membership.role,
            }
            if membership.role in _BILLING_VISIBLE_ROLES:
                subject = BillingSubjectService().for_organization(org)
                entry['subscription_summary'] = _subscription_summary(subject)
            out.append(entry)
        return out

    def get_apprentice_enrollments(self, user: CustomUser) -> list[dict]:
        """Workspaces the caller is actively enrolled in as an
        apprentice — drives the workspace picker on project create /
        settings. Skips soft-archived orgs so an ex-cohort org can't
        leak back into the picker."""
        from apps.organizations.enums import EnrollmentStatus
        from apps.organizations.models import Enrollment
        enrollments = (
            Enrollment.objects
            .filter(
                user=user, status=EnrollmentStatus.ACTIVE,
                organization__archived_at__isnull=True,
            )
            .select_related('organization')
            .order_by('-created_at')
        )
        return [
            {
                'id': str(e.organization.pk),
                'name': e.organization.name,
                'slug': e.organization.slug,
                'kind': e.organization.kind,
                'interview_required': e.organization.interview_required,
            }
            for e in enrollments
        ]

    @extend_schema_field(serializers.ListField(child=serializers.CharField()))
    def get_used_trial_kinds(self, user: CustomUser) -> list[str]:
        from apps.billing.models import TrialGrant

        return TrialGrant.kinds_had(user)

    def update(self, instance: CustomUser, validated_data: dict) -> CustomUser:
        from apps.users.services import UserCvService, UserPhotoService

        files = {
            field: (service, validated_data.pop(field))
            for field, service in (('photo_upload_id', UserPhotoService), ('cv_upload_id', UserCvService))
            if field in validated_data
        }
        with transaction.atomic():
            instance = super().update(instance, validated_data)
            for field, (service, upload_id) in files.items():
                try:
                    service().replace(instance, upload_id)
                except UploadRefused as refused:
                    raise serializers.ValidationError({field: str(refused)}) from refused
        return instance

    @extend_schema_field(UserSummarySerializer)
    def get_summary(self, user: CustomUser) -> dict:
        from apps.users.services import UserSummaryService
        return UserSummarySerializer(UserSummaryService().build_for(user)).data


def _subscription_summary(subject) -> dict:
    """Workspace subscription summary — plan slug + status + AI-credit
    counters. Same shape for every workspace so the FE renders banners
    through one component. Every plan includes every feature."""
    from apps.billing.enums import PeriodKind, UsageMetric
    from apps.billing.services import PlanService, QuotaService

    sub = subject.subscription
    plan = PlanService().get_plan_for(subject)
    qs = QuotaService()
    month = qs.current_usage(subject, UsageMetric.AI_CREDITS, period_kind=PeriodKind.MONTH)
    return {
        'plan_slug': plan.slug,
        'plan_name': plan.name,
        'status': sub.status,
        'trial_end': sub.trial_end,
        'cancel_at_period_end': sub.cancel_at_period_end,
        'past_due': sub.status == 'past_due',
        'expired': sub.status == 'expired',
        'grandfathered_until': sub.grandfathered_until,
        'ai_credits': {
            'included_remaining_month': max(plan.monthly_credits - month, 0),
            'purchased_balance': subject.wallet.purchased_balance,
        },
    }
