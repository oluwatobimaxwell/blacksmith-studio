"""Sections that surface the project shape + its documentation.

`ProjectContextSection` is the per-project identity / state block.
`ProjectDocsSection` is the snapshot of doc rows so the model can
decide whether to call `read_project_documents` to fetch a full body.
"""

from __future__ import annotations

from apps.projects.models import Project

from apps.ai.framework.context import AgentContext
from apps.ai.framework.prompt_sections.base import PromptSection
from apps.ai.framework.prompt_sections.project_facts import project_facts


class ProjectContextSection(PromptSection):
    def render(self, ctx: AgentContext) -> str:
        project = ctx.project
        if project is None:
            return (
                'PROJECT CONTEXT\n'
                '- No project is attached. If the user brings up project '
                'work, ask which project they mean.'
            )
        lines = [
            'PROJECT CONTEXT',
            f'- Name: {project.name}.',
            *(f'- {label}: {value}.' for label, value in project_facts(ctx)),
            f'- State: {self._setup_state(project)}.',
        ]
        if project.description:
            lines.append(f'- Pitch: {project.description}')
        return '\n'.join(lines)

    @staticmethod
    def _setup_state(project: Project) -> str:
        if project.is_setup_complete:
            return 'setup complete'
        return f'still in setup ({project.get_setup_step_display()})'


class ProjectDocsSection(PromptSection):
    """Inventory of project documentation rendered into the system
    prompt — one line per doc with `kind`, `id`, `title`, and the
    one-line `summary`. Models read this at no extra tool cost and
    only call `read_project_documents` when they need the full body
    of a specific page.

    Pass an id to the tool to fetch one doc; the snapshot tells the
    agent which ids exist. Renders nothing when the project has no
    docs yet (the empty section would just be noise)."""

    # Hard ceiling on lines surfaced — at ~8 canonical kinds plus
    # freeform `other` rows, a long-running project could grow into
    # the tens. We cap at 12 to keep the prompt budget bounded.
    _MAX_ROWS = 12

    def render(self, ctx: AgentContext) -> str:
        if ctx.project is None:
            return ''
        # Lazy import — models pull in framework via the agents
        # package; resolve at call time to avoid the cycle.
        from apps.projects.models import ProjectDocument

        docs = list(
            ProjectDocument.objects
            .filter(project=ctx.project)
            .order_by('kind', '-updated_at')
            .values('id', 'kind', 'title', 'summary')[: self._MAX_ROWS + 1]
        )
        if not docs:
            return ''

        truncated = len(docs) > self._MAX_ROWS
        visible = docs[: self._MAX_ROWS]
        lines = [
            'PROJECT DOCUMENTATION (snapshot)',
            'These are the docs on this project right now. Skim them '
            'before you plan, design, or scope. Call '
            '`read_project_documents` (every agent has it) when you '
            'need the full body of a doc — the snapshot here only '
            'shows the title and one-line summary.',
        ]
        for doc in visible:
            summary = (doc['summary'] or '').strip()
            tail = f' — {summary}' if summary else ''
            lines.append(
                f"- {doc['kind']} (id={doc['id']}) — "
                f"{doc['title']}{tail}"
            )
        if truncated:
            lines.append(
                f'- … and {len(docs) - self._MAX_ROWS} more — call '
                '`read_project_documents` to see everything.'
            )
        return '\n'.join(lines)
