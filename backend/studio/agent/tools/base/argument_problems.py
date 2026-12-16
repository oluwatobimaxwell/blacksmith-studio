"""`ArgumentProblems` — what was wrong with a studio tool's arguments, as the sentence the agent reads."""

from __future__ import annotations

from pydantic import ValidationError

__all__ = ['ArgumentProblems']


class ArgumentProblems:
    @staticmethod
    def describe(exc: ValidationError) -> str:
        problems = '; '.join(f"{'.'.join(map(str, each['loc'])) or 'arguments'}: {each['msg']}" for each in exc.errors())
        return f'The tool was called with arguments it does not take ({problems}). Read its description and call it again.'
