from enum import StrEnum


class CheckStatus(StrEnum):
    PASSED = 'passed'
    WARNING = 'warning'
    FAILED = 'failed'
