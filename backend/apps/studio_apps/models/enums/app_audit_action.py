"""`AppAuditAction`: what an entry of an app's audit log records."""

from django.db import models

__all__ = ['AppAuditAction']


class AppAuditAction(models.TextChoices):
    #: A call to Studio's API, or through it to the app's own backend.
    API_CALL = 'api_call', 'API call'
    #: One of its tools, called by the agent or by its screen.
    TOOL_CALL = 'tool_call', 'Tool call'
    #: A model call through Studio's AI gateway.
    AI_CALL = 'ai_call', 'AI call'
    #: Email sent with Studio's mail, to the addresses it named.
    EMAIL_SENT = 'email_sent', 'Email sent'
    INSTALLED = 'installed', 'Installed'
    #: A new version put in its place.
    UPDATED = 'updated', 'Updated'
    #: What it may reach, approved by an admin.
    PERMISSIONS_CHANGED = 'permissions_changed', 'Permissions changed'
    PROJECTS_CHANGED = 'projects_changed', 'Projects changed'
    SUSPENDED = 'suspended', 'Suspended'
    RESUMED = 'resumed', 'Resumed'
    REMOVED = 'removed', 'Removed'
