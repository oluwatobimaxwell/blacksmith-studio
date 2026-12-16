"""A chat's name, from the first line of its first message."""

__all__ = ['chat_title']

#: How much of a chat's first message names it.
TITLE_LENGTH = 80


def chat_title(text: str) -> str:
    """The first line of what was said, cut to `TITLE_LENGTH`; '' when nothing was."""
    text = text.strip()
    return text.splitlines()[0][:TITLE_LENGTH] if text else ''
