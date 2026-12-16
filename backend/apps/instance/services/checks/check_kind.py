from enum import StrEnum


class CheckKind(StrEnum):
    """`REQUIRED`: the instance cannot work without it, and setup cannot
    finish while it fails. `RECOMMENDED`: a feature is off without it."""

    REQUIRED = 'required'
    RECOMMENDED = 'recommended'
