from rest_framework import serializers

from apps.projects.services.tech_stack import TechCatalogue


class TechItemSerializer(serializers.Serializer):
    """One technology a project is built with."""

    key = serializers.CharField()
    name = serializers.CharField()
    kind = serializers.ChoiceField(choices=TechCatalogue.KIND_ORDER)
