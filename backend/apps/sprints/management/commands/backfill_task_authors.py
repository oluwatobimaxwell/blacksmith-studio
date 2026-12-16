from django.core.management.base import BaseCommand

from apps.sprints.services.tasks.task_author_backfill import TaskAuthorBackfill


class Command(BaseCommand):
    help = 'Sign agent-written tasks that read as a person by the agent who wrote them. Safe to run again.'

    def handle(self, *args, **options) -> None:
        fixed = TaskAuthorBackfill().run()
        self.stdout.write(f'Signed {fixed} task(s) by their agent.')
