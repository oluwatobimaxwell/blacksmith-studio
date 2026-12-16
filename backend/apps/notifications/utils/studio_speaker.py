"""`StudioSpeaker` — who a studio email is from: the agent or the reviewer, each a role with a mark of its own, the same
the studio shows."""

from __future__ import annotations

from dataclasses import dataclass

from utils.brand import BrandAssets

__all__ = ['STUDIO_AGENT', 'STUDIO_REVIEWER', 'StudioSpeaker']


@dataclass(frozen=True)
class StudioSpeaker:
    mark: str
    label: str
    role: str

    @property
    def mark_url(self) -> str:
        return BrandAssets().mark_url(self.mark)

    @property
    def animated_mark_url(self) -> str:
        """The mark moving, beside what the speaker says."""
        return BrandAssets().mark_url(self.mark, animated=True)


STUDIO_AGENT = StudioSpeaker(mark='agent', label='Agent', role='Your studio agent')
STUDIO_REVIEWER = StudioSpeaker(mark='reviewer', label='The reviewer', role='Reviews your pull requests')
