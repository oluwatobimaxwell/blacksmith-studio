"""Default channels seeded into every new project.

The "Junior IC starter" template — six rooms that map to the activities
a junior senior engineer does day-to-day:

- ``general``     — catch-all, the team room
- ``standups``    — daily rhythm
- ``help``        — explicit low-pressure questions channel
- ``planning``    — sprint shaping with leadership
- ``code-review`` — PR discussion with the specialists
- ``design``      — product/architecture decisions

The list is structured as `DefaultChannelSpec` records so a future
template system can pick a different list per archetype / experience
level without touching the seeding mechanism.

Members are referenced by `AgentRole` (not slug) so persona swaps in
the registry don't break the seed — Tunde could be replaced with a
different ``senior_be`` and the seed still picks the right teammate.

Seeding is idempotent: re-running on a project that already has a
default channel with the same title leaves the existing channel alone.
The migration backfills existing projects on first deploy.
"""

from __future__ import annotations

from dataclasses import dataclass

from apps.projects.models import Project
from apps.users.models import CustomUser

from apps.ai.agent_roles import AgentRole
from apps.ai.models import (
    Conversation,
    ConversationKind,
    ConversationParticipant,
)


@dataclass(frozen=True)
class DefaultChannelSpec:
    """Recipe for a single seeded channel.

    `slug` is internal-only (we match the existing channel on
    `title` since `Conversation` has no slug column, but `slug`
    keeps the spec list readable + future-proof for a slug column).
    """

    slug: str
    title: str
    topic: str
    member_role_keys: list[str]
    order: int


JUNIOR_IC_CHANNELS: list[DefaultChannelSpec] = [
    DefaultChannelSpec(
        slug='general',
        title='general',
        topic=(
            "The team room. Quick chats, links, half-formed thoughts, "
            "or anything that doesn't fit somewhere more specific. "
            "Everyone listens here — feel free to just think out loud."
        ),
        member_role_keys=[
            AgentRole.EM, AgentRole.STAFF, AgentRole.TL, AgentRole.PM,
            AgentRole.DESIGNER, AgentRole.SENIOR_FE, AgentRole.SENIOR_BE,
            AgentRole.SENIOR_DB, AgentRole.DEVOPS, AgentRole.QA,
            AgentRole.SECURITY,
        ],
        order=1,
    ),
    DefaultChannelSpec(
        slug='standups',
        title='standups',
        topic=(
            "Daily rhythm. What you shipped yesterday, what you're "
            "picking up today, what's in the way. Keep it short — a "
            "few lines is plenty. The team uses these to track "
            "progress, surface blockers, and nudge priorities."
        ),
        member_role_keys=[AgentRole.EM, AgentRole.TL, AgentRole.STAFF],
        order=2,
    ),
    DefaultChannelSpec(
        slug='help',
        title='help',
        topic=(
            "Stuck on anything? Ask here. There is no question too "
            "basic — that's the whole point of this room. The team "
            "meets you where you are; the right specialist will jump "
            "in based on what you're asking."
        ),
        member_role_keys=[
            AgentRole.EM, AgentRole.TL, AgentRole.STAFF,
            AgentRole.SENIOR_FE, AgentRole.SENIOR_BE, AgentRole.SENIOR_DB,
            AgentRole.DEVOPS, AgentRole.QA, AgentRole.SECURITY, AgentRole.PM,
            AgentRole.DESIGNER,
        ],
        order=3,
    ),
    DefaultChannelSpec(
        slug='planning',
        title='planning',
        topic=(
            "Where work gets scoped before it gets built. Sprint "
            "shaping, trade-off calls, and what's being picked up "
            "next. Lurk to see how seniors think through "
            "scope — half of senior engineering is the conversations "
            "that happen here."
        ),
        member_role_keys=[
            AgentRole.EM, AgentRole.TL, AgentRole.PM, AgentRole.STAFF,
        ],
        order=4,
    ),
    DefaultChannelSpec(
        slug='code-review',
        title='code-review',
        topic=(
            "PR discussions, architecture calls, and code-quality "
            "threads. Bring a question about a change, an "
            "implementation choice, or a 'why did we do it that way' "
            "moment. Specialists weigh in based on what touches their "
            "area; the TL keeps the bar consistent."
        ),
        member_role_keys=[
            AgentRole.TL, AgentRole.SENIOR_FE, AgentRole.SENIOR_BE,
            AgentRole.SENIOR_DB, AgentRole.DEVOPS,
        ],
        order=5,
    ),
    DefaultChannelSpec(
        slug='design',
        title='design',
        topic=(
            "Product shape and UX flows. How a vague idea turns into "
            "something specific and shippable. PM frames the problem, "
            "the designer sketches solutions, the TL grounds it in "
            "what's actually buildable."
        ),
        member_role_keys=[AgentRole.PM, AgentRole.DESIGNER, AgentRole.TL],
        order=6,
    ),
]


def seed_default_channels(
    *,
    project: Project,
    user: CustomUser,
) -> list[Conversation]:
    """Idempotently create the default channels for a project.

    Each spec creates a `Conversation(kind=CHANNEL, is_pinned=True,
    is_default=True)` plus participant rows for the user and every
    agent with a matching `role_key`. Channels are matched against
    existing rows by title — re-running this function on a project
    that already has the defaults is a no-op (returns the existing
    rows).

    Returns the list of `Conversation` rows that exist after the
    call, whether newly created or pre-existing, in spec order.
    """
    existing_by_title = {
        c.title: c
        for c in Conversation.objects.filter(
            project=project,
            kind=ConversationKind.CHANNEL,
            is_default=True,
        )
    }
    rows: list[Conversation] = []
    for spec in JUNIOR_IC_CHANNELS:
        existing = existing_by_title.get(spec.title)
        if existing is not None:
            rows.append(existing)
            continue
        rows.append(_create_channel(spec, project, user))
    return rows


def _create_channel(
    spec: DefaultChannelSpec,
    project: Project,
    user: CustomUser,
) -> Conversation:
    # Lazy import — `AgentRun` lives next to other models that
    # transitively pull in this service; importing at module top
    # closes a cycle during app bootstrap.
    from apps.ai.agent_registry import agent_registry
    from apps.ai.models import AgentRun

    convo = Conversation.objects.create(
        kind=ConversationKind.CHANNEL,
        title=spec.title,
        topic=spec.topic,
        project=project,
        is_pinned=True,
        is_default=True,
        # `created_by_user` stays null — these are system-seeded.
    )
    ConversationParticipant.objects.create(conversation=convo, user=user)
    # One agent can fill several of the roles, and joins once.
    for slug in dict.fromkeys(agent_registry.slug_for_role(role_key) for role_key in spec.member_role_keys):
        ConversationParticipant.objects.create(
            conversation=convo,
            agent_slug=slug,
        )
        # `AgentRun` is the row `_resolve_target_run` actually queries.
        # Without it the channel looks empty to the message pipeline
        # even though the participant rows say otherwise — same
        # invariant `start_conversation` and `add_channel_member`
        # uphold.
        AgentRun.objects.create(conversation=convo, agent_slug=slug)
    return convo
