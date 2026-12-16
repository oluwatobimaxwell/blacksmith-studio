from django.apps import AppConfig


class ProjectsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.projects'
    verbose_name = 'Projects'

    def ready(self) -> None:
        from apps.projects import signals
        from apps.projects.upload_owners import register as _register_upload_owners

        _register_upload_owners()

        signals.connect()

        from apps.sprints.services.page_views import PageViews

        from apps.projects.services.docs_page import DocsPage
        from apps.projects.services.artifact_page import ArtifactPage

        PageViews.register(DocsPage())
        PageViews.register(ArtifactPage())
