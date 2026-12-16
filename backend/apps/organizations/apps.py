from django.apps import AppConfig


class OrganizationsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.organizations'
    verbose_name = 'Organizations (Academies)'

    def ready(self) -> None:
        # The app's own signals, and what it does when they fire.
        from apps.organizations import receivers, signals  # noqa: F401
