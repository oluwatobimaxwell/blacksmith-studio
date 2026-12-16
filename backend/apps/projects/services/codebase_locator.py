"""`CodebaseLocator` — resolves a project's clone path on the shared
workspace volume for chat-time codebase tools.

When the clone isn't present yet, kicks off a background refresh so
the next time the user asks the codebase is ready, and surfaces a
typed failure so the calling tool can render a sensible message.
"""

from __future__ import annotations

import logging
import os
from pathlib import Path

from apps.projects.models import Project

from apps.projects.services.codebase_unavailable import CodebaseUnavailable

__all__ = ['CodebaseLocator']

logger = logging.getLogger(__name__)

_WORKSPACE_ROOT = Path(
    os.environ.get('CODEBASE_WORKSPACE', '/workspace'),
)


class CodebaseLocator:
    @staticmethod
    def unusable(project: Project | None) -> CodebaseUnavailable | None:
        """The reasons a codebase cannot be read that hold however you
        mean to read it, and whether or not it is cloned.

        Separate from `resolve` because the out-of-band path wants
        exactly these and none of the rest: it runs where the
        workspace is writable and clones what it needs, so refusing on
        a missing checkout would turn a slow first answer into no
        answer at all.
        """
        if project is None:
            return CodebaseUnavailable(
                reason='no_project_in_context',
                message=(
                    'No project is attached to this conversation, so '
                    'I cannot read its codebase.'
                ),
            )
        if not project.repo_full_name:
            return CodebaseUnavailable(
                reason='no_repo_connected',
                message=(
                    'This project does not have a GitHub repo '
                    'connected yet.'
                ),
            )
        # App-install is a hard gate — the clone uses the installation
        # token, and without it every study attempt would just write
        # `snapshot.status=failed` and loop. Surface the actionable
        # reason instead of "sandbox not built yet, try again."
        if not project.github_installation_id:
            return CodebaseUnavailable(
                reason='github_app_not_installed',
                message=(
                    'The Blacksmith reviewer App is not installed on '
                    'this repo yet, so I cannot read the codebase. '
                    'Install it from the project settings.'
                ),
            )
        return None

    @staticmethod
    def resolve(project: Project | None) -> Path | CodebaseUnavailable:
        unusable = CodebaseLocator.unusable(project)
        if unusable is not None:
            return unusable

        clone_path = _WORKSPACE_ROOT / str(project.id)
        if not (clone_path / '.git').exists():
            CodebaseLocator._kick_build(project)
            return CodebaseUnavailable(
                reason='sandbox_not_built_yet',
                message=(
                    'The codebase has not been cloned into our '
                    'workspace yet. I have asked for it — try again in '
                    'a moment.'
                ),
            )
        return clone_path

    @staticmethod
    def _kick_build(project) -> None:
        """Ask for the clone and carry on. No staleness rule to
        consult: cloning is what makes it current, and the build is
        idempotent — a checkout already at HEAD is a fetch that moves
        nothing."""
        from apps.ai.tasks.build_sandbox import run_sandbox_build

        try:
            run_sandbox_build.delay(str(project.id))
        except Exception:
            logger.exception(
                'codebase chat tools: failed to ask for a build of '
                'project=%s', project.id,
            )
