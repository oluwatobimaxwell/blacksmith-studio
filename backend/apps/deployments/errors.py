"""Why a deploy could not start."""

from __future__ import annotations

from apps.previews.services import PreviewError

__all__ = ['DeployRefused', 'ProposalRefused', 'ServerCommandRefused', 'TerminalRefused']


class DeployRefused(PreviewError):
    """Said to the person who asked: the server is offline, or what to deploy is not valid. A preview error, so the
    endpoints both share answer it the same way."""


class ServerCommandRefused(PreviewError):
    """Why a command cannot be asked for or allowed: no server, an offline one, an old runner, or it was answered."""


class TerminalRefused(PreviewError):
    """Why a terminal cannot open: not a container of the deploy being served, an offline server, or an old runner."""


class ProposalRefused(PreviewError):
    """Why the agent cannot propose a change, or why one cannot be confirmed: not allowed, not valid, or answered."""
