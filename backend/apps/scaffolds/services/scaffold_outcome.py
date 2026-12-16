from dataclasses import dataclass

__all__ = ['ScaffoldOutcome']


@dataclass(frozen=True)
class ScaffoldOutcome:
    ok: bool
    reason: str = ''
    #: Another worker is writing it now, so how it ends is theirs to say.
    is_busy: bool = False
