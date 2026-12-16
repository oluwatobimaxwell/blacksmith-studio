"""One spelling of "the same words" for exact-quote checks."""

from __future__ import annotations

import re

__all__ = ['normalize_quote', 'passage_found', 'quote_word_count']

_WORD = re.compile(r'\w+')


def normalize_quote(text: str) -> str:
    """The words alone, in order. Case, punctuation, quote and dash
    styles, and the spacing a page's markup leaves behind never decide
    whether somebody said something."""
    return ' '.join(_WORD.findall((text or '').casefold()))


def quote_word_count(text: str) -> int:
    return len(normalize_quote(text).split())


def passage_found(passage: str, text: str, *, min_share: float = 0.6, run: int = 4) -> bool:
    """Whether most of a quoted passage is on a page.

    A model copying from a page drops a word, joins two sentences or
    trims an ellipsis, so an exact match rejects real quotes. Comparing
    runs of four words keeps that leeway while a passage the page never
    held still fails: its runs are not there."""
    words = normalize_quote(passage).split()
    if not words:
        return False
    if len(words) < run:
        return normalize_quote(passage) in normalize_quote(text)
    page = normalize_quote(text).split()
    page_runs = {tuple(page[i:i + run]) for i in range(len(page) - run + 1)}
    runs = [tuple(words[i:i + run]) for i in range(len(words) - run + 1)]
    return sum(r in page_runs for r in runs) / len(runs) >= min_share
