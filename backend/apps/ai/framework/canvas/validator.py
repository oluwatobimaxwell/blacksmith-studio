"""`CanvasValidator` — the write-time rules for an agent-authored canvas.

Defence in depth, not the security control. The control is the client
sandbox: an opaque-origin iframe (`allow-scripts allow-forms`, never
`allow-same-origin`) with a `default-src 'none'` CSP, which already
blocks every construct rejected here.

The point of rejecting them at write time is feedback. A canvas that
violates the CSP does not error — it renders blank, and the model has
no way to learn why. Failing the tool call hands it a reason it can
act on while the turn is still open.

Shared by `RenderCanvasTool` (which reports the verdict to the model)
and `CanvasExtractor` (which refuses to persist a body that fails), so
the two cannot drift apart.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

#: Ceiling on one canvas document.
#:
#: Bounded by the output-token ceiling, not by taste. A turn gets
#: `ChatProfile.max_output_tokens` to cover any thinking, the whole
#: `tool_use` JSON, and the reply text beside it — so this constant is
#: only ever meaningful relative to that one, and the two have to move
#: together. The 60_000 originally allowed here was ~15_000 tokens of
#: HTML against an 8192-token budget: a promise the model could not
#: physically keep, so every attempt at a large canvas truncated
#: mid-document and had to be retried.
#:
#: At roughly four characters per token, 32_000 is ~8_000 tokens,
#: leaving about the same again for thinking and the reply within the
#: 16_000-token budget. Going higher means streaming first — see
#: `NON_STREAMING_MAX_TOKENS_CEILING`, which caps the budget at 21_333
#: regardless of what the models themselves would allow.
MAX_HTML_CHARS: int = 32_000
MIN_HTML_CHARS: int = 40
MAX_TITLE_CHARS: int = 120
MAX_SUMMARY_CHARS: int = 280

# The width a canvas is laid out at before being scaled to fit: narrow
# enough for a phone frame, wide enough for a desktop app. Clamped here
# and only here — the client renders whatever width it is given, so this
# is the single place a bad number is brought into range.
DEFAULT_CANVAS_WIDTH: int = 900
MIN_CANVAS_WIDTH: int = 280
MAX_CANVAS_WIDTH: int = 1600

# Each rule is (pattern, what to tell the model instead). Matched
# against the document with comments stripped, so a rule name quoted
# inside an explanatory comment doesn't trip its own check.
_FORBIDDEN: tuple[tuple[re.Pattern[str], str], ...] = (
    (
        re.compile(r'<\s*script[^>]*\bsrc\s*=', re.IGNORECASE),
        'external scripts cannot load — the canvas runs with no network '
        'access at all. Write the JavaScript inline in a <script> tag.',
    ),
    (
        re.compile(r'<\s*(iframe|object|embed|frame)\b', re.IGNORECASE),
        'nested frames are not allowed. Draw the content directly.',
    ),
    # `<form>` is deliberately NOT forbidden. The sandbox grants
    # `allow-forms` so submit events fire and an ordinary interface
    # behaves like one, while `form-action 'none'` refuses the
    # submission itself — so a form is real UI that cannot post
    # anywhere. See CANVAS_SANDBOX in the kit for the verification.
    (
        re.compile(r'\bsrcdoc\s*=', re.IGNORECASE),
        '`srcdoc` is not allowed.',
    ),
    (
        re.compile(
            r'<\s*link[^>]*\bhref\s*=\s*["\']?\s*(https?:)?//', re.IGNORECASE,
        ),
        'external stylesheets cannot load — the canvas runs with no '
        'network access. Write the CSS inline in a <style> tag.',
    ),
    (
        re.compile(
            r'\b(?:src|href|action|poster|data)\s*=\s*["\']?\s*'
            r'(?:https?:)?//',
            re.IGNORECASE,
        ),
        'remote URLs cannot load — the canvas runs with no network '
        'access. Inline images as `data:` URIs or draw them as SVG.',
    ),
    (
        re.compile(
            r'\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\s*\(',
        ),
        'network calls are blocked by the sandbox. Everything the '
        'canvas shows has to be baked into the document itself.',
    ),
    (
        re.compile(r'\b(localStorage|sessionStorage|indexedDB|document\.cookie)\b'),
        'storage APIs throw in the sandbox (the document has an opaque '
        'origin). Hold state in JavaScript variables instead.',
    ),
)

_COMMENTS = re.compile(r'<!--.*?-->|/\*.*?\*/', re.DOTALL)


@dataclass(frozen=True)
class CanvasVerdict:
    """The outcome of validating one canvas. `reason` is a stable slug
    the tool branches on; `message` is written at the model."""

    is_valid: bool
    reason: str = ''
    message: str = ''

    @classmethod
    def valid(cls) -> 'CanvasVerdict':
        return cls(is_valid=True)


class CanvasValidator:
    def validate(
        self, *, title: str, summary: str, html: str,
    ) -> CanvasVerdict:
        # Each rule takes only what it reads, so a signature says what
        # a rule looks at. Chained rather than dispatched through a
        # tuple: a uniform tuple would force every rule to accept — and
        # swallow — the arguments it ignores.
        return (
            self._check_title(title)
            or self._check_summary(summary)
            or self._check_size(html)
            or self._check_structure(html)
            or self._check_forbidden(html)
            or CanvasVerdict.valid()
        )

    @staticmethod
    def normalize_width(value: object) -> int:
        """The layout width to use, clamped into range.

        Clamped rather than rejected: an agent that asks for a 2000px
        dashboard has expressed something sensible about the shape of
        its interface, and failing the whole canvas over a number we
        can simply bring into range would throw away a good document
        for no reader-visible benefit. A missing or unusable value
        falls back to the default.
        """
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            return DEFAULT_CANVAS_WIDTH
        if value != value or value in (float('inf'), float('-inf')):
            return DEFAULT_CANVAS_WIDTH
        return max(MIN_CANVAS_WIDTH, min(MAX_CANVAS_WIDTH, int(value)))

    @staticmethod
    def _check_title(title: str) -> CanvasVerdict | None:
        if not title.strip():
            return CanvasVerdict(
                False, 'validation_error',
                'A canvas needs a title — it is what the reader sees in '
                'the conversation before they open it.',
            )
        if len(title) > MAX_TITLE_CHARS:
            return CanvasVerdict(
                False, 'validation_error',
                f'title must be at most {MAX_TITLE_CHARS} characters.',
            )
        return None

    @staticmethod
    def _check_summary(summary: str) -> CanvasVerdict | None:
        if len(summary) > MAX_SUMMARY_CHARS:
            return CanvasVerdict(
                False, 'validation_error',
                f'summary must be at most {MAX_SUMMARY_CHARS} characters — '
                'one line naming what the view shows.',
            )
        return None

    @staticmethod
    def _check_size(html: str) -> CanvasVerdict | None:
        if len(html) < MIN_HTML_CHARS:
            return CanvasVerdict(
                False, 'validation_error',
                'html is too short to be a real view. Send a complete '
                'self-contained document.',
            )
        if len(html) > MAX_HTML_CHARS:
            return CanvasVerdict(
                False, 'too_large',
                f'html must be at most {MAX_HTML_CHARS} characters '
                f'(this one is {len(html)}). Simplify the view or split '
                'it into two canvases.',
            )
        return None

    @staticmethod
    def _check_structure(html: str) -> CanvasVerdict | None:
        if '<' not in html:
            return CanvasVerdict(
                False, 'validation_error',
                'html must be markup, not plain text. If you only want '
                'to say something, say it in your reply instead.',
            )
        return None

    @staticmethod
    def _check_forbidden(html: str) -> CanvasVerdict | None:
        body = _COMMENTS.sub(' ', html)
        for pattern, guidance in _FORBIDDEN:
            if pattern.search(body):
                return CanvasVerdict(False, 'sandbox_violation', guidance)
        return None
