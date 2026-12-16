"""`BadgeSignals`: the rows `NotificationCountsService` counts, and who hears when one is written or deleted.

Model signals rather than calls from each domain, so a new way of saving a sprint, a doc or a note still moves the
badges; a bulk `update()` sends none and must tell `BadgeEvents` itself. Conversations are left out: their own notices
already reach each participant.
"""

from __future__ import annotations

from django.db.models.signals import post_delete, post_save

from apps.notifications.services.badge_events import BadgeEvents


class BadgeSignals:
    @classmethod
    def connect(cls) -> None:
        from apps.ai.models import Call
        from apps.projects.models import ProjectDocument, ProjectDocumentReadReceipt, ProjectNote
        from apps.sprints.models import Sprint

        # A save naming only other fields changes no count: a sprint's next ticket number, a call's timings.
        cls.watch(Sprint, cls._project, {'status'})
        cls.watch(ProjectNote, cls._project, {'state'})
        cls.watch(ProjectDocument, cls._project, None)
        cls.watch(Call, cls._meeting, {'status', 'scheduled_at', 'type'})
        # Only saved: a read is never taken back but by deleting its doc, which `_project` already tells.
        post_save.connect(cls._reader, sender=ProjectDocumentReadReceipt, dispatch_uid='notifications.badges.read', weak=False)

    @staticmethod
    def watch(model, receiver, counted: set[str] | None) -> None:
        """Has `receiver` hear of each row of a model that is deleted, or saved with a counted field; any, when None."""
        def saved(sender, instance, update_fields=None, **kwargs) -> None:
            if counted is None or update_fields is None or counted & set(update_fields):
                receiver(instance)

        def deleted(sender, instance, **kwargs) -> None:
            receiver(instance)

        uid = f'notifications.badges.{model.__name__}'
        post_save.connect(saved, sender=model, dispatch_uid=f'{uid}.saved', weak=False)
        post_delete.connect(deleted, sender=model, dispatch_uid=f'{uid}.deleted', weak=False)

    @staticmethod
    def _project(instance) -> None:
        BadgeEvents.project(instance.project_id)

    @classmethod
    def _meeting(cls, instance) -> None:
        from apps.ai.models import CallType

        if instance.type == CallType.SCHEDULED:
            cls.person(instance)

    @staticmethod
    def person(instance) -> None:
        BadgeEvents.person(instance.user_id, instance.project_id)

    @staticmethod
    def _reader(sender, instance, **kwargs) -> None:
        BadgeEvents.person(instance.user_id, instance.document.project_id)
