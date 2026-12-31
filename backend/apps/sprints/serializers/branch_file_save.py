from rest_framework import serializers

from apps.projects.models.enums.file_encoding import FileEncoding

__all__ = ['BranchFileSaveSerializer']


class BranchFileSaveSerializer(serializers.Serializer):
    path = serializers.CharField(help_text='Relative to the repository root.')
    content = serializers.CharField(allow_blank=True, trim_whitespace=False)
    encoding = serializers.ChoiceField(
        choices=FileEncoding.choices,
        default=FileEncoding.UTF8,
        help_text="How `content` holds the file: as it is, or base64 for an image's bytes.",
    )
    opened_sha = serializers.RegexField(
        r'^([0-9a-f]{64})?$',
        allow_blank=True,
        help_text="The sha256 of the file as it was opened, or as the person chose to write over; '' for a file the "
        'person adds, written only while there is none.',
    )
    app = serializers.UUIDField(required=False, allow_null=True, help_text="A file of this Studio app the chat works on, relative to the app's folder; none for the repository's.")

