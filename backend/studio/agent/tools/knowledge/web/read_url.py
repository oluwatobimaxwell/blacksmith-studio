"""`read_url` — fetch a URL the user referenced and return its text.

The paste-a-link case. Web *search* is native (the provider runs it
inline), but there's no native URL-fetch, so this client tool covers it.
Free: it's a plain SSRF-guarded HTTP GET, and the page's cost is the
tokens it adds to the turn, which the per-turn meter already bills.
"""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.ai.services.url_fetcher import WebFetcher, WebFetchError

from studio.agent.tools.base import (
    StudioContext,
    StudioTool,
    Surface,
    ToolArguments,
    ToolResult,
    checked,
)

__all__ = ['ReadUrlTool']


class ReadUrlTool(StudioTool):
    name: ClassVar[str] = 'read_url'
    description: ClassVar[str] = (
        'Fetch a public web page or document by URL and return its '
        'readable text. Use this when the user pastes a link or points '
        'you at a specific page you should read before answering. Only '
        'public http(s) URLs are allowed. To find pages you do not '
        'already have a URL for, search the web instead.'
    )
    #: The code session reads pages with its own tools.
    surfaces = frozenset({Surface.CHAT})
    #: A public page is readable wherever the chat is.
    needs = ()

    class Arguments(ToolArguments):
        url: str = Field(description='The public http(s) URL to read.')

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        url = args.url.strip()
        if not url:
            return ToolResult.refused('no_url', 'Provide a URL to read.')
        try:
            page = WebFetcher().fetch(url)
        except WebFetchError as exc:
            return ToolResult.refused('unreadable', str(exc))
        return ToolResult.ok(url=page.url, title=page.title, text=page.text)
