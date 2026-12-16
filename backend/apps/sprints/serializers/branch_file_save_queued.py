from rest_framework import serializers

__all__ = ['BranchFileSaveQueuedSerializer']


class BranchFileSaveQueuedSerializer(serializers.Serializer):
    """The save is on its way; its outcome comes on the project's channel as `file_saved` with this id."""

    save_id = serializers.UUIDField()
