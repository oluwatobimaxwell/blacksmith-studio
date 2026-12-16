"""A branch's name as the app takes one: letters, digits and `._/-`, not starting or ending with a slash, no `..`."""

from rest_framework import serializers

__all__ = ['BRANCH_NAME_REGEX', 'validate_branch_name']

# Mirrors `BRANCH_REGEX` in `use-branch-form.ts`.
BRANCH_NAME_REGEX = r'^[A-Za-z0-9._/\-]+$'


def validate_branch_name(value: str) -> str:
    if value.startswith('/'):
        raise serializers.ValidationError("Branch can't start with a slash.")
    if value.endswith('/'):
        raise serializers.ValidationError("Branch can't end with a slash.")
    if '..' in value:
        raise serializers.ValidationError("Branch can't contain `..`.")
    return value
