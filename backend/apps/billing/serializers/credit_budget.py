from rest_framework import serializers

from apps.billing.enums import BudgetScope, PeriodKind
from apps.billing.models import CreditBudget


class CreditBudgetSerializer(serializers.ModelSerializer):
    """Read + write for a credit budget. `organization` and
    `created_by` are set by the view (from the URL + caller), never the
    payload; member/project labels are denormalised for the table.

    Two usage numbers, because an `all_*` budget applies `limit` to
    each entity rather than to their sum. `spent` is the workspace
    total, which is what "used" means to a reader and can exceed
    `limit` with nobody over. `peak_spent` is the most any one entity
    spent, so it is the only one that can be drawn against `limit`."""

    spent = serializers.SerializerMethodField()
    peak_spent = serializers.SerializerMethodField()
    member_email = serializers.SerializerMethodField()
    project_name = serializers.SerializerMethodField()

    class Meta:
        model = CreditBudget
        fields = [
            'id',
            'scope',
            'member_user',
            'member_email',
            'project',
            'project_name',
            'period_kind',
            'limit',
            'is_active',
            'spent',
            'peak_spent',
            'created_at',
        ]
        read_only_fields = [
            'id', 'member_email', 'project_name', 'spent', 'peak_spent',
            'created_at',
        ]

    def get_spent(self, obj) -> int:
        return self._usage(obj).total

    def get_peak_spent(self, obj) -> int:
        return self._usage(obj).peak

    def _usage(self, obj):
        """One aggregate per budget per response, not one per field."""
        cache = self.context.setdefault('_budget_usage', {})
        if obj.pk not in cache:
            from apps.billing.services import CreditBudgetService
            cache[obj.pk] = CreditBudgetService().usage_for(obj)
        return cache[obj.pk]

    def get_member_email(self, obj) -> str | None:
        return obj.member_user.email if obj.member_user_id else None

    def get_project_name(self, obj) -> str | None:
        return obj.project.name if obj.project_id else None

    def validate(self, attrs):
        # On PATCH, fall back to the instance for fields not being changed.
        scope = attrs.get('scope') or getattr(self.instance, 'scope', None)
        member = attrs.get('member_user', getattr(self.instance, 'member_user', None))
        project = attrs.get('project', getattr(self.instance, 'project', None))

        if scope == BudgetScope.MEMBER and member is None:
            raise serializers.ValidationError(
                {'member_user': 'Required when the budget targets a member.'},
            )
        if scope == BudgetScope.PROJECT and project is None:
            raise serializers.ValidationError(
                {'project': 'Required when the budget targets a project.'},
            )
        if scope in (
            BudgetScope.ORG, BudgetScope.ALL_MEMBERS, BudgetScope.ALL_PROJECTS,
        ) and (member is not None or project is not None):
            raise serializers.ValidationError(
                'This scope must not name a specific member or project.',
            )
        if scope == BudgetScope.MEMBER and project is not None:
            raise serializers.ValidationError(
                'A member budget cannot also name a project.',
            )
        if scope == BudgetScope.PROJECT and member is not None:
            raise serializers.ValidationError(
                'A project budget cannot also name a member.',
            )

        period = attrs.get('period_kind', getattr(self.instance, 'period_kind', None))
        if period is not None and period not in (
            PeriodKind.DAY, PeriodKind.MONTH,
        ):
            raise serializers.ValidationError(
                {'period_kind': 'Must be "day" or "month".'},
            )
        org = self.context.get('organization')
        if project is not None and org is not None and (
            project.organization_id != org.id
        ):
            raise serializers.ValidationError(
                {'project': 'Project is not in this organization.'},
            )

        # One budget per (scope, member/project, period) — friendly 400
        # ahead of the DB unique constraint.
        if org is not None:
            clash = CreditBudget.objects.filter(
                organization=org, scope=scope, member_user=member,
                project=project, period_kind=period,
            )
            if self.instance is not None:
                clash = clash.exclude(pk=self.instance.pk)
            if clash.exists():
                raise serializers.ValidationError(
                    'A budget for this scope and period already exists.',
                )
        return attrs
