"""`QaCase` — one test case on a ticket's QA checklist."""

from __future__ import annotations

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.sprints.models.task import Task
from apps.sprints.models.task_run import TaskRun

__all__ = ['QaCase', 'QaCaseKind', 'QaCaseResult', 'QaCaseSource']


class QaCaseKind(models.TextChoices):
    #: One thing the ticket asks for.
    TICKET = 'ticket', 'From the ticket'
    #: Another feature that uses what changed, checked to still work.
    REGRESSION = 'regression', 'Regression check'


class QaCaseSource(models.TextChoices):
    #: Written by the QA engineer.
    AGENT = 'agent', 'QA engineer'
    #: Added by a person on the project: the owner, a QA person, anyone.
    PERSON = 'person', 'A person'


class QaCaseResult(models.TextChoices):
    UNTESTED = 'untested', 'Not tested'
    PASSED = 'passed', 'Passed'
    FAILED = 'failed', 'Failed'


class QaCase(BaseModel):
    """A thing to check before the ticket is accepted, and whether it passed.

    The checklist belongs to the ticket, not to one QA run: a round of
    fixes keeps the cases already written, adds what the new change
    needs, and clears every result, because the code under them changed.
    `run` is the run whose session wrote the case, or null for one a
    person added; `added_by` is that person. `commit_sha` is the branch's
    commit when it was written, which the next round is measured from.

    `result`, `note`, `marked_by` and `marked_at` are where the case stands
    now. Every mark, and every round that cleared one, is kept in `marks`.
    """

    task = models.ForeignKey(Task, on_delete=models.CASCADE, related_name='qa_cases', null=True, blank=True)
    #: Or the project session's, for a chat about no ticket: one of the two is set.
    session = models.ForeignKey(
        'sprints.ProjectSession',
        on_delete=models.CASCADE,
        related_name='qa_cases',
        null=True,
        blank=True,
    )
    #: On a chat's checklist, the chat's ticket the case checks; null for a case on the chat as a whole.
    ticket = models.ForeignKey(Task, on_delete=models.SET_NULL, related_name='chat_qa_cases', null=True, blank=True)
    run = models.ForeignKey(
        TaskRun,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='qa_cases',
    )
    source = models.CharField(max_length=8, choices=QaCaseSource.choices, default=QaCaseSource.AGENT)
    kind = models.CharField(max_length=12, choices=QaCaseKind.choices, default=QaCaseKind.TICKET)
    added_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='+',
    )
    position = models.PositiveIntegerField(default=0)
    title = models.CharField(max_length=200)
    #: Where it is done: the screen, route or endpoint, as the code names it.
    where = models.CharField(max_length=200, blank=True, default='')
    #: For a regression check, what changed and what else uses it.
    why = models.TextField(blank=True, default='')
    #: The files the case was written from.
    grounds = models.JSONField(default=list, blank=True)
    commit_sha = models.CharField(max_length=64, blank=True, default='')
    steps = models.TextField(blank=True, default='')
    expected = models.TextField(blank=True, default='')
    result = models.CharField(max_length=8, choices=QaCaseResult.choices, default=QaCaseResult.UNTESTED)
    #: Why it failed, in the marker's words. Blank unless it failed.
    note = models.TextField(blank=True, default='')
    marked_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='+',
    )
    marked_at = models.DateTimeField(null=True, blank=True)
    #: The agent that marked it, when no person did: the tester of an automatic Test.
    marked_by_agent_slug = models.CharField(max_length=64, blank=True, default='')
    #: The head of the ticket's pull request when it was marked, '' with none. On Flow a pass counts on that commit
    #: only: a push after it asks for the case to be run again.
    marked_on_sha = models.CharField(max_length=64, blank=True, default='')

    class Meta:
        ordering = ['position', 'created_at']
        indexes = [models.Index(fields=['task', 'position'])]

    def passed_on(self, head: str | None) -> bool:
        """Passed, and on `head` when one is given: None takes a pass on any commit."""
        return self.result == QaCaseResult.PASSED and (head is None or self.marked_on_sha == head)

    def __str__(self) -> str:
        return self.title

    def current_evidence(self) -> list:
        """The files of the result that stands, passed or failed: every mark
        since the case last changed result. Reads `marks` and their evidence
        as prefetched, newest first."""
        if self.result == QaCaseResult.UNTESTED:
            return []
        standing = []
        for mark in self.marks.all():
            if mark.result != self.result:
                break
            standing.extend(mark.evidence.all())
        return sorted(standing, key=lambda item: item.created_at)
