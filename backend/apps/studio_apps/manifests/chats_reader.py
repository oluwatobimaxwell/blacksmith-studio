"""`ChatsReader`: checking what an app's screens may put in a chat, the chats it may write in (`calls`) and the cards it
adds to the composer (`adds.composerCards`), saying what to fix in the developer's words."""

from __future__ import annotations

import re
from collections.abc import Collection
from typing import Any, ClassVar

from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.manifests.bundle_screen import BundleScreen
from apps.studio_apps.models.enums.app_chat_call import AppChatCall

__all__ = ['ChatsReader']


class ChatsReader:
    KIND: ClassVar[re.Pattern[str]] = re.compile(r'^[a-z][a-z0-9-]{0,39}$')
    MOST_CARDS: ClassVar[int] = 10
    LONGEST_LABEL: ClassVar[int] = 40

    def read(self, raw: dict[str, Any], files: Collection[str]) -> None:
        self._calls(raw.get('calls'))
        self._cards((raw.get('adds') or {}).get('composerCards'), files)

    @staticmethod
    def _calls(calls: Any) -> None:
        if calls is None:
            return
        if not isinstance(calls, list) or not set(calls) <= set(AppChatCall.values) or len(set(calls)) != len(calls):
            raise AppRefused('The manifest\'s "calls" must list the chats it writes in: "chat", "session", or both.')

    def _cards(self, cards: Any, files: Collection[str]) -> None:
        if cards is None:
            return
        if not isinstance(cards, list) or len(cards) > self.MOST_CARDS:
            raise AppRefused(f'The manifest\'s "adds.composerCards" must be a list of at most {self.MOST_CARDS}.')
        kinds = set()
        for card in cards:
            kind = card.get('kind') if isinstance(card, dict) else None
            if not isinstance(kind, str) or not self.KIND.match(kind):
                raise AppRefused('Each of "adds.composerCards" needs a lowercase "kind", such as "milestone".')
            if kind in kinds:
                raise AppRefused(f'"adds.composerCards" names "{kind}" twice.')
            kinds.add(kind)
            for field in ('label', 'icon'):
                value = card.get(field)
                if not isinstance(value, str) or not value.strip() or len(value) > self.LONGEST_LABEL:
                    raise AppRefused(f'The card "{kind}" needs a "{field}" of at most {self.LONGEST_LABEL} characters.')
            BundleScreen.check(card.get('ui'), files, named=f'The card "{kind}"\'s "ui"')
