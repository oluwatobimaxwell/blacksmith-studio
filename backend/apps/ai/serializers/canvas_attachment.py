"""Serializers for filing an agent-authored view against work.

The read shape deliberately omits `html`. A sprint's Overview asks for
every view attached to it, and a canvas body runs to tens of kilobytes —
shipping ten of them to draw ten cards would make the page pay for
documents nobody has opened yet. The card fields are here; the body
comes from `MessageCanvasSerializer` when the reader actually opens one,
which the client already caches indefinitely because a canvas never
changes.
"""

from __future__ import annotations

from rest_framework import serializers

from apps.projects.access import ProjectAccess
from apps.sprints.models import Sprint, Task

from apps.ai.models import CanvasAttachment, MessageCanvas


class AttachedCanvasSerializer(serializers.ModelSerializer):
    """Everything needed to draw the card, and nothing that costs."""

    class Meta:
        model = MessageCanvas
        fields = [
            'id', 'title', 'summary', 'design_width', 'byte_size',
            'version', 'created_at',
        ]
        read_only_fields = fields


class PaginatedAttachedCanvasSerializer(serializers.Serializer):
    """The envelope `SharedItemsPagination` writes, typed for the
    schema so the client sees cards rather than `object`."""

    count = serializers.IntegerField()
    next = serializers.URLField(allow_null=True)
    previous = serializers.URLField(allow_null=True)
    results = AttachedCanvasSerializer(many=True)


class CanvasAttachmentSerializer(serializers.ModelSerializer):
    canvas = AttachedCanvasSerializer(read_only=True)
    attached_by_name = serializers.SerializerMethodField(
        help_text='Who filed the view — a teammate name or an agent slug.',
    )

    class Meta:
        model = CanvasAttachment
        fields = [
            'id', 'canvas', 'sprint', 'task', 'attached_by_agent_slug',
            'attached_by_name', 'created_at',
        ]
        read_only_fields = fields

    def get_attached_by_name(self, obj: CanvasAttachment) -> str:
        return obj.attached_by.display_name


class CanvasAttachmentCreateSerializer(serializers.Serializer):
    """Files an existing canvas against a sprint or a task.

    Every id is re-resolved against the requesting user rather than
    trusted: an attachment is a read grant, since anyone who can see the
    sprint can then open the view. Attaching something you cannot see, or
    attaching it somewhere you cannot reach, would be a way to move a
    document between projects.
    """

    canvas_id = serializers.UUIDField()
    sprint_id = serializers.UUIDField(required=False, allow_null=True)
    task_id = serializers.UUIDField(required=False, allow_null=True)

    def validate(self, attrs: dict) -> dict:
        sprint_id = attrs.get('sprint_id')
        task_id = attrs.get('task_id')
        if bool(sprint_id) == bool(task_id):
            raise serializers.ValidationError(
                'Attach to exactly one of a sprint or a task.',
            )

        user = self.context['request'].user
        attrs['canvas'] = self._resolve_canvas(user, attrs['canvas_id'])
        attrs['sprint'] = (
            self._resolve(Sprint, user, 'project', sprint_id, 'sprint')
            if sprint_id else None
        )
        attrs['task'] = (
            self._resolve(Task, user, 'sprint__project', task_id, 'task')
            if task_id else None
        )
        return attrs

    @staticmethod
    def _resolve_canvas(user, canvas_id):
        canvas = (
            MessageCanvas.objects.readable_by(user).filter(pk=canvas_id).first()
        )
        if canvas is None:
            raise serializers.ValidationError(
                {'canvas_id': 'No view with that id.'},
            )
        return canvas

    @staticmethod
    def _resolve(model, user, prefix: str, target_id, field: str):
        target = (
            model.objects
            .filter(ProjectAccess.member_q(user, prefix))
            .filter(pk=target_id)
            .first()
        )
        if target is None:
            raise serializers.ValidationError(
                {f'{field}_id': f'No {field} with that id.'},
            )
        return target

    def create(self, validated_data: dict) -> CanvasAttachment:
        # Filing the same view twice is the same statement, so the
        # second one returns the first rather than erroring at the
        # unique constraint.
        attachment, _ = CanvasAttachment.objects.get_or_create(
            canvas=validated_data['canvas'],
            sprint=validated_data['sprint'],
            task=validated_data['task'],
            defaults={'attached_by_user': self.context['request'].user},
        )
        return attachment
