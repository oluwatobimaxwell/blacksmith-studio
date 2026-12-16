from django.db import models


class SetupStep(models.TextChoices):
    """The wizard's steps, in order. The welcome page (the setup code) and
    the review are not steps: they hold nothing to save."""

    CHECKS = 'checks', 'System check'
    ADDRESS = 'address', 'Site address'
    STORAGE = 'storage', 'File storage'
    SIGN_IN = 'sign_in', 'Sign-in'
    OWNER = 'owner', 'Owner account'
    AI = 'ai', 'AI provider'
    GITHUB = 'github', 'GitHub'
    EMAIL = 'email', 'Email'
    ERRORS = 'errors', 'Errors'
    WORKSPACE = 'workspace', 'Workspace'
