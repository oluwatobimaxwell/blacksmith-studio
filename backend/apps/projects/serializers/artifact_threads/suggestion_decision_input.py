from rest_framework import serializers

__all__ = ['SuggestionDecisionInputSerializer']


class SuggestionDecisionInputSerializer(serializers.Serializer):
    accepted = serializers.BooleanField()
