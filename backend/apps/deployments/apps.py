from django.apps import AppConfig


class DeploymentsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.deployments'
    verbose_name = 'Deployments'

    def ready(self) -> None:
        from apps.sprints.services.page_views import PageViews

        from apps.deployments.services.infrastructures_view import InfrastructuresView
        from apps.deployments.signals import connect

        connect()
        PageViews.register(InfrastructuresView())
