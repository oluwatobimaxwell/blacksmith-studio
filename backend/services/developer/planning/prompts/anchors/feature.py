"""A picked feature, on its own.

For a sprint anchored to a catalogue feature with no brief written
yet: the feature is the intent, and the brief is one of the things
this run produces.

`BriefAnchor` takes a feature too — there it is a second anchor beside
an agreed brief. Here it is the only one.
"""

from __future__ import annotations

from services.developer.planning.prompts.anchors.anchor import Anchor

__all__ = ['FeatureAnchor']


class FeatureAnchor(Anchor):
    def __init__(self, feature: str) -> None:
        self._feature = feature.strip()

    @property
    def writes_brief(self) -> bool:
        return True

    def render(self) -> str:
        return '\n'.join([
            'WHAT THIS SPRINT IS FOR',
            '',
            'No brief exists yet — write one. The apprentice picked '
            'the feature below, so its outcome is the primary intent: '
            'the goal and brief you write must serve it. Use the '
            'repository to decide how far to go and in what order, '
            'never to redirect what is being built.',
            '',
            self._feature,
        ])
