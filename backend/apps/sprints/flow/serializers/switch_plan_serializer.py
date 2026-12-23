from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.projects.models import DeliveryMode
from apps.sprints.flow.serializers.switch_dependency_serializer import SwitchDependencySerializer
from apps.sprints.flow.serializers.switch_ticket_count_serializer import SwitchTicketCountSerializer


class SwitchPlanSerializer(serializers.Serializer):
    """A `SwitchPlan`, as the preview shows it and the switch answers with what it did."""

    to = serializers.ChoiceField(choices=DeliveryMode.choices)
    refusal = serializers.CharField(help_text='Why the switch is refused: empty when it may go ahead.')
    revision = serializers.CharField(help_text='What the plan changes, as a fingerprint the switch is confirmed with.')
    goals = serializers.SerializerMethodField(
        help_text='To Flow: the sprints that become goals. To Sprints: the goals closed.'
    )
    sprints_completed = serializers.SerializerMethodField()
    sprints_archived = serializers.SerializerMethodField()
    sprints_restored = serializers.SerializerMethodField()
    calls_cancelled = serializers.SerializerMethodField()
    tickets = serializers.SerializerMethodField()
    kept_on_backlog = serializers.SerializerMethodField(help_text='To Sprints: tickets with no sprint to go back to.')
    dependencies_dropped = serializers.SerializerMethodField(
        help_text='The dependencies the switch removes, their two tickets ending on different sprints.'
    )

    def get_goals(self, plan) -> list[str]:
        return [sprint.name for sprint in plan.goals_from] + [goal.title for goal in plan.goals_closed]

    def get_sprints_completed(self, plan) -> list[str]:
        return [sprint.name for sprint in plan.completed]

    def get_sprints_archived(self, plan) -> list[str]:
        return [sprint.name for sprint in plan.archived]

    def get_sprints_restored(self, plan) -> list[str]:
        return [sprint.name for sprint in plan.restored]

    def get_calls_cancelled(self, plan) -> int:
        return len(plan.call_ids)

    @extend_schema_field(SwitchTicketCountSerializer(many=True))
    def get_tickets(self, plan) -> list[dict]:
        return SwitchTicketCountSerializer(
            [{'status': status, 'count': count} for status, count in plan.tickets_by_status()], many=True
        ).data

    def get_kept_on_backlog(self, plan) -> int:
        return plan.kept_on_backlog()

    @extend_schema_field(SwitchDependencySerializer(many=True))
    def get_dependencies_dropped(self, plan) -> list[dict]:
        return SwitchDependencySerializer(
            [{'ticket': ticket, 'needs': needs} for ticket, needs in plan.dependencies_dropped], many=True
        ).data
