"""`UploadOwners` — who may attach a file to what, as each owning app says.

The uploads app knows nothing of test cases or conversations. An app that
takes files registers, for its purpose, a check that a person may attach to
one of its records now, answering with the record's project.
"""

from __future__ import annotations

from typing import Any, Callable

from apps.uploads.exceptions import UploadRefused

__all__ = ['OwnerCheck', 'UploadOwners', 'only_themselves', 'owners']

#: `(user, owner_id) -> project_id`, raising `UploadRefused` when they may not.
OwnerCheck = Callable[[Any, str], str]


class UploadOwners:
    def __init__(self) -> None:
        self._checks: dict[str, OwnerCheck] = {}

    def register(self, purpose: str, check: OwnerCheck) -> None:
        self._checks[purpose] = check

    def project_for(self, purpose: str, user: Any, owner_id: str) -> str:
        check = self._checks.get(purpose)
        if check is None:
            raise UploadRefused('Files cannot be uploaded for this yet.')
        return check(user, owner_id)


def only_themselves(user: Any, owner_id: str) -> str:
    """For a file that goes on the person's own account, such as their photo
    or their CV. Filed under them, since it belongs to no project."""
    if str(owner_id) != str(user.pk):
        raise UploadRefused('You can only upload files to your own account.')
    return f'user-{user.pk}'


owners = UploadOwners()
