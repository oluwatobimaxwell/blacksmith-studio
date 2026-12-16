from django.apps import AppConfig


class SecurityConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.security'
    verbose_name = 'Security center (scans and findings)'

    def ready(self) -> None:
        from apps.sprints.services.page_views import PageViews

        from apps.security import signals
        from apps.security.services.security_page import SecurityPage

        signals.connect()
        PageViews.register(SecurityPage())
