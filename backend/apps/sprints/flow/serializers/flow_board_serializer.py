from rest_framework import serializers

from apps.sprints.flow.serializers.flow_queued_serializer import FlowQueuedSerializer
from apps.sprints.flow.serializers.flow_stage_count_serializer import FlowStageCountSerializer
from apps.sprints.flow.serializers.flow_wait_serializer import FlowWaitSerializer


class FlowBoardSerializer(serializers.Serializer):
    """A Flow board besides its tickets, which come from the task list for `board_id`."""

    board_id = serializers.UUIDField()
    done_since = serializers.DateTimeField(help_text='Done shows the tickets closed since then.')
    stages = FlowStageCountSerializer(many=True)
    waiting_for_room = serializers.ListField(child=serializers.UUIDField())
    waiting_on = FlowWaitSerializer(many=True, help_text='Oldest first.')
    queued = FlowQueuedSerializer(many=True, help_text="Each stage's queue, in the order it lets tickets in.")
