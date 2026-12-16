"""`page_upload` — a signed link to put a page's HTML in storage straight from the sandbox, for `write_page` to take."""

from __future__ import annotations

from typing import ClassVar

from pydantic import Field

from apps.projects.artifacts import ArtifactFiles
from apps.uploads.exceptions import UploadRefused
from apps.uploads.services.upload_grants import UploadGrants

from studio.agent.tools.base import Effect, StudioContext, StudioTool, Surface, ToolArguments, ToolResult, checked

__all__ = ['PageUploadTool']


class PageUploadTool(StudioTool):
    name: ClassVar[str] = 'page_upload'
    description: ClassVar[str] = (
        "Working in a sandbox: a signed link to put a page's HTML in storage yourself, rather than sending it in "
        '`write_page`. Write the HTML to a file, give its exact size in bytes (`wc -c < page.html`), PUT the file to '
        'the link with the headers given, within 5 minutes, then call `write_page` with the `upload_id`. At most 1 MB.'
    )
    effect = Effect.WRITE
    #: Only an agent in a sandbox has a shell to put the file from; the chat's agent sends its HTML to `write_page`.
    surfaces = frozenset({Surface.CODE})

    class Arguments(ToolArguments):
        size: int = Field(description="The file's exact size in bytes.", gt=0)

    @checked
    def act(self, ctx: StudioContext, args: Arguments, found: ToolResult) -> ToolResult:
        try:
            granted = UploadGrants().grant(
                user=ctx.user,
                purpose=ArtifactFiles.PURPOSE,
                owner_id=str(ctx.project.pk),
                name='page.html',
                content_type=ArtifactFiles.STORED_AS,
                size=args.size,
            )
        except UploadRefused as exc:
            return ToolResult.refused('upload_refused', str(exc))
        headers = ' '.join(f"-H '{name}: {value}'" for name, value in granted.headers.items())
        return ToolResult.ok(
            upload_id=str(granted.upload.pk),
            put_url=granted.put_url,
            headers=granted.headers,
            command=f"curl -sf -X PUT {headers} --data-binary @page.html '{granted.put_url}'",
        )
