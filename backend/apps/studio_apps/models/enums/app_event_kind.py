"""`AppEventKind` — what an event tells an app's backend happened."""

from django.db import models

__all__ = ['AppEventKind']


class AppEventKind(models.TextChoices):
    INSTALLED = 'app.installed', 'Installed'
    SUSPENDED = 'app.suspended', 'Suspended'
    RESUMED = 'app.resumed', 'Resumed'
    REMOVED = 'app.removed', 'Removed'
    PERMISSIONS_APPROVED = 'app.permissions_approved', 'Permissions approved'
    PROJECTS_CHANGED = 'app.projects_changed', 'Projects changed'
    TICKET_CREATED = 'ticket.created', 'Ticket created'
    TICKET_UPDATED = 'ticket.updated', 'Ticket updated'
    TICKET_DELETED = 'ticket.deleted', 'Ticket deleted'
    ARTIFACT_CREATED = 'artifact.created', 'Artifact created'
    ARTIFACT_UPDATED = 'artifact.updated', 'Artifact updated'
    ARTIFACT_DELETED = 'artifact.deleted', 'Artifact deleted'
