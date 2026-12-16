"""`DeployFailed` — a deploy that could not finish."""

from __future__ import annotations

__all__ = ['DeployFailed']


class DeployFailed(Exception):
    """Why, in a sentence for the person who deployed."""
