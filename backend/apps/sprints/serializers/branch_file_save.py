from rest_framework import serializers

__all__ = ['BranchFileSaveSerializer']


class BranchFileSaveSerializer(serializers.Serializer):
    path = serializers.CharField(help_text='Relative to the repository root.')
    content = serializers.CharField(allow_blank=True, trim_whitespace=False)
    opened_sha = serializers.RegexField(r'^[0-9a-f]{64}$', help_text="The sha256 of the file as it was opened, or as the person chose to write over.")
    app = serializers.UUIDField(required=False, allow_null=True, help_text="A file of this Studio app the chat works on, relative to the app's folder; none for the repository's.")
