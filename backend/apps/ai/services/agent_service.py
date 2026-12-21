"""The public façade for the AI module.

Views call methods on `AgentService`; nothing else in the app imports
from the framework directly. This is the seam where "an HTTP request
arrived" meets "an agent ran inside a runner": the service owns access
checks, conversation lifecycle, and context construction.
"""

from __future__ import annotations

import logging
from datetime import timedelta
from collections.abc import Callable
from typing import Any
from uuid import UUID

from django.db import transaction
from django.db.models import Prefetch, QuerySet

from apps.projects.models import Project
from apps.users.models import CustomUser

from apps.ai.framework.context import AgentContext
from apps.ai.framework.runner import AgentRunner, SerializedEntryCache
from apps.ai.message_extras import MessageExtras
from apps.ai.models import (
    AgentRun,
    AgentRunStatus,
    ClaimCheck,
    Conversation,
    ConversationKind,
    ConversationParticipant,
    Message,
    MessageAttachment,
    MessageRole,
    ParticipantRole,
)
from django.utils import timezone

from apps.ai.models import ConversationStatus
from apps.ai.services.agent_router import AgentCandidate, AgentRouter, RoutingVia
from apps.ai.services.attachment_extraction_service import AttachmentExtractionService
from apps.ai.services.channel_routing import build_channel_routing_request
from apps.ai.services.channel_title_builder import ChannelTitleBuilder
from apps.ai.services.drafted_conversation import DraftedConversation
from apps.ai.services.conversation_authority import ConversationAuthority
from apps.ai.services.exceptions import (
    AgentNotInConversation,
    CannotRemoveLastMember,
    ConversationArchiveForbidden,
    ChannelClosed,
    ChannelOnlyOperation,
    ChannelTopicRequired,
    ConversationAccessDenied,
    DirectMessageNotAllowed,
    MemberSetupIncomplete,
    MessageEditForbidden,
    MessageEditWindowClosed,
    MessageNotEditable,
    MessageNotFound,
    NoAgentToRespond,
    RunNotResumable,
)
from apps.ai.conversation_signals import conversation_started, message_arriving
from apps.ai.framework.models.usage import TokenLedger
from apps.ai.services.message_push import broadcast_message_updated


logger = logging.getLogger(__name__)


# A RUNNING AgentRun older than this is treated as zombied — the
# runner process died mid-turn without reaching mark_failed/mark_idle.
# Sized above any normal LLM turn so slow replies don't get torn down.
_STALE_RUN_MINUTES = 5


# How long after sending a human may still edit or unsend their own DM
# message. The FE mirrors this to hide the affordance once elapsed; the
# service is the authoritative gate.
MESSAGE_EDIT_WINDOW = timedelta(minutes=10)


class AgentService:
    """Stateless façade. All methods take the caller's user explicitly so
    authorisation is never implicit.

    Two collaborators get injected for testability:
      - `ledger` — every LLM call (both the agent's main turn and the
        channel router's pick) writes one row through this.
      - `router` — picks the responder when a multi-agent channel
        message has no explicit `target_agent_slug`.
    Both default to live implementations; tests stub them out.
    """

    def __init__(
        self,
        *,
        ledger: TokenLedger | None = None,
        router: AgentRouter | None = None,
        extraction: AttachmentExtractionService | None = None,
    ) -> None:
        self._ledger = ledger or TokenLedger()
        self._router = router or AgentRouter(ledger=self._ledger)
        self._extraction = extraction or AttachmentExtractionService()

    # ── conversation lifecycle ────────────────────────────────────────

    @transaction.atomic
    def start_conversation(
        self,
        *,
        user: CustomUser,
        kind: str,
        agent_slugs: list[str],
        project_id: str | None = None,
        title: str = '',
        topic: str = '',
        extra_user_ids: list[str] | None = None,
        conversation_id: UUID | None = None,
    ) -> Conversation:
        """Create a conversation + participants + one `AgentRun` per agent.

        With `conversation_id`, the id the studio gave its draft: the conversation is made with it, or, when it is
        made already, found again (see `DraftedConversation`).

        The calling `user` is added as the owner-participant. `agent_slugs`
        are validated against the registry so a typo errors out here, not
        on the first message.

        For `kind=channel` a non-empty `topic` is required; the title is
        auto-derived from the topic (Slack-style kebab-case) when the
        caller doesn't pass one explicitly."""
        # Lazy import. The agents package transitively imports prompts,
        # which now reads from this service, so a top-level import here
        # would close a cycle.
        from apps.ai.agent_registry import agent_registry

        ConversationKind(kind)  # raises ValueError if not a valid kind
        for slug in agent_slugs:
            agent_registry.get(slug)  # raises UnknownAgentError

        topic = (topic or '').strip()
        if kind == ConversationKind.CHANNEL and not topic:
            raise ChannelTopicRequired(
                'A channel must declare a topic at creation.',
            )
        if not title and topic:
            title = ChannelTitleBuilder().build(topic)

        if conversation_id and (made := DraftedConversation.made_already(conversation_id, user, kind, project_id)):
            return made
        project = self._fetch_project_for_user(user, project_id) if project_id else None
        # A joining member must have their own archetype + focus set
        # before the EM interview, or it would calibrate against the
        # owner's identity. Owners are exempt (their identity is the
        # project's).
        if kind == ConversationKind.ONBOARDING and project is not None:
            self._require_member_setup(user, project)
        # A `one_to_one` with no agents is a human↔human DM — the other
        # person must be an active member of the (required) project.
        if kind == ConversationKind.ONE_TO_ONE and not agent_slugs:
            self._validate_human_dm(project, extra_user_ids or [])
        conversation = Conversation.objects.create(
            **({'pk': conversation_id} if conversation_id else {}),
            kind=kind,
            title=title,
            topic=topic,
            project=project,
            created_by_user=(
                user if kind == ConversationKind.CHANNEL else None
            ),
        )
        self._add_participant(conversation, user=user, role=ParticipantRole.OWNER)
        for extra_id in extra_user_ids or []:
            other = self._fetch_user(extra_id)
            self._add_participant(conversation, user=other)
        for slug in agent_slugs:
            self._add_participant(conversation, agent_slug=slug)
            AgentRun.objects.create(conversation=conversation, agent_slug=slug)
        # Channels are shared team space — add every active project
        # member, not just the creator. (1:1/onboarding stay scoped to
        # the creator + `extra_user_ids`.)
        if kind == ConversationKind.CHANNEL and project is not None:
            from apps.ai.services.channel_membership import ProjectChannelMembership

            ProjectChannelMembership.add_active_members_to_channel(
                channel=conversation,
            )
        conversation_started.send(sender=AgentService, conversation=conversation, user=user)
        return conversation

    # ── joining ───────────────────────────────────────

    @staticmethod
    def _require_member_setup(user: CustomUser, project: Project) -> None:
        """Guard the onboarding interview: a joining member must have
        picked their own archetype + focus first. Owners are exempt —
        their training identity is the project's, set at creation."""
        from apps.projects.access import ProjectAccess

        if project.user_id == user.pk:
            return
        membership = ProjectAccess.membership_for(user, project)
        if membership is None or not (
            membership.archetype and membership.specialization
        ):
            raise MemberSetupIncomplete(
                'Pick your archetype and focus before starting the '
                'interview.',
            )

    # ── messaging ─────────────────────────────────────────────────────

    def send_message(
        self,
        *,
        user: CustomUser,
        conversation_id: str,
        content: str,
        target_agent_slug: str | None = None,
        attachments: list[Any] | None = None,
        on_user_message: Callable[[Message], None] | None = None,
    ) -> Message:
        """Post a user message and let the targeted agent respond.

        `on_user_message` runs on the saved user message before the agent
        is asked, for a caller that has something to tie to it.

        `target_agent_slug` is optional in the single-agent case — we'll
        pick the lone agent for you. Required when more than one agent
        is in the conversation. `attachments` is an optional list of
        uploaded files (`UploadedFile`-shaped) to persist alongside
        the user message."""
        conversation = self._fetch_conversation_for_user(user, conversation_id)
        if conversation.status == ConversationStatus.CLOSED:
            raise ChannelClosed(
                'This channel is closed. Reopen or start a new one to '
                'keep the conversation going.',
            )
        # Human↔human DM — no agents in the conversation, so there's no
        # LLM turn: just persist the message. The recipient sees it on
        # their next poll (chat isn't websocket-realtime).
        if not conversation.participants.exclude(agent_slug='').exists():
            return self._send_human_message(
                user=user,
                conversation=conversation,
                content=content,
                uploads=attachments or [],
            )
        target_agent_slug = self._auto_select_target(
            user=user,
            conversation=conversation,
            content=content,
            target_agent_slug=target_agent_slug,
        )
        agent_run = self._resolve_target_run(conversation, target_agent_slug)
        self._ensure_run_acceptable(agent_run)

        from apps.ai.agent_registry import agent_registry  # lazy, same cycle reason

        agent = agent_registry.get(agent_run.agent_slug)()
        message_arriving.send(sender=AgentService, conversation=conversation, user=user, ledger=self._ledger)
        ctx = AgentContext(
            user=user,
            project=conversation.project,
            conversation=conversation,
            run=agent_run,
        )
        runner = AgentRunner(agent, ctx, ledger=self._ledger)
        runner_blocks = self._build_user_content_blocks(content)
        uploads = attachments or []
        def after_user_message(msg: Message) -> None:
            if uploads:
                self._attach_files(msg, uploads)
            if on_user_message:
                on_user_message(msg)

        final = runner.execute(
            runner_blocks,
            after_user_message=after_user_message if (uploads or on_user_message) else None,
        )
        # The user is necessarily looking at the conversation when they
        # post — advance their last_read_at past the agent's reply so
        # the badge clears cleanly on the next unread query.
        ConversationParticipant.objects.filter(
            conversation=conversation, user=user,
        ).update(last_read_at=timezone.now())
        return final

    @staticmethod
    def _build_user_content_blocks(content: str) -> list[dict[str, Any]]:
        """The blocks persisted for one user turn — their typed text,
        and nothing else.

        Attachment bodies deliberately do not land here. They're read
        out of storage and inflated into the request by
        `AttachmentInflater` at history-serialisation time, under a
        budget. Persisting them meant the client rendered a whole
        markdown file as the user's own chat bubble, and every later
        turn re-sent it to the model."""
        trimmed = (content or '').strip()
        return [{'type': 'text', 'text': trimmed}] if trimmed else []

    def _attach_files(
        self, message: Message, uploaded_files: list[Any],
    ) -> None:
        """Persist the uploads, then convert what can be converted.
        Runs here rather than in the background because this is the turn
        that asked about the file — a job landing after the model call
        would hand it a filename on exactly the message that needed the
        contents."""
        created = [
            MessageAttachment.objects.create(
                message=message,
                file=f,
                original_name=getattr(f, 'name', '') or '',
                content_type=getattr(f, 'content_type', '') or '',
                size=getattr(f, 'size', 0) or 0,
            )
            for f in uploaded_files
        ]
        self._extraction.extract_many(created)
        if created:
            # A fresh attachment competes for `AttachmentInflater`'s
            # newest-first budget against every other attachment in the
            # conversation, which can change what an OLDER message's
            # cached entry should contain — not just add a new one.
            SerializedEntryCache.invalidate(message.conversation_id)

    def _send_human_message(
        self,
        *,
        user: CustomUser,
        conversation: Conversation,
        content: str,
        uploads: list[Any],
    ) -> Message:
        """Persist one human's DM turn. No agent, no LLM — just the
        message. `Message.save()` bumps `last_message_at`, so the
        recipient's unread flips on their next read."""
        text = (content or '').strip()
        if not text and not uploads:
            raise DirectMessageNotAllowed(
                'A message needs text or an attachment.',
            )
        message = Message.objects.create(
            conversation=conversation,
            role=MessageRole.USER,
            content_blocks=[{'type': 'text', 'text': text}] if text else [],
            sender_user=user,
            produced_by_run=None,
        )
        if uploads:
            self._attach_files(message, uploads)
        # The sender is looking at the thread — advance their read
        # watermark past their own message so it never reads as unread.
        ConversationParticipant.objects.filter(
            conversation=conversation, user=user,
        ).update(last_read_at=timezone.now())
        return message

    def retry_message(
        self,
        *,
        user: CustomUser,
        conversation_id: str,
        message_id: str,
        content: str | None = None,
    ) -> Message:
        """Re-run the agent on a message that never got a reply — a turn
        whose provider call failed after the message was already saved.

        Resumes the saved row instead of sending a new one, so a retry
        never leaves a duplicate in the thread. `content` rewrites the
        text first ("edit and retry")."""
        conversation = self._fetch_conversation_for_user(user, conversation_id)
        message = self._fetch_retriable_message(conversation, user, message_id)
        agent_run = self._resolve_retry_run(conversation)
        self._ensure_run_acceptable(agent_run)
        if content:
            message.content_blocks = self._build_user_content_blocks(content)
            message.edited_at = timezone.now()
            message.save(
                update_fields=['content_blocks', 'edited_at', 'updated_at'],
            )
            SerializedEntryCache.invalidate(conversation.pk)

        from apps.ai.agent_registry import agent_registry  # lazy, same cycle reason

        ctx = AgentContext(
            user=user,
            project=conversation.project,
            conversation=conversation,
            run=agent_run,
        )
        runner = AgentRunner(
            agent_registry.get(agent_run.agent_slug)(), ctx, ledger=self._ledger,
        )
        return runner.execute([], existing_message=message)

    @staticmethod
    def _fetch_retriable_message(
        conversation: Conversation, user: CustomUser, message_id: str,
    ) -> Message:
        """The caller's own live message, and the newest human turn in
        the thread. Compared against the newest *human* message rather
        than the newest row: a turn that died mid tool-loop leaves
        agent rows after it that never render as a bubble."""
        message = conversation.messages.filter(
            pk=message_id, sender_user=user, deleted_at__isnull=True,
        ).first()
        if message is None:
            raise MessageNotFound(
                f'Message {message_id} is not yours to retry.',
            )
        newest = (
            conversation.messages
            .filter(sender_user__isnull=False)
            .order_by('-created_at')
            .first()
        )
        if newest is None or newest.pk != message.pk:
            raise RunNotResumable('Only the last message can be retried.')
        return message

    def _resolve_retry_run(self, conversation: Conversation) -> AgentRun:
        """Whichever run failed. Falls back to normal targeting when
        none is marked failed — the process can die before the status
        is written."""
        failed = conversation.agent_runs.filter(
            status=AgentRunStatus.FAILED,
        ).first()
        return failed or self._resolve_target_run(conversation, None)

    # ── human message management (edit / unsend) ─────────────────────

    @transaction.atomic
    def edit_human_message(
        self,
        *,
        user: CustomUser,
        conversation_id: str,
        message_id: str,
        content: str,
    ) -> Message:
        """Rewrite the text of one's own DM turn. Only the sender, only
        in a person-to-person DM, only while it hasn't been unsent.

        The edit replaces the single text block and stamps `edited_at`;
        `Message.save()` deliberately leaves `last_message_at` untouched
        so a typo fix doesn't re-sort the thread."""
        text = (content or '').strip()
        if not text:
            raise MessageNotEditable(
                'An edited message still needs text.',
            )
        message = self._fetch_editable_human_message(
            user=user,
            conversation_id=conversation_id,
            message_id=message_id,
        )
        message.content_blocks = [{'type': 'text', 'text': text}]
        message.edited_at = timezone.now()
        message.save(update_fields=['content_blocks', 'edited_at', 'updated_at'])
        # A cached entry holds the pre-edit text; only commit the
        # invalidation once the edit itself is committed, or a rolled-
        # back edit would have invalidated a cache that was never wrong.
        # `message.conversation_id` (the FK's raw value), not the
        # `conversation_id` argument — the cache key has to match
        # exactly what `SerializedEntryCache` built it from, which is
        # `Conversation.pk` itself, not a caller-supplied string that
        # merely resolves to the same row.
        transaction.on_commit(
            lambda: SerializedEntryCache.invalidate(message.conversation_id),
        )
        broadcast_message_updated(message)
        return message

    @transaction.atomic
    def unsend_human_message(
        self, *, user: CustomUser, conversation_id: str, message_id: str,
    ) -> Message:
        """Soft-delete one's own DM turn into an "unsent" tombstone. The
        row stays (keeps thread order + attachment cleanup deterministic)
        but its content is blanked at serialization so it never reaches
        the other person again."""
        message = self._fetch_editable_human_message(
            user=user,
            conversation_id=conversation_id,
            message_id=message_id,
        )
        message.deleted_at = timezone.now()
        message.save(update_fields=['deleted_at', 'updated_at'])
        broadcast_message_updated(message)
        return message

    def _fetch_editable_human_message(
        self, *, user: CustomUser, conversation_id: str, message_id: str,
    ) -> Message:
        """Resolve a message the caller is allowed to edit / unsend, or
        raise. Guards: caller participates in the conversation, the
        conversation is a person-to-person DM (no agents), the message
        exists and isn't already unsent, and the caller is its sender."""
        conversation = self._fetch_conversation_for_user(user, conversation_id)
        if conversation.participants.exclude(agent_slug='').exists():
            raise MessageNotEditable(
                'Only messages in a direct conversation can be edited.',
            )
        try:
            message = conversation.messages.get(pk=message_id)
        except Message.DoesNotExist as exc:
            raise MessageNotFound(
                f'Message {message_id} is not in this conversation.',
            ) from exc
        if message.is_deleted:
            raise MessageNotFound('This message has already been unsent.')
        if message.sender_user_id != user.id:
            raise MessageEditForbidden(
                'You can only manage messages you sent.',
            )
        if timezone.now() - message.created_at > MESSAGE_EDIT_WINDOW:
            minutes = int(MESSAGE_EDIT_WINDOW.total_seconds() // 60)
            raise MessageEditWindowClosed(
                f'Messages can only be edited or unsent within '
                f'{minutes} minutes of sending.',
            )
        return message

    @staticmethod
    def _validate_human_dm(project, extra_user_ids: list[str]) -> None:
        """A human↔human DM is between exactly two active members of a
        project. Raises `DirectMessageNotAllowed` otherwise."""
        if project is None:
            raise DirectMessageNotAllowed(
                'Direct messages are scoped to a project.',
            )
        if len(extra_user_ids) != 1:
            raise DirectMessageNotAllowed(
                'A direct message is between exactly two people.',
            )
        is_member = project.memberships.active().filter(
            user_id=extra_user_ids[0],
        ).exists()
        if not is_member:
            raise DirectMessageNotAllowed(
                'You can only message active members of this project.',
            )

    # ── channel lifecycle ─────────────────────────────────────────────

    def close_channel(
        self, *, user: CustomUser, conversation_id: str,
    ) -> Conversation:
        """Move a channel from `open` to `closed`. Idempotent.

        Closed channels stay readable but reject new messages. There is
        no reopening, so archiving decides the fate of a shared room
        rather than taking part in it — same authority as clearing its
        history, resolved through `ConversationAuthority`."""
        convo = self._fetch_conversation_for_user(user, conversation_id)
        self._require_channel(convo)
        if convo.status == ConversationStatus.CLOSED:
            return convo
        result = ConversationAuthority().may_archive(
            user=user, conversation=convo,
        )
        if not result.state:
            raise ConversationArchiveForbidden(result.reason)
        convo.status = ConversationStatus.CLOSED
        convo.closed_at = timezone.now()
        convo.save(update_fields=['status', 'closed_at', 'updated_at'])
        return convo

    def add_channel_member(
        self,
        *,
        user: CustomUser,
        conversation_id: str,
        agent_slug: str,
    ) -> Conversation:
        """Add an agent to a channel. Idempotent. Refuses to add to a
        closed channel — reopen first or start a fresh one."""
        from apps.ai.agent_registry import agent_registry  # cycle-safe

        convo = self._fetch_conversation_for_user(user, conversation_id)
        self._require_channel(convo)
        if convo.status == ConversationStatus.CLOSED:
            raise ChannelClosed(
                'This channel is closed; cannot add members.',
            )
        agent_registry.get(agent_slug)  # raises UnknownAgentError

        already = ConversationParticipant.objects.filter(
            conversation=convo, agent_slug=agent_slug,
        ).exists()
        if already:
            return convo

        self._add_participant(convo, agent_slug=agent_slug)
        # `AgentRun` is unique per (conversation, agent_slug). If this
        # agent was removed and re-added, the historical run still
        # exists (and is referenced by past `Message.produced_by_run`
        # rows we don't want to orphan). Reuse it, and reset it to
        # IDLE so the next turn can run.
        run, created = AgentRun.objects.get_or_create(
            conversation=convo, agent_slug=agent_slug,
        )
        if not created and run.status != AgentRunStatus.IDLE:
            AgentRun.objects.filter(pk=run.pk).update(
                status=AgentRunStatus.IDLE, error_message='',
            )
        return convo

    def remove_channel_member(
        self,
        *,
        user: CustomUser,
        conversation_id: str,
        agent_slug: str,
    ) -> Conversation:
        """Remove an agent from a channel. Refuses to remove the last
        remaining member — a channel without agents can't host a
        conversation."""
        convo = self._fetch_conversation_for_user(user, conversation_id)
        self._require_channel(convo)

        agent_count = ConversationParticipant.objects.filter(
            conversation=convo,
        ).exclude(agent_slug='').count()
        if agent_count <= 1:
            raise CannotRemoveLastMember(
                'A channel must keep at least one agent.',
            )

        ConversationParticipant.objects.filter(
            conversation=convo, agent_slug=agent_slug,
        ).delete()
        return convo

    @staticmethod
    def _require_channel(conversation: Conversation) -> None:
        if not conversation.is_channel:
            raise ChannelOnlyOperation(
                f'Conversation {conversation.id} is not a channel.',
            )

    # ── reads ─────────────────────────────────────────────────────────

    def list_conversations(self, *, user: CustomUser) -> list[Conversation]:
        return list(
            Conversation.objects
            .filter(participants__user=user, hidden=False)
            .distinct()
            .order_by('-last_message_at', '-created_at'),
        )

    def get_conversation(
        self, *, user: CustomUser, conversation_id: str,
    ) -> Conversation:
        return self._fetch_conversation_for_user(user, conversation_id)

    @staticmethod
    def _fetch_conversation_for_reader(
        user: CustomUser, conversation_id: str,
    ) -> Conversation:
        """Like `_fetch_conversation_for_user`, but for reading only.

        Separate on purpose. A walkthrough is readable by the
        apprentice's instructor and writable by nobody but the people
        in it, and folding that into the participant fetch would widen
        every write path in this service at the same time.
        """
        from apps.ai.services.conversation_authority import ConversationAuthority

        conversation = (
            Conversation.objects
            .select_related('project')
            .filter(pk=conversation_id)
            .first()
        )
        if conversation is None:
            raise ConversationAccessDenied(
                f'Conversation {conversation_id} does not exist or is '
                'not yours.',
            )
        if not ConversationAuthority().may_read(
            user=user, conversation=conversation,
        ).state:
            raise ConversationAccessDenied(
                f'Conversation {conversation_id} does not exist or is '
                'not yours.',
            )
        return conversation

    def list_messages(
        self, *, user: CustomUser, conversation_id: str,
    ) -> QuerySet[Message]:
        """Newest first so page 1 always carries the latest reply.
        Callers paginate on top; the FE flattens + reverses for display."""
        conversation = self._fetch_conversation_for_reader(
            user, conversation_id,
        )
        return (
            conversation.messages
            .select_related('sender_user', 'produced_by_run')
            # What a bubble renders, loaded once for the page rather
            # than once per message.
            .prefetch_related(
                'attachments',
                Prefetch('claim_checks', queryset=ClaimCheck.objects.select_related('request')),
                'check_answer__request__claim_check',
                *MessageExtras.prefetches(),
            )
            .order_by('-created_at')
        )

    # ── read state ────────────────────────────────────────────────────

    def mark_conversation_read(
        self, *, user: CustomUser, conversation_id: str,
    ) -> Conversation:
        """Stamp the caller's `ConversationParticipant.last_read_at` so
        the unread badge clears. Idempotent — repeat calls just push
        the timestamp forward."""
        conversation = self._fetch_conversation_for_user(user, conversation_id)
        ConversationParticipant.objects.filter(
            conversation=conversation, user=user,
        ).update(last_read_at=timezone.now())
        return conversation

    # ── helpers ───────────────────────────────────────────────────────

    @staticmethod
    def _wrap_user_text(text: str) -> list[dict[str, Any]]:
        return [{'type': 'text', 'text': text}]

    @staticmethod
    def _add_participant(
        conversation: Conversation,
        *,
        user: CustomUser | None = None,
        agent_slug: str = '',
        role: str = ParticipantRole.MEMBER,
    ) -> ConversationParticipant:
        return ConversationParticipant.objects.create(
            conversation=conversation,
            user=user,
            agent_slug=agent_slug,
            role_in_convo=role,
        )

    def _auto_select_target(
        self,
        *,
        user: CustomUser,
        conversation: Conversation,
        content: str,
        target_agent_slug: str | None,
    ) -> str | None:
        """Decide which agent's slug should answer when the caller
        didn't pass one in. Single-agent: that agent. Multi-agent
        channel: ask the router, fall back to the founding agent.
        Other multi-agent flows (group meetings, kickoff): return None
        and let `_resolve_target_run` raise so the API surface stays
        unchanged."""
        if target_agent_slug:
            return target_agent_slug
        runs = list(conversation.agent_runs.all())
        if not runs:
            return None
        if len(runs) == 1:
            return runs[0].agent_slug
        if not conversation.is_channel:
            return None

        candidates = self._build_router_candidates(runs)
        decision = self._router.route(build_channel_routing_request(
            message=content,
            topic=conversation.topic or '',
            candidates=candidates,
            user=user,
            project=conversation.project,
            conversation=conversation,
        ))
        founder_slug = min(runs, key=lambda r: r.created_at).agent_slug
        if decision.via == RoutingVia.SPECIAL_EXIT:
            logger.info(
                'router picked %s for conversation %s — routing to founder %s',
                decision.slug, conversation.id, founder_slug,
            )
            return founder_slug
        if decision.slug:
            return decision.slug
        return founder_slug

    @staticmethod
    def _build_router_candidates(
        runs: list[AgentRun],
    ) -> list[AgentCandidate]:
        from apps.ai.agent_registry import agent_registry

        out: list[AgentCandidate] = []
        for run in runs:
            try:
                agent_cls = agent_registry.get(run.agent_slug)
            except Exception:  # noqa: BLE001 — unknown slug → drop
                continue
            persona = agent_cls.persona
            out.append(AgentCandidate(
                slug=run.agent_slug,
                name=persona.name,
                role=persona.role,
                intro=persona.intro,
            ))
        return out

    def _ensure_run_acceptable(self, agent_run: AgentRun) -> None:
        if agent_run.status in {AgentRunStatus.IDLE, AgentRunStatus.FAILED}:
            return
        if agent_run.status == AgentRunStatus.RUNNING:
            cutoff = timezone.now() - timedelta(minutes=_STALE_RUN_MINUTES)
            if agent_run.updated_at < cutoff:
                logger.warning(
                    'agent_service: recovering stale RUNNING agent_run=%s '
                    '(updated_at=%s)', agent_run.id, agent_run.updated_at,
                )
                AgentRun.objects.filter(pk=agent_run.pk).update(
                    status=AgentRunStatus.FAILED,
                    error_message='Recovered from stuck RUNNING state.',
                )
                agent_run.status = AgentRunStatus.FAILED
                return
        raise RunNotResumable(
            f'AgentRun {agent_run.id} is {agent_run.status}; '
            f'cannot accept a new message.',
        )

    @staticmethod
    def _resolve_target_run(
        conversation: Conversation, target_agent_slug: str | None,
    ) -> AgentRun:
        runs = list(conversation.agent_runs.all())
        if target_agent_slug:
            for run in runs:
                if run.agent_slug == target_agent_slug:
                    return run
            raise AgentNotInConversation(
                f'Agent {target_agent_slug!r} is not in this conversation.',
            )
        if len(runs) == 1:
            return runs[0]
        raise NoAgentToRespond(
            'This conversation has multiple agents; specify target_agent_slug.',
        )

    @staticmethod
    def _fetch_project_for_user(user: CustomUser, project_id: str) -> Project:
        from apps.projects.access import ProjectAccess

        try:
            return ProjectAccess.get_project(user, project_id)
        except Project.DoesNotExist as exc:
            raise ConversationAccessDenied(
                f'Project {project_id} does not exist or is not yours.',
            ) from exc

    @staticmethod
    def _fetch_user(user_id: str) -> CustomUser:
        try:
            return CustomUser.objects.get(pk=user_id)
        except CustomUser.DoesNotExist as exc:
            raise ConversationAccessDenied(
                f'User {user_id} does not exist.',
            ) from exc

    @staticmethod
    def _fetch_conversation_for_user(
        user: CustomUser, conversation_id: str,
    ) -> Conversation:
        try:
            return (
                Conversation.objects
                .filter(participants__user=user)
                .select_related('project')
                .distinct()
                .get(pk=conversation_id)
            )
        except Conversation.DoesNotExist as exc:
            raise ConversationAccessDenied(
                f'Conversation {conversation_id} does not exist or is not yours.',
            ) from exc
