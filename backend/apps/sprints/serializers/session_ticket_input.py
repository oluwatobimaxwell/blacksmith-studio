from rest_framework import serializers

__all__ = ['SessionTicketInputSerializer']


class SessionTicketInputSerializer(serializers.Serializer):
    """A ticket of the chat's project handed to it from its composer, with what the person wrote and the files they
    sent, uploaded for the ticket."""

    task = serializers.UUIDField()
    note = serializers.CharField(required=False, allow_blank=True, max_length=4000)
    upload_ids = serializers.ListField(child=serializers.UUIDField(), required=False, default=list, max_length=10)
