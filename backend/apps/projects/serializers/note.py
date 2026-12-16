from __future__ import annotations

from rest_framework import serializers

from apps.users.serializers import UserBriefSerializer

from apps.projects.models import ProjectNote


__all__ = ['ProjectNoteCountsSerializer', 'ProjectNoteSerializer']


class ProjectNoteCountsSerializer(serializers.Serializer):
    """Two-bucket aggregate for the notes page filter segments."""

    unresolved = serializers.IntegerField(min_value=0)
    resolved = serializers.IntegerField(min_value=0)


class ProjectNoteSerializer(serializers.ModelSerializer):
    """Wire format for the project-notes CRUD surface.

    Writeable on create: `body`, `intent`. Everything else
    (`project`, `source`, `state`, lifecycle timestamps, task link)
    is server-managed — the apprentice's only direct authorship is
    the note text and its intent tag.
    """

    task_code = serializers.CharField(
        source='task.code', read_only=True, allow_null=True,
    )
    # Who captured the note — lets the FE gate edit/delete affordances
    # (writes are author-or-owner). Null for agent/system-sourced rows.
    created_by_user = serializers.PrimaryKeyRelatedField(read_only=True)
    # The author's display identity (name / initials / avatar) so the
    # team-wide notes list can attribute each note to a person, not just
    # an id. Null for agent/system-sourced rows.
    created_by = UserBriefSerializer(source='created_by_user', read_only=True)

    class Meta:
        model = ProjectNote
        fields = [
            'id',
            'project',
            'body',
            'intent',
            'source',
            'state',
            'task',
            'task_code',
            'created_by_user',
            'created_by',
            'addressed_at',
            'addressed_pr_number',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'project',
            'source',
            'state',
            'task',
            'task_code',
            'created_by_user',
            'created_by',
            'addressed_at',
            'addressed_pr_number',
            'created_at',
            'updated_at',
        ]
