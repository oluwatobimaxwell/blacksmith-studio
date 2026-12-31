"""`TicketWorkspace` — the one chat a ticket is worked in, through its whole life, by its owner: the planning agent
drafts its intent and spec there, its teammate builds there, and the review shares its sandbox. The chat's sandbox is
used while it is up, resumed when it is suspended, and brought back when it was archived, so the ticket keeps one
sandbox. A new owner gets a chat of their own, and with it a new sandbox."""

from __future__ import annotations

from apps.ai.utils.chat_title import chat_title
from apps.sprints.flow.lifecycle.actions.action_refused import ActionRefused
from apps.sprints.models import ProjectSession, Task
from utils.refusal import Refusal

#: What the owner of a ticket an agent could not start on does once they have dealt with why.
RESTART = 'Then move the ticket out of this stage and back to start it again.'
#: What the owner of a ticket an agent's part of an automatic stage handed back does: unblocking starts it again.
UNBLOCK = 'Unblock the ticket to start the stage again.'


class TicketWorkspace:
    def find(self, task: Task) -> ProjectSession | None:
        """The owner's open chat on the ticket, the latest, or None."""
        from apps.sprints.services.chats.project_session_service import ProjectSessionService
        from apps.sprints.utils.enums.project_session_kind import ProjectSessionKind

        if task.assignee_user is None:
            return None
        return ProjectSessionService.worked_on(
            task.sprint.project, task.assignee_user, ProjectSessionKind.AGENT, task.pk
        ).first()

    def chat(self, task: Task) -> ProjectSession:
        """The owner's chat on the ticket, started for it when there is none yet. The ticket stays where it is."""
        from apps.sprints.services.chats.project_session_service import ProjectSessionService
        from apps.sprints.services.chats.session_tickets import SessionTickets
        from apps.sprints.utils.enums.project_session_kind import ProjectSessionKind

        found = self.find(task)
        if found is not None:
            return found
        if task.assignee_user is None:
            raise ActionRefused(
                'The ticket has no owner. Assign it to someone, then move it out of this stage and back to start.'
            )
        chat = ProjectSessionService().start_with(
            task.sprint.project,
            task.assignee_user,
            task.assignee_agent_slug or '',
            ProjectSessionKind.AGENT,
            unattended=True,
        )
        SessionTickets.attach(session=chat, task=task, user=task.assignee_user)
        chat.title = chat_title(f'{task.code}: {task.title}')
        chat.save(update_fields=['title', 'updated_at'])
        return chat

    def ask(
        self, task: Task, agent_slug: str, brief: str, *, role: str, asked: str, reports: bool = False,
    ) -> ProjectSession:
        """`agent_slug` takes a turn in the ticket's chat on `brief`, sent as the owner's message about the ticket: not
        a hand-over to build it, so it is read in any stage. The chat shows it as what Flow asked: the agent's `role`
        in a word (the tester), the stage, and `asked`, what it was asked to do in a sentence. `reports`: the chat's own
        agent is told how a stage agent's part ended, rather than a stage agent asked to do its part.

        A turn the chat refuses (no credit left, say) fails the action with the refusal's own sentence, and a stage
        agent's ticket goes back to its owner with it, so they are told why the stage stopped. A report that could not
        be sent leaves the ticket be: the stage's part is done."""
        from apps.sprints.services.chats.project_session_service import ProjectSessionService

        chat = self.chat(task)
        try:
            ProjectSessionService().send(
                chat, author=task.assignee_user, body=brief, ticket=task, hands_over=False, agent_slug=agent_slug,
                flow={'stage': task.status, 'agent': agent_slug, 'role': role, 'asked': asked, 'reports': reports},
            )
        except Refusal as refused:
            why = f'The {role} could not start. {refused.said}'
            if not reports:
                self.hand_back(task, agent_slug, f'{why} {RESTART}')
            raise ActionRefused(why) from refused
        return chat

    @staticmethod
    def hand_back(task: Task, agent_slug: str, reason: str) -> None:
        """The ticket to its owner, in `agent_slug`'s name, saying why: the stage waits on a person now. Nothing for a
        ticket with no owner."""
        from apps.sprints.flow.services.flow_block import FlowBlock
        from apps.sprints.services.actor import ActorContext

        if task.assignee_user is None:
            return
        actor = ActorContext(user=task.assignee_user, agent_slug=agent_slug)
        FlowBlock().hand_back(actor=actor, task=task, reason=reason)
