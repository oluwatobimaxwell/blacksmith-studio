from __future__ import annotations

from dataclasses import asdict, dataclass

from apps.instance.services.checks.check_group import CheckGroup
from apps.instance.services.checks.check_kind import CheckKind
from apps.instance.services.checks.check_status import CheckStatus


@dataclass(frozen=True)
class CheckResult:
    """One check's finding, with what the check is: the row the wizard, the
    admin's Instance health page and `check_instance` each show."""

    key: str
    title: str
    group: CheckGroup
    kind: CheckKind
    status: CheckStatus
    finding: str
    fix: str

    @property
    def blocks_setup(self) -> bool:
        return self.kind is CheckKind.REQUIRED and self.status is CheckStatus.FAILED

    def as_dict(self) -> dict:
        return {**asdict(self), 'group_label': self.group.label, 'blocks_setup': self.blocks_setup}
