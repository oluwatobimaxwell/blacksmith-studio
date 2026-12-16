from django.apps import AppConfig


class CommentsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.comments'
    label = 'comments'

    def ready(self) -> None:
        from apps.comments import subjects  # noqa: F401
