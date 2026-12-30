"""`PullPastTest` — out of Test into Deploy once every test case passed."""

from __future__ import annotations

from apps.sprints.flow.services.pulls.pull_past_check import PullPastCheck
from apps.sprints.models import Task, TaskStatus


class PullPastTest(PullPastCheck):
    source = TaskStatus.TEST
    target = TaskStatus.DEPLOY

    def passed_to(self, task: Task) -> str | None:
        return self.route().past_qa(task)
