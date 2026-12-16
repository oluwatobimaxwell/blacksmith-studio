from __future__ import annotations

import re

from rest_framework import serializers

from apps.users.serializers import ActorSerializer, UserBriefSerializer

from apps.comments.models import Comment

#: Bookkeeping an agent leaves on its own comments so it can recognise
#: them later — currently the reviewer, marking which commit it has
#: already spoken about so it doesn't repeat itself. HTML comments are
#: invisible in a browser but the thread renders markdown as text, so
#: without this they show up in the body as a line of angle brackets.
_MARKER = re.compile(r'\n*<!--\s*blacksmith:[^>]*-->\s*$')


class CommentSerializer(serializers.ModelSerializer):
    author_user = UserBriefSerializer(read_only=True, allow_null=True)
    author = ActorSerializer(read_only=True, allow_null=True)
    is_deleted = serializers.BooleanField(read_only=True)
    subject_type = serializers.SlugRelatedField(
        read_only=True, slug_field='model',
    )
    subject_id = serializers.UUIDField(read_only=True)
    body = serializers.SerializerMethodField()

    def get_body(self, obj: Comment) -> str:
        return _MARKER.sub('', obj.body or '')

    class Meta:
        model = Comment
        fields = [
            'id',
            'subject_type',
            'subject_id',
            'author_user',
            'author_agent_slug',
            'author',
            'body',
            'is_deleted',
            'deleted_at',
            'edited_at',
            'created_at',
            'updated_at',
        ]
        read_only_fields = fields


class PostCommentInputSerializer(serializers.Serializer):
    body = serializers.CharField(
        min_length=1, max_length=4000, trim_whitespace=True,
    )
    target_agent_slug = serializers.CharField(
        required=False, allow_blank=True, max_length=64,
    )


class PostCommentResponseSerializer(serializers.Serializer):
    comment = CommentSerializer()
    agent_reply = CommentSerializer(allow_null=True)


class UpdateCommentInputSerializer(serializers.Serializer):
    body = serializers.CharField(
        min_length=1, max_length=4000, trim_whitespace=True,
    )
