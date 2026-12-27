"""`ProjectSession` — one of a person's chats with the teammate's Claude Code session on a project, not tied to a ticket.

Runs, waiting messages and the sandbox belong to it the way they belong to a ticket. A DevOps chat is opened from
Deployments; a code chat from the codebase studio.
"""

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.sprints.utils.enums import ProjectSessionKind


class ProjectSession(BaseModel):
    project = models.ForeignKey('projects.Project', on_delete=models.CASCADE, related_name='sessions')
    #: Who is talking to it: the session acts as them, and its turns are billed to them.
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='project_sessions')
    kind = models.CharField(max_length=16, choices=ProjectSessionKind.choices, default=ProjectSessionKind.AGENT)
    #: The teammate who answers, from the project's agents: the kind's own by default, switchable in a code chat.
    agent_slug = models.CharField(max_length=64)
    #: Where its replies are written, opened by its first turn.
    conversation = models.ForeignKey(
        'ai.Conversation', on_delete=models.SET_NULL, null=True, blank=True, related_name='project_sessions',
    )
    #: The plain chat it was started from, which its first turn reads; null for one started in the studio.
    origin_conversation = models.ForeignKey(
        'ai.Conversation', on_delete=models.SET_NULL, null=True, blank=True, related_name='studio_sessions',
    )
    #: The branch its changes to the code go on, kept from its first push; a pull request is opened from it.
    branch = models.CharField(max_length=200, blank=True, default='')
    #: The branch its own is cut from and its pull request goes into, chosen before its first push; '' for the
    #: repository's default.
    base_branch = models.CharField(max_length=200, blank=True, default='')
    #: Its pull request, once one is open from its branch, as a ticket keeps its own.
    github_pr_number = models.PositiveIntegerField(null=True, blank=True)
    github_pr_url = models.URLField(blank=True, default='')
    #: What it is about, in the words of its first message, for the chat's history.
    title = models.CharField(max_length=120, blank=True, default='')
    #: The latest design verdict on its change, as a ticket keeps its own: '' before any.
    design_review_result = models.CharField(max_length=20, blank=True, default='')
    #: Never shown: a chat asked from inside an artifact, whose agent answers in the artifact. Kept once the artifact
    #: is gone, so the chat stays out of sight.
    hidden = models.BooleanField(default=False)
    #: Started by Flow to move a ticket on: no person reads it as it works, so its agent asks nobody and decides itself.
    unattended = models.BooleanField(default=False)
    #: The artifact a hidden chat was asked from inside; null for every chat people see.
    artifact = models.ForeignKey(
        'projects.ProjectDocument', on_delete=models.SET_NULL, null=True, blank=True, related_name='agent_chats',
    )
    #: The Studio apps the chat works on, each a folder beside the repository in the chat's sandbox.
    apps = models.ManyToManyField('studio_apps.App', blank=True, related_name='chats')
    #: Deleted from the history: kept, for its runs and their usage, but no longer shown or chatted in.
    deleted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-updated_at']
        indexes = [models.Index(fields=['project', 'user', 'kind', '-updated_at'], name='project_session_history')]
        constraints = [
            # One live chat for each person and artifact, however fast the first asks come.
            models.UniqueConstraint(
                fields=['artifact', 'user'], condition=models.Q(deleted_at__isnull=True), name='one_live_artifact_chat',
            ),
        ]

    def __str__(self) -> str:
        return f'session on {self.project_id} for {self.user_id}'

    def linked_pull_request(self):
        """Its pull request, the one opened last, as a ticket's `linked_pull_request`; None before one."""
        from apps.github.models import PullRequest

        return PullRequest.latest_for(self)
