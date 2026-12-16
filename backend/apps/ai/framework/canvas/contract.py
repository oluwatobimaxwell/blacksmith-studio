"""The sandbox contract, in the words a model reads before it writes.

`CanvasValidator` refuses what these rules forbid. This is the same
contract told ahead of time, kept in one place so a rule added to the
validator reaches every writer — the chat tool and the sidecar prompt
— or none of them.
"""

from __future__ import annotations

from apps.ai.framework.canvas.validator import DEFAULT_CANVAS_WIDTH

SANDBOX_RULES: tuple[str, ...] = (
    'Nothing external: no CDN scripts, stylesheet links, web fonts or '
    'remote images. Inline CSS in <style>, JS in <script>. Images must '
    'be inline SVG or data: URIs.',
    'No libraries exist — no React, Tailwind, D3, Chart.js. Vanilla '
    'HTML/CSS/JS only. Flexbox and grid are available; SVG suits '
    'diagrams and charts.',
    'fetch/XHR/WebSocket and localStorage/sessionStorage/cookies are '
    'blocked and throw. Keep state in variables.',
    'No <iframe>, <object>, <embed>. <form> IS allowed and submit '
    'events fire — call preventDefault() and handle it in JS, since '
    'the submission itself goes nowhere.',
    'Never ask for a password, payment detail or other real '
    'credential. Mock data only.',
)

THEME_GUIDANCE = (
    'Declare your own colours as CSS variables on `:root`, and a dark '
    'set under `[data-theme="dark"]`. The host puts `data-theme` on the '
    'root element and flips it when the reader changes theme, so both '
    'sets are read from one document — never hard-code a colour that '
    'only works one way round, and never assume which mode you opened '
    'in. Style every element from those variables, including the page '
    'background, so the document is complete on its own rather than '
    'depending on the surface it is shown in. A full-bleed UI should '
    're-declare body padding as 0 and lay out its own header, sidebar '
    'and content itself.'
)

WIDTH_GUIDANCE = (
    'Set `width` to the viewport your design assumes. It renders live '
    'in the message scaled down to fit, and the reader can expand it — '
    'so keep text large enough to survive the shrink. Height is worked '
    'out from your content; a layout built against 100vh is given a '
    'viewport of its own instead and scrolls when expanded, so either '
    'way is fine.'
)

WIDTH_HINTS = (
    f'~390 for a mobile screen, {DEFAULT_CANVAS_WIDTH} for a diagram or '
    'a plain page, 1200-1400 for a dashboard or an app with a sidebar.'
)


def sandbox_rules_text() -> str:
    return '\n'.join(f'- {rule}' for rule in SANDBOX_RULES)
