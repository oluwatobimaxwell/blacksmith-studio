"""Write one ticket from a project's codebase, out of band.

Routed to the `codebase` queue for the reason `ask_codebase` is: the
run makes the checkout current first, and `/workspace` is writable
only on the codebase-explorer container.

Out of band because it takes minutes. The message goes into the thread
before any work starts and is rewritten as the run moves, ending as
the ticket's code and title — `TicketThread` owns that, including the
guarantee that a job which dies still replies.
"""

from __future__ import annotations

import logging

from celery import shared_task

logger = logging.getLogger(__name__)


@shared_task(name='ai.ticket_writing.run', queue='codebase')
def run_ticket_writing(
    *,
    conversation_id: str,
    project_id: str,
    sprint_id: str,
    ask: str,
    context: str = '',
    run_id: str = '',
    user_id: int | None = None,
) -> bool:
    """Returns whether a ticket landed. A False still leaves a message
    — the person asked, and is owed a reply either way."""
    from apps.sprints.models import Sprint

    from apps.ai.models import AgentRun, Conversation
    from apps.ai.services.ticket_writing import TicketThread

    conversation = Conversation.objects.filter(pk=conversation_id).first()
    sprint = (
        Sprint.objects.select_related('project__user')
        .filter(pk=sprint_id, project_id=project_id)
        .first()
    )
    if conversation is None or sprint is None:
        logger.warning(
            'ticket: conversation=%s sprint=%s (project=%s) missing',
            conversation_id, sprint_id, project_id,
        )
        return False

    thread = TicketThread(
        conversation,
        AgentRun.objects.filter(pk=run_id).first() if run_id else None,
    )
    landed = False
    with thread.opened():
        landed = thread.close_with(_write(sprint, ask, context, user_id, thread))
    logger.info('ticket: landed=%s conversation=%s', landed, conversation_id)
    return landed


def _write(sprint, ask: str, context: str, user_id, thread):
    """The ticket, or None with the reason logged. A refusal — a busy
    checkout, an unreachable repository — is the ordinary way this ends
    without a ticket and is not worth a traceback."""
    from apps.ai.utils.agent_actor import agent_actor_for

    from apps.ai.services.ticket_planning.planning_refused import PlanningRefused
    from apps.ai.services.ticket_planning.ticket_writer import TicketWriter

    try:
        return TicketWriter().write(
            actor=agent_actor_for(sprint.project, triggered_by_user_id=user_id),
            sprint=sprint,
            ask=ask,
            context=context,
            on_phase=thread.phase,
        )
    except PlanningRefused as exc:
        logger.warning('ticket: refused for sprint=%s — %s', sprint.id, exc)
        return None
