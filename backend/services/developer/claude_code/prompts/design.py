"""`DesignPrompt` — draw a view of this project's own interface.

The answer is a canvas: one self-contained HTML document the
conversation surface runs in a sandbox with no network. The sandbox
rules are interpolated from the canvas contract rather than restated,
so the sidecar is told exactly what the validator will refuse.

The `reply` is posted as the asking agent's own words, so it is written
the way `FindPrompt` is: as the colleague who drew it, not as a report
about a tool that did.
"""

from __future__ import annotations

__all__ = ['DesignPrompt']


class DesignPrompt:
    TEMPLATE = """\
Draw this, as a screen of the application in the repository you have \
open: {brief}

First find the frontend. Look for the package manifest, the framework, \
the UI library or design system, the theme (colours, fonts, radius, \
spacing) and the app shell (navigation, header, sidebar), and read the \
components a screen like this would be built from. Base the view on \
what you find — the same shell, the same tokens, the same component \
vocabulary — so it reads as this app and not as a generic mock.

If the repository has no frontend, or none you can find, still draw \
the view and say in `reply` what you based it on instead.

Write ONE self-contained HTML document in `html`, at most {max_html} \
characters. It runs in a sandbox with no network, so it renders blank \
unless every rule holds:
{rules}
Reproduce the app's look in plain CSS; where it uses a web font, use \
the closest system font. Make it genuinely interactive: real inputs, \
buttons that do something, tabs that switch, forms that validate, \
wired with plain event listeners and local state.
{theme}
Set `width` to the viewport the design assumes: {width_hints}

`title` is a short noun phrase naming the view. `summary` is one line \
on what it shows and what the reader can do with it. `reply` is one or \
two sentences introducing the view to a colleague, written as though \
you drew it yourself: say what it is based on, and do not mention \
tools, agents, permissions or the search.
{retry}"""

    RETRY = """
A previous attempt was refused, and the new document must not repeat \
the reason: {reason}
"""

    @classmethod
    def build(cls, brief: str, *, retry_reason: str = '') -> str:
        from apps.ai.framework.canvas import (
            MAX_HTML_CHARS,
            THEME_GUIDANCE,
            WIDTH_HINTS,
            sandbox_rules_text,
        )

        return cls.TEMPLATE.format(
            brief=brief,
            max_html=MAX_HTML_CHARS,
            rules=sandbox_rules_text(),
            theme=THEME_GUIDANCE,
            width_hints=WIDTH_HINTS,
            retry=cls.RETRY.format(reason=retry_reason) if retry_reason else '',
        )
