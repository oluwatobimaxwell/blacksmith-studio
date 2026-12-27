"""A ticket's QA checklist, over the wire."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from utils.stored_file_url_field import StoredFileUrlField

from apps.users.serializers import UserBriefSerializer

from apps.sprints.models import QaCase, QaCaseMark, QaCaseResult, QaEvidence

__all__ = [
    'AddQaCaseInputSerializer',
    'MarkQaCaseInputSerializer',
    'QaCaseLinkSerializer',
    'QaCaseMarkSerializer',
    'QaCaseRecordSerializer',
    'QaCaseSerializer',
    'QaChecklistSerializer',
    'QaEvidenceSerializer',
]


class QaEvidenceSerializer(serializers.ModelSerializer):
    url = StoredFileUrlField(source='file')

    class Meta:
        model = QaEvidence
        fields = ['id', 'original_name', 'content_type', 'size', 'url', 'created_at']
        read_only_fields = fields


class QaCaseMarkSerializer(serializers.ModelSerializer):
    """One entry in a case's history, newest first."""

    marked_by = UserBriefSerializer(read_only=True, allow_null=True)
    #: True when a new QA round cleared the result, rather than a person.
    cleared_by_round = serializers.SerializerMethodField()
    evidence = QaEvidenceSerializer(many=True, read_only=True)

    class Meta:
        model = QaCaseMark
        fields = [
            'id', 'result', 'note', 'marked_by', 'marked_by_agent_slug', 'cleared_by_round', 'evidence', 'created_at',
        ]
        read_only_fields = fields

    def get_cleared_by_round(self, mark: QaCaseMark) -> bool:
        return mark.cleared_by_id is not None


class QaCaseSerializer(serializers.ModelSerializer):
    added_by = UserBriefSerializer(read_only=True, allow_null=True)
    marked_by = UserBriefSerializer(read_only=True, allow_null=True)
    #: The proof of the result that stands: the files attached since the case
    #: last changed result. Earlier ones stay in `marks`.
    evidence = serializers.SerializerMethodField()
    #: Every mark, and every round that cleared one, newest first.
    marks = QaCaseMarkSerializer(many=True, read_only=True)
    #: The files the case was written from.
    grounds = serializers.ListField(child=serializers.CharField(), read_only=True)
    #: On a chat's checklist, the code of the ticket the case checks.
    ticket_code = serializers.CharField(source='ticket.code', read_only=True, allow_null=True, default=None)

    class Meta:
        model = QaCase
        fields = [
            'id', 'run', 'source', 'kind', 'position', 'title', 'where', 'steps', 'expected',
            'why', 'grounds', 'ticket_code', 'result', 'note', 'evidence', 'marks', 'added_by', 'marked_by',
            'marked_by_agent_slug', 'marked_at', 'created_at',
        ]
        read_only_fields = fields

    @extend_schema_field(QaEvidenceSerializer(many=True))
    def get_evidence(self, case: QaCase) -> list:
        return QaEvidenceSerializer(case.current_evidence(), many=True, context=self.context).data


class QaCaseLinkSerializer(serializers.Serializer):
    """A case the panel can step to: enough to name it before opening it."""

    id = serializers.UUIDField()
    title = serializers.CharField()


class QaCaseRecordSerializer(QaCaseSerializer):
    """One case as its panel reads it: the case, and the cases either side of
    it in the order the checklist is run. `around` and `can_mark` come in the context."""

    previous = serializers.SerializerMethodField()
    next = serializers.SerializerMethodField()
    position = serializers.SerializerMethodField()
    total = serializers.SerializerMethodField()
    #: Whether this viewer may mark it or take evidence off: not on a closed ticket.
    can_mark = serializers.SerializerMethodField()

    class Meta(QaCaseSerializer.Meta):
        fields = [*QaCaseSerializer.Meta.fields, 'previous', 'next', 'position', 'total', 'can_mark']
        read_only_fields = fields

    @extend_schema_field(QaCaseLinkSerializer(allow_null=True))
    def get_previous(self, _case: QaCase) -> dict | None:
        return self.context['around'].previous

    @extend_schema_field(QaCaseLinkSerializer(allow_null=True))
    def get_next(self, _case: QaCase) -> dict | None:
        return self.context['around'].next

    def get_position(self, _case: QaCase) -> int:
        return self.context['around'].position

    def get_total(self, _case: QaCase) -> int:
        return self.context['around'].total

    def get_can_mark(self, _case: QaCase) -> bool:
        return self.context['can_mark']


class QaChecklistSerializer(serializers.Serializer):
    """Every case on the ticket, and how far it has got."""

    cases = QaCaseSerializer(many=True)
    total = serializers.IntegerField()
    passed = serializers.IntegerField()
    failed = serializers.IntegerField()
    #: Cases not yet passed: what stands between the ticket and Accept.
    left = serializers.IntegerField()
    #: Whether cases may be added or marked: not on a closed ticket or an archived sprint.
    can_mark = serializers.BooleanField()
    #: Whether the cases decide when the ticket closes and merges: a teammate's ticket with QA on, or any ticket
    #: somebody wrote a case for.
    gates = serializers.BooleanField()


class AddQaCaseInputSerializer(serializers.Serializer):
    """A case a person adds to the checklist themselves."""

    title = serializers.CharField(max_length=200)
    steps = serializers.CharField(required=False, allow_blank=True, default='')
    expected = serializers.CharField(required=False, allow_blank=True, default='')


class MarkQaCaseInputSerializer(serializers.Serializer):
    """Whether a case passed. A failure carries what went wrong; either may carry proof."""

    result = serializers.ChoiceField(choices=QaCaseResult.choices)
    note = serializers.CharField(required=False, allow_blank=True, default='', max_length=2000)
    #: Screenshots, recordings or logs, already in the bucket (`POST /api/uploads/`, purpose `qa_evidence`, owner
    #: this case). Optional either way.
    upload_ids = serializers.ListField(child=serializers.UUIDField(), required=False, default=list)
