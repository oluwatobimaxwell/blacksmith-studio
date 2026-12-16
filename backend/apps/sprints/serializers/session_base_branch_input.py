from rest_framework import serializers

from apps.sprints.serializers.branch_name import BRANCH_NAME_REGEX, validate_branch_name

__all__ = ['SessionBaseBranchInputSerializer']


class SessionBaseBranchInputSerializer(serializers.Serializer):
    """The branch a chat's work starts from; blank for the repository's default."""

    base_branch = serializers.RegexField(regex=BRANCH_NAME_REGEX, max_length=200, allow_blank=True)

    def validate_base_branch(self, value: str) -> str:
        return validate_branch_name(value) if value else ''
