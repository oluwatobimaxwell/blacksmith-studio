"""Reading settings out of the environment, for Django and for the
services that run without it.

Six modules had independently grown their own way to do this, and the
spellings disagreed in a way that matters:

    os.environ.get('STANDUPS_ENABLED', 'true').lower() == 'true'
    os.environ.get(name, '').strip().lower() in {'true', '1', 'yes', 'on'}
    os.environ.get(name, '').strip().lower() not in {'false', '0', ...}

The first is the common one and the narrowest: `STANDUPS_ENABLED=yes`
reads as *disabled*, silently, and `ENABLED=True ` with a stray space
does too. Nobody would write that deliberately; it is what you get
when the same three lines are retyped in six places.

Nothing here is clever. It is one spelling, so a switch answers to
what an operator would plausibly type, and so `.strip()` is not
something each caller has to remember.

`text` is the plain string read, and it is here for the same
reason: written by hand, `os.environ.get(name, default)` hands back
the empty string a `${VAR:-}` deployment injects, and the default it
was given is never reached. Every setting in the package goes through
one of these now, which is also what keeps them visible to the deploy
guard in `tests_deploy_env.py` — that scan knows
these names, and a read spelled any other way is invisible to it.
"""

from __future__ import annotations

import os
import sys

#: What an operator writes when they mean yes, and when they mean no.
#: Deliberately generous: these are typed by hand into a deploy UI.
_TRUE = frozenset({'1', 'true', 'yes', 'on'})
_FALSE = frozenset({'0', 'false', 'no', 'off'})


def text(name: str, default: str = '') -> str:
    """A string setting, falling back to `default` when unset *or* empty.

    Empty counting as unset is the whole point. Optional values reach
    a production container as `${THING:-}`, so a deployment that has
    not set one hands the process an empty string rather than nothing
    at all — and `os.environ.get(name, default)` hands back that empty
    string, skipping the default it was given. Every fallback written
    the obvious way is one `:-` away from being quietly ignored, which
    is how an install link came to address no App.

    Trimmed for the reason `flag` trims: these are typed by hand into
    a deploy UI, and a trailing space is not a different value.
    """
    return os.environ.get(name, '').strip() or default


def flag(name: str, *, default: bool = False) -> bool:
    """A boolean switch, defaulting to `default` when unset or unclear.

    An unrecognised value falls back to the default rather than
    guessing — `ENABLED=maybe` is a typo, and resolving it to either
    answer would be inventing intent.
    """
    raw = os.environ.get(name, '').strip().lower()
    if raw in _TRUE:
        return True
    if raw in _FALSE:
        return False
    return default


def number(name: str, default: int) -> int:
    """An integer setting, defaulting when unset or unparseable.

    A bad value must not take the process down at import: settings are
    read before logging exists, so the traceback lands somewhere
    nobody is looking.
    """
    raw = os.environ.get(name, '').strip()
    try:
        return int(raw)
    except ValueError:
        return default


def real(name: str, default: float) -> float:
    """A non-negative decimal setting, defaulting when unset or
    unparseable."""
    raw = os.environ.get(name, '').strip()
    try:
        value = float(raw)
    except ValueError:
        return default
    return max(value, 0.0)


def fraction(name: str, default: float) -> float:
    """A sample rate between 0 and 1, defaulting when unset or unparseable.

    Clamped rather than rejected. Someone who writes `=2` meant "all of
    it", and refusing to boot over the typo would be a worse outcome
    than quietly reading it as 1.
    """
    raw = os.environ.get(name, '').strip()
    try:
        value = float(raw)
    except ValueError:
        return default
    return min(max(value, 0.0), 1.0)


def csv(name: str, *, default: tuple[str, ...] = ()) -> list[str]:
    """A comma-separated list, trimmed, with blanks dropped.

    Blank-dropping is the point: `HOSTS=a.dev,` and `HOSTS=` are both
    what you get from a templated deploy variable, and neither should
    produce an empty host that matches nothing.
    """
    raw = os.environ.get(name, '')
    values = [part.strip() for part in raw.split(',') if part.strip()]
    return values or list(default)


def running_tests() -> bool:
    """Whether this process is `manage.py test`.

    A handful of settings have to differ under test — the Celery
    broker and the Channels layer both need in-process backends,
    because CI has neither Redis nor a way to know it should.
    """
    return len(sys.argv) > 1 and sys.argv[1] == 'test'
