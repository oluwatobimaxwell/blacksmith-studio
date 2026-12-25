from django.apps import AppConfig


class NotificationsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.notifications'
    label = 'notifications'

    def ready(self) -> None:
        # Importing each domain subpackage registers its handler
        # classes in the registry. The dispatcher resolves
        # event_kind → handler from there without a hard-coded switch.
        # New categories get their own subpackage and a line here; an app
        # with notices of its own keeps them in its `notifications` package
        # and imports it from its own config.
        from apps.notifications.handlers import (  # noqa: F401
            academy,
            account,
            billing,
            documents,
            flow,
            meetings,
            messaging,
            setup,
            sprints,
            standups,
            studio,
            tasks,
        )
        from apps.notifications import signals  # noqa: F401  — wires account-welcome trigger
        signals._connect_comment_signal()
        from apps.notifications.badge_signals import BadgeSignals
        BadgeSignals.connect()
