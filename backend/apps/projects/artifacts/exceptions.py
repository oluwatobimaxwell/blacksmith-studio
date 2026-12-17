"""Artifact errors. `ArtifactRefused`: content its type does not take, with the sentence that says why."""

__all__ = ['ArtifactRefused']

from utils.refusal import Refusal


class ArtifactRefused(Refusal):
    pass
