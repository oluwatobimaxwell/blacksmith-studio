from rest_framework import serializers

from apps.sprints.serializers.question_note import QuestionNoteSerializer

__all__ = ['QuestionAnswerInputSerializer']


class QuestionAnswerInputSerializer(serializers.Serializer):
    """The developer's answer to a call the agent is waiting on. For a question asked with `AskUserQuestion`: `answers`
    by question (the label chosen, the labels joined by ", ", or their own words) with `annotations` of notes by
    question. For a plan presented with `ExitPlanMode`: `approve`, or a `note` of what to change. Either: `skip`."""

    answers = serializers.DictField(child=serializers.CharField(max_length=4000), required=False)
    annotations = serializers.DictField(child=QuestionNoteSerializer(), required=False)
    approve = serializers.BooleanField(default=False)
    note = serializers.CharField(max_length=4000, required=False, allow_blank=True)
    skip = serializers.BooleanField(default=False)

    def validate(self, attrs: dict) -> dict:
        note = (attrs.get('note') or '').strip()
        bodies = [
            *([{'answers': attrs['answers'], 'annotations': attrs.get('annotations', {})}] if attrs.get('answers') else []),
            *([{'approve': True}] if attrs['approve'] else []),
            *([{'note': note}] if note else []),
            *([{'skip': True}] if attrs['skip'] else []),
        ]
        if len(bodies) != 1:
            raise serializers.ValidationError('Answer the questions, approve the plan, say what to change, or skip.')
        return {'body': bodies[0]}

    def body(self) -> dict:
        """As the session's agent is handed it."""
        return self.validated_data['body']
