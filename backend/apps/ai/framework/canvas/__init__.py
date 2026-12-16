"""The canvas sandbox contract.

Lives in the framework rather than beside the tool because both sides
of the feature need it — `RenderCanvasTool` to tell the model why a
document was refused, and `CanvasExtractor` to refuse to persist one —
and the framework is the layer both can import without a cycle.
"""

from .contract import (
    SANDBOX_RULES,
    THEME_GUIDANCE,
    WIDTH_GUIDANCE,
    WIDTH_HINTS,
    sandbox_rules_text,
)
from .validator import (
    DEFAULT_CANVAS_WIDTH,
    MAX_CANVAS_WIDTH,
    MAX_HTML_CHARS,
    MAX_SUMMARY_CHARS,
    MAX_TITLE_CHARS,
    MIN_CANVAS_WIDTH,
    MIN_HTML_CHARS,
    CanvasValidator,
    CanvasVerdict,
)

__all__ = [
    'DEFAULT_CANVAS_WIDTH',
    'MAX_CANVAS_WIDTH',
    'MAX_HTML_CHARS',
    'MAX_SUMMARY_CHARS',
    'MAX_TITLE_CHARS',
    'MIN_CANVAS_WIDTH',
    'MIN_HTML_CHARS',
    'SANDBOX_RULES',
    'THEME_GUIDANCE',
    'WIDTH_GUIDANCE',
    'WIDTH_HINTS',
    'CanvasValidator',
    'CanvasVerdict',
    'sandbox_rules_text',
]
