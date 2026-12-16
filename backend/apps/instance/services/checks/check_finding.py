from __future__ import annotations

from dataclasses import dataclass

from apps.instance.services.checks.check_status import CheckStatus


@dataclass(frozen=True)
class CheckFinding:
    """What one check found: its status, a short finding, and when it did
    not pass, the fix in plain words."""

    status: CheckStatus
    finding: str
    fix: str = ''

    @classmethod
    def passed(cls, finding: str) -> CheckFinding:
        return cls(CheckStatus.PASSED, finding)

    @classmethod
    def warning(cls, finding: str, fix: str) -> CheckFinding:
        return cls(CheckStatus.WARNING, finding, fix)

    @classmethod
    def failed(cls, finding: str, fix: str) -> CheckFinding:
        return cls(CheckStatus.FAILED, finding, fix)
