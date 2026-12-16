"""A ticket's design review, over the wire."""

from __future__ import annotations

from rest_framework import serializers

from apps.users.serializers import UserBriefSerializer
from utils.stored_file_url_field import StoredFileUrlField

from apps.sprints.models import DesignReview, DesignReviewImage, DesignReviewResult
from apps.sprints.serializers.design_note import DesignNoteSerializer

__all__ = [
    'DesignReviewImageSerializer',
    'DesignReviewInputSerializer',
    'DesignReviewSerializer',
    'DesignReviewStateSerializer',
]


class DesignReviewImageSerializer(serializers.ModelSerializer):
    url = StoredFileUrlField(source='file')

    class Meta:
        model = DesignReviewImage
        fields = ['id', 'original_name', 'content_type', 'size', 'url', 'created_at']
        read_only_fields = fields


class DesignReviewSerializer(serializers.ModelSerializer):
    reviewed_by = UserBriefSerializer(read_only=True, allow_null=True)
    images = DesignReviewImageSerializer(many=True, read_only=True)

    class Meta:
        model = DesignReview
        fields = ['id', 'result', 'note', 'reviewed_by', 'images', 'created_at']
        read_only_fields = fields


class DesignReviewStateSerializer(serializers.Serializer):
    """Whether the ticket goes through design review, why, its verdicts newest first, its notes oldest first, and
    whether this viewer may give a verdict and write or move notes."""

    required = serializers.BooleanField()
    #: As somebody set it for this ticket; null when it follows the ticket's area.
    needed = serializers.BooleanField(allow_null=True)
    #: The latest verdict, or blank before the first.
    result = serializers.CharField(allow_blank=True)
    reviews = DesignReviewSerializer(many=True)
    notes = DesignNoteSerializer(many=True)
    can_review = serializers.BooleanField()


class DesignReviewInputSerializer(serializers.Serializer):
    """A verdict. Changes requested carry what to change."""

    result = serializers.ChoiceField(choices=DesignReviewResult.choices)
    note = serializers.CharField(required=False, allow_blank=True, default='', max_length=4000)
    #: Screenshots or recordings, already in the bucket (`POST /api/uploads/`, purpose `design_review`, owner this
    #: ticket). Optional.
    upload_ids = serializers.ListField(child=serializers.UUIDField(), required=False, default=list)
