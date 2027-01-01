"""`ProviderError` — what the person is told when the model's provider refused a reply. The provider's own words carry
its internals (status codes, request ids, our links), so they go to the log, never to the chat."""

from __future__ import annotations

import logging
import re

__all__ = ['ProviderError']

logger = logging.getLogger(__name__)


class ProviderError:
    #: How the CLI words a reply the provider refused.
    REFUSAL = re.compile(r'^\s*API Error\b')

    PICTURE = (
        'A picture in this chat could not be opened, so I could not reply. Send it again, or start a new chat '
        'without it.'
    )
    BUSY = 'The AI service is busy right now. Try again in a minute.'
    SETUP = 'The AI service for this Studio is not set up correctly. Contact your Studio administrator.'
    DOWN = 'The AI service had a problem answering. Try again in a moment.'
    OTHER = (
        'Something went wrong with this reply. Try again, and if it keeps happening, contact your Studio administrator.'
    )

    #: The sentence for what the provider's words say, the first that matches.
    BY_WORDS = (
        (re.compile(r'image', re.IGNORECASE), PICTURE),
        (re.compile(r'\b429\b|rate.?limit', re.IGNORECASE), BUSY),
        (re.compile(r'\b40[13]\b|credit balance|api key', re.IGNORECASE), SETUP),
        (re.compile(r'\b5\d\d\b|overloaded', re.IGNORECASE), DOWN),
    )

    #: The refusals trying again does nothing for: the picture stays broken, the setup stays wrong.
    LASTING = (PICTURE, SETUP)

    @classmethod
    def passes(cls, text: str) -> bool:
        """Whether the text is a refusal that trying again may get past: the provider busy or down."""
        sentence = cls._sentence(text)
        return sentence is not None and sentence not in cls.LASTING

    @classmethod
    def for_person(cls, text: str) -> str:
        """What the agent said, or the sentence for a refusal in its place, with the provider's words logged."""
        sentence = cls._sentence(text)
        if sentence is None:
            return text
        logger.warning('The provider refused a reply: %s', text)
        return sentence

    @classmethod
    def _sentence(cls, text: str) -> str | None:
        """The sentence for the refusal the text is, or None when it is no refusal."""
        if not cls.REFUSAL.match(text):
            return None
        return next((sentence for words, sentence in cls.BY_WORDS if words.search(text)), cls.OTHER)
