"""`CanvasExtractor` — move canvas bodies out of `content_blocks`.

`HistorySerializer` replays every content block to the model on every
turn and every tool-loop pass. A `render_canvas` document left inside
its `tool_use` input would therefore be re-sent for the life of the
conversation — the same failure that put `MAX_TEXT_BLOCK_CHARS` in the
serializer when attachment bodies lived inline.

So the body never gets persisted where it was emitted. The block keeps
what the card needs to render (`title`, `summary`) and gains a
`canvas_id` pointing at the `MessageCanvas` row that holds the
document. History replays a reference; the client fetches the body only
when the reader opens it.

A document that fails `CanvasValidator` is dropped rather than stored —
the block carries an `error` instead, and `RenderCanvasTool` tells the
model why in the same turn.
"""

from __future__ import annotations

import copy
import uuid
from dataclasses import dataclass
from typing import TYPE_CHECKING, Any

from django.core.exceptions import ValidationError

from apps.ai.framework.canvas import CanvasValidator, CanvasVerdict

if TYPE_CHECKING:
    from apps.ai.models import Message

CANVAS_TOOL_NAME = 'render_canvas'

#: How much of a rendered document stays on the block, as the opening
#: of the real thing rather than a note about it.
#:
#: A canvas call is replayed to the model on every later turn, so
#: whatever stands in for the document becomes a worked example of the
#: model's own tool use. Two shapes have now been tried and both taught
#: the wrong lesson. Dropping `html` outright taught that the field is
#: optional, and the model started emitting canvas calls with no
#: document at all. Replacing it with a one-line note — the previous
#: `[rendered and shown to the user — body omitted here]` — was worse
#: in two ways at once, observed in production: the model read "body
#: omitted" as its own canvas having failed, apologised to the user and
#: rendered the same view three and four times over; and it copied the
#: shape, sending a fifty-character `html` that the validator refused as
#: too short, which it then retried. Eight calls in eighty seconds, six
#: refused.
#:
#: Keeping the document's own first lines fixes both. The model sees a
#: real `<!DOCTYPE html>` opening, so the example it copies is a real
#: document; and the marker says plainly that the rest was cut by the
#: transcript rather than missing from its work.
REPLAY_HEAD_CHARS = 220

REPLAY_MARKER = (
    ' …[document truncated for this transcript — it rendered in full '
    'and is on screen now. Do not send it again.]'
)

#: What a canvas call is told when the run ended before its result was
#: written. The document itself was already validated, stored and shown
#: during the write, so the one thing this must not say is that it
#: failed.
RENDERED_BEFORE_INTERRUPTION = (
    'The view rendered and is on screen for the reader. The run ended '
    'before this result was recorded, which changes nothing about the '
    'view itself — do not render it again.'
)

#: What a second canvas in the same run is told.
#:
#: The reader asked for a view, not for the same view four times, and a
#: model that has decided its last one went wrong will otherwise keep
#: paying to rewrite it — nine documents in three minutes, every one of
#: them already on screen. Rendering is therefore something a run does
#: once. This has to read as "it is already done" rather than as any
#: kind of failure, or it feeds the very loop it exists to stop.
ALREADY_RENDERED_MESSAGE = (
    'You have already rendered a view in this turn and the reader can '
    'see it. Nothing went wrong with it. Do not send it again — refer '
    'to it in your reply instead, and if it genuinely needs to change, '
    'wait for the reader to ask.'
)

#: What the model is told when the id it asked to update did not
#: resolve. The drawing is kept either way — losing it over a bad id
#: would be the wrong trade — so this reads as a correction, not a
#: refusal.
UNKNOWN_REVISION_MESSAGE = (
    'No view with that id exists in this conversation, so this was '
    'drawn as a new view. To update one, use an id from list_canvases.'
)

TRUNCATED_MESSAGE = (
    'Your canvas was cut off: the turn ran out of output tokens before '
    'the document finished, so nothing was rendered. Send it again '
    'substantially smaller — fewer rows, shorter styles, less repeated '
    'markup — and put any remaining detail in your reply instead.'
)


@dataclass(frozen=True)
class PendingCanvas:
    """A validated document waiting for the `Message` it belongs to.

    `canvas_id` is minted at rewrite time rather than taken from the
    saved row, so the block can carry its reference on the first write.
    Patching it in afterwards would mean a second `Message.save()`, and
    the embedding signal is not guarded on `created` — every extra save
    enqueues another refresh for the same row.
    """

    canvas_id: uuid.UUID
    tool_use_id: str
    title: str
    summary: str
    html: str
    design_width: int
    #: Where the agent asked for this view to be filed, as it wrote it.
    #: Unresolvable here — the extractor has the raw ids and `persist`
    #: has the message that names the project to resolve them against.
    sprint_id: str = ''
    task_id: str = ''
    #: The version this document replaces, resolved to a real row in
    #: this conversation — or None for a fresh view.
    revises_id: uuid.UUID | None = None
    version: int = 1


@dataclass(frozen=True)
class ExtractionResult:
    blocks: list[dict[str, Any]]
    canvases: list[PendingCanvas]


@dataclass(frozen=True)
class ComposedCanvas:
    """A canvas call written on the model's behalf, in the shape the
    client, the replay and the repair all already know. `canvas` is
    None when `verdict` refused the document."""

    block: dict[str, Any]
    canvas: PendingCanvas | None
    verdict: CanvasVerdict


class CanvasExtractor:
    def __init__(self, *, validator: CanvasValidator | None = None) -> None:
        self._validator = validator or CanvasValidator()

    def extract(
        self,
        blocks: list[dict[str, Any]],
        *,
        was_truncated: bool = False,
        already_rendered: bool = False,
        conversation: Any = None,
    ) -> ExtractionResult:
        """Rewrite `blocks` so no canvas body survives in them, and
        return the bodies alongside. Non-canvas blocks pass through
        untouched.

        `was_truncated` is the turn's `stop_reason == 'max_tokens'`. A
        canvas cut off mid-emission arrives with empty fields, which the
        ordinary rules diagnose as "you forgot a title" — advice that
        sends the model straight back to writing the same oversized
        document. Knowing the turn was truncated turns that into the one
        correction that actually helps.

        `conversation` is where a `revises` id may point: a view can
        only be a new version of one drawn in the same thread.
        """
        if not self.has_canvas(blocks):
            return ExtractionResult(blocks=blocks, canvases=[])

        rewritten: list[dict[str, Any]] = []
        pending: list[PendingCanvas] = []
        # A turn that emits two canvases at once meant to: they are two
        # views of one answer, decided before any result came back. What
        # is refused is a *later* turn in the same run rendering again
        # after seeing one land, which is the loop.
        rendered_before = already_rendered
        for block in blocks:
            if not self._is_canvas_block(block):
                rewritten.append(block)
                continue
            if rendered_before:
                rewritten.append(self._refuse_repeat(block))
                continue
            new_block, canvas, _ = self._rewrite(
                block, was_truncated, conversation=conversation,
            )
            rewritten.append(new_block)
            if canvas is not None:
                pending.append(canvas)
        return ExtractionResult(blocks=rewritten, canvases=pending)

    def compose(
        self,
        *,
        title: str,
        summary: str,
        html: str,
        width: int | None = None,
        sprint_id: str = '',
        task_id: str = '',
        revises: str = '',
        conversation: Any = None,
    ) -> ComposedCanvas:
        """A `render_canvas` call the model never made, written as one
        it did — for a view drawn out of band and posted into the thread
        afterwards. Ids are minted here, as canvas ids are."""
        raw: dict[str, Any] = {'title': title, 'summary': summary, 'html': html}
        if width is not None:
            raw['width'] = width
        if sprint_id:
            raw['sprint_id'] = sprint_id
        elif task_id:
            raw['task_id'] = task_id
        if revises:
            raw['revises'] = revises
        block = {
            'type': 'tool_use',
            'id': f'toolu_{uuid.uuid4().hex}',
            'name': CANVAS_TOOL_NAME,
            'input': raw,
        }
        new_block, canvas, verdict = self._rewrite(
            block, conversation=conversation,
        )
        return ComposedCanvas(block=new_block, canvas=canvas, verdict=verdict)

    @classmethod
    def _refuse_repeat(cls, block: dict[str, Any]) -> dict[str, Any]:
        """Turn a repeat render into a no-op the client shows nothing
        for. Marked apart from a validation refusal because the reader
        is not missing anything: the view they were promised is on the
        screen already, and telling them a view failed would be a lie."""
        new_block = copy.deepcopy(block)
        raw = new_block.get('input') or {}
        raw.pop('html', None)
        raw.pop('canvas_id', None)
        raw['already_rendered'] = True
        new_block['input'] = raw
        return new_block

    def persist(
        self, message: 'Message', canvases: list[PendingCanvas],
    ) -> None:
        """Create the rows the rewritten blocks already point at. The
        message needs no second write."""
        if not canvases:
            return
        from apps.ai.models import MessageCanvas

        # `create` rather than `bulk_create`: the latter skips
        # `Model.save()`, which is where `byte_size` is derived. A turn
        # carries one or two canvases, so the extra queries cost less
        # than a second place that has to remember to set it.
        for canvas in canvases:
            row = MessageCanvas.objects.create(
                id=canvas.canvas_id,
                message=message,
                tool_use_id=canvas.tool_use_id,
                title=canvas.title,
                summary=canvas.summary,
                html=canvas.html,
                design_width=canvas.design_width,
                revises_id=canvas.revises_id,
                version=canvas.version,
            )
            self._carry_filings(row)
            self._file(message, row, canvas)

    @staticmethod
    def _carry_filings(row: Any) -> None:
        """A sprint that had the old version filed against it now has
        the new one. Moved rather than copied: the sprint's list is
        about what the view is now, and two entries for one view would
        read as two views. The old version stays in its thread."""
        if row.revises_id is None:
            return
        from apps.ai.models import CanvasAttachment

        CanvasAttachment.objects.filter(canvas_id=row.revises_id).update(
            canvas=row,
        )

    @staticmethod
    def _file(
        message: 'Message', row: Any, canvas: PendingCanvas,
    ) -> None:
        """Attach the view where the agent said it belonged.

        Best effort by design. The ids come from the model, so they can
        name a sprint in another project or nothing at all — and a view
        that fails to file is still a view the reader asked for. Losing
        the drawing over a bad id would be the wrong trade, so the
        canvas stands and only the filing is dropped.
        """
        if not (canvas.sprint_id or canvas.task_id):
            return
        from apps.sprints.models import Sprint, Task

        from apps.ai.models import CanvasAttachment

        project_id = getattr(message.conversation, 'project_id', None)
        if not project_id:
            return
        run = message.produced_by_run
        agent_slug = getattr(run, 'agent_slug', '') or ''

        target = None
        field = ''
        try:
            if canvas.sprint_id:
                field = 'sprint'
                target = Sprint.objects.filter(
                    pk=canvas.sprint_id, project_id=project_id,
                ).first()
            elif canvas.task_id:
                field = 'task'
                target = Task.objects.filter(
                    pk=canvas.task_id, sprint__project_id=project_id,
                ).first()
        except (ValidationError, ValueError):
            # Not even a uuid. The model wrote something id-shaped and
            # was wrong about it, which is the same outcome as naming a
            # sprint in someone else's project.
            return
        if target is None:
            return

        CanvasAttachment.objects.get_or_create(
            canvas=row,
            **{field: target},
            **{'task' if field == 'sprint' else 'sprint': None},
            defaults={'attached_by_agent_slug': agent_slug},
        )

    @classmethod
    def replay_shape(cls, block: dict[str, Any]) -> dict[str, Any]:
        """Show a past canvas call back to the model as the call it
        actually made. The inverse of `_rewrite`, and kept beside it so
        the round trip can be read in one place.

        `_rewrite` stores a block the *client* can render: the document
        moved to its own row, a `canvas_id` left in its place. Replayed
        to the model verbatim, that shape is a worked example of its own
        tool use in which `html` is absent and an id it never wrote is
        present — so it copies the shape, emitting canvas calls with an
        invented id and no document. Those fail validation and get
        retried, which is the whole "renders a canvas several times and
        some fail" symptom.

        So the id goes — it means nothing to the model, and seeing one
        in its own past call is what taught it to invent them. `html`
        stays as the elided opening `_rewrite` kept (see
        `REPLAY_HEAD_CHARS`), so the field reads as a document that was
        truncated for the transcript rather than one that went missing.

        Blocks written before that head was kept have no `html` at all;
        they fall back to the marker alone rather than being replayed as
        a call with the field absent.
        """
        if not cls._is_canvas_block(block):
            return block
        original = block.get('input')
        if not isinstance(original, dict):
            return block
        # A view still being drawn out of band is a card to the reader
        # and a sentence to the model: replayed as a call it would look
        # like one the model made and got no answer to.
        if original.get('drawing'):
            title = str(original.get('title') or 'a view')
            return {
                'type': 'text',
                'text': f'[A view is being drawn for the reader: {title}]',
            }
        shaped = {
            key: value
            for key, value in original.items()
            if key != 'canvas_id'
        }
        if 'error' not in shaped and not shaped.get('html'):
            shaped['html'] = REPLAY_MARKER.lstrip(' …')
        return {**block, 'input': shaped}

    @classmethod
    def interrupted_outcome(cls, block: dict[str, Any] | None) -> str | None:
        """What to tell the model about a canvas call whose result was
        never written, or `None` if this is not a canvas call.

        A canvas is rendered during the write that persists the block,
        so the block already knows the answer: `error` means the
        document was refused, `already_rendered` means the run had
        rendered one already, and anything else means it is on screen.

        Read off those two markers rather than off `canvas_id`, because
        this runs on history that `replay_shape` has already been
        through and the id is stripped there — it means nothing to the
        model, and seeing one taught it to invent them.
        """
        if not block or not cls._is_canvas_block(block):
            return None
        raw = block.get('input')
        if not isinstance(raw, dict):
            return None
        if raw.get('error'):
            return str(raw['error'])
        if raw.get('already_rendered'):
            return ALREADY_RENDERED_MESSAGE
        return RENDERED_BEFORE_INTERRUPTION

    @classmethod
    def has_canvas(cls, blocks: list[dict[str, Any]]) -> bool:
        return any(cls._is_canvas_block(block) for block in blocks)

    @staticmethod
    def _is_canvas_block(block: dict[str, Any]) -> bool:
        return (
            block.get('type') == 'tool_use'
            and block.get('name') == CANVAS_TOOL_NAME
        )

    @staticmethod
    def elide(html: str) -> str:
        """The document as it is kept for replay: its own opening, then
        a marker saying where the rest went."""
        head = html[:REPLAY_HEAD_CHARS]
        return head + REPLAY_MARKER if len(html) > len(head) else html

    def _rewrite(
        self,
        block: dict[str, Any],
        was_truncated: bool = False,
        *,
        conversation: Any = None,
    ) -> tuple[dict[str, Any], PendingCanvas | None, CanvasVerdict]:
        new_block = copy.deepcopy(block)
        raw = new_block.get('input') or {}
        html = raw.pop('html', '') or ''
        # A `canvas_id` on the way in is always the model's invention —
        # ids are minted here, never supplied. Dropping it keeps a
        # refused block from carrying an id that resolves to nothing,
        # which the client would happily try to render.
        raw.pop('canvas_id', None)
        title = (raw.get('title') or '').strip()
        summary = (raw.get('summary') or '').strip()
        # Normalised here rather than trusted: the block is what the
        # client reads the layout width from, so it should never carry
        # a value the renderer would have to defend itself against.
        width = CanvasValidator.normalize_width(raw.get('width'))
        raw['title'] = title
        raw['summary'] = summary
        raw['width'] = width
        new_block['input'] = raw

        verdict = self._validator.validate(
            title=title, summary=summary, html=html,
        )
        if not verdict.is_valid:
            raw['error'] = (
                TRUNCATED_MESSAGE if was_truncated else verdict.message
            )
            return new_block, None, CanvasVerdict(
                False, verdict.reason, raw['error'],
            )
        # Where the agent asked for it to be filed. Kept on the block
        # as it was written: replaying "you filed this to that sprint"
        # is true, and it is the only record of the request if the id
        # turns out not to resolve.
        sprint_id = str(raw.get('sprint_id') or '').strip()
        task_id = str(raw.get('task_id') or '').strip()
        if sprint_id:
            raw['sprint_id'] = sprint_id
        else:
            raw.pop('sprint_id', None)
        if task_id and not sprint_id:
            raw['task_id'] = task_id
        else:
            raw.pop('task_id', None)

        asked = raw.pop('revises', None)
        revised = self._revised(asked, conversation)
        raw.pop('version', None)
        if revised is not None:
            raw['revises'] = str(revised.id)
            raw['version'] = revised.version + 1
        elif str(asked or '').strip():
            raw['revises_error'] = UNKNOWN_REVISION_MESSAGE

        canvas_id = uuid.uuid4()
        raw['canvas_id'] = str(canvas_id)
        # The document's opening stays on the block so that replaying
        # this call to the model shows it a document rather than a note
        # about one — see `REPLAY_HEAD_CHARS`. The body itself is on the
        # row the `canvas_id` points at; this is a couple of hundred
        # characters, not the thousands the whole thing would cost.
        raw['html'] = self.elide(html)
        return new_block, PendingCanvas(
            canvas_id=canvas_id,
            tool_use_id=new_block.get('id', ''),
            title=title,
            summary=summary,
            html=html,
            design_width=width,
            sprint_id=sprint_id,
            task_id=task_id if not sprint_id else '',
            revises_id=revised.id if revised is not None else None,
            version=revised.version + 1 if revised is not None else 1,
        ), verdict

    @staticmethod
    def _revised(value: Any, conversation: Any) -> Any:
        """The view a `revises` id names, followed to its latest
        version — or None, with the reason left on the block for the
        model, when it names nothing in this conversation.

        The id came from `list_canvases`, but the model may hold an
        old one: a reader who asks for a third change is still talking
        about "the dashboard", so a stale id updates the lineage rather
        than forking it.
        """
        raw = str(value or '').strip()
        if not raw:
            return None
        from apps.ai.models import MessageCanvas

        try:
            canvas = MessageCanvas.objects.filter(
                pk=raw, message__conversation=conversation,
            ).first() if conversation is not None else None
        except (ValidationError, ValueError):
            canvas = None
        if canvas is None:
            return None
        while True:
            newer = canvas.revisions.order_by('-version').first()
            if newer is None:
                return canvas
            canvas = newer
