"""How a deploy runs: whether its images are rebuilt from scratch."""

from __future__ import annotations

from rest_framework import serializers

__all__ = ['DeployOptionsSerializer']


class DeployOptionsSerializer(serializers.Serializer):
    #: Build its images again from scratch: no build cache, base images pulled again.
    rebuild = serializers.BooleanField(required=False, default=False)
