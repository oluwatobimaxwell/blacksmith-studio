from __future__ import annotations

from django.db import models

__all__ = ['ProposalChangeKind']


class ProposalChangeKind(models.TextChoices):
    """What one change of an agent's proposal does."""

    DEPLOY_BRANCH = 'deploy_branch', "Deploy the chat's branch"
    SET_VARIABLE = 'set_variable', 'Set a variable'
    REMOVE_VARIABLE = 'remove_variable', 'Remove a variable'
    ADD_ENVIRONMENT = 'add_environment', 'Add an environment'
    CHANGE_ENVIRONMENT = 'change_environment', 'Change an environment'
    USE_SERVER = 'use_server', 'Use a server for feature environments'
    BUILD_SETTINGS = 'build_settings', 'How feature environments build and start'
