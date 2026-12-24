from django.apps import AppConfig


class SprintsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.sprints'
    verbose_name = 'Sprints & Tasks'

    def ready(self) -> None:
        from apps.sprints.comment_subjects import register as _register_task_comment_subject
        from apps.sprints.upload_owners import register as _register_upload_owners

        _register_task_comment_subject()

        _register_upload_owners()

        from apps.sprints import signals
        from apps.sprints.flow import lifecycle  # noqa: F401  registers Flow's stage classes
        from apps.sprints.services.page_views import PageViews
        from apps.sprints.services.page_views.backlog_page import BacklogPage
        from apps.sprints.services.page_views.codebase_page import CodebasePage
        from apps.sprints.services.page_views.sprint_page import SprintPage
        from apps.sprints.services.page_views.sprint_writing_page import SprintWritingPage
        from apps.sprints.services.page_views.task_page import TaskPage
        from apps.sprints.services.page_views.task_writing_page import TaskWritingPage

        signals.connect()
        for page in (SprintPage(), TaskPage(), BacklogPage(), CodebasePage(), TaskWritingPage(), SprintWritingPage()):
            PageViews.register(page)
