from rest_framework import serializers


class SetupOwnerSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(
        write_only=True, min_length=8, error_messages={'min_length': 'Use at least 8 characters.'},
    )
