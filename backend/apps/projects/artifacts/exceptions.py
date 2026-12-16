"""Artifact errors. `ArtifactRefused`: content its type does not take, with the sentence that says why."""

__all__ = ['ArtifactRefused']


class ArtifactRefused(Exception):
    pass
