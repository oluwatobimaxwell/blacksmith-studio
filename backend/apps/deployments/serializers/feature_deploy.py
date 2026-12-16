"""Which branch to deploy on the feature environment, whether it starts again from a copy of staging's data, and
whether its images are rebuilt from scratch."""

from __future__ import annotations

from rest_framework import serializers

from apps.deployments.serializers.deploy_options import DeployOptionsSerializer
from apps.deployments.serializers.feature_branch import FeatureBranchSerializer

__all__ = ['FeatureDeploySerializer']


class FeatureDeploySerializer(FeatureBranchSerializer, DeployOptionsSerializer):
    #: Start it again from a copy of staging's data, replacing its own. Its first deploy always does.
    copy_data = serializers.BooleanField(required=False, default=False)
