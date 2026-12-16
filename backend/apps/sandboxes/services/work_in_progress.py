"""`WorkInProgress` — what an agent wrote before its run was cut short, onto its branch."""

from __future__ import annotations

import logging
from typing import Any

from services.developer.implement.landing import COMMIT_EMAIL

__all__ = ['WorkInProgress']

logger = logging.getLogger(__name__)


class WorkInProgress:
    @staticmethod
    def save(box: Any, branch: str, *, message: str, author: str, email: str = COMMIT_EMAIL, since: str = '') -> str:
        """Commit and push the container's uncommitted work, so the next
        session starts from it rather than from the last push. Answers the
        commit's sha, or '' when there was nothing to save or it could not
        be saved.

        Never raises: it runs on the way out of a run that is already
        failing, and its own failure must not replace the reason. A
        container being removed as the run is stopped may refuse; the work
        is then only as safe as it was before.

        `since` is where the run started. Commits the agent made itself are
        pushed too, though nothing is left for this to commit.
        """
        try:
            sha = box.commit_work(f'{message[:52]} (work in progress)', author=author, email=email)
            if not sha and since:
                head = box.head_sha()
                sha = head if head != since else ''
            if sha:
                box.push(branch)
                logger.info('sandbox: saved unfinished work to %s at %s', branch, sha[:7])
            return sha or ''
        except Exception:
            logger.warning('sandbox: could not save unfinished work to %s', branch, exc_info=True)
            return ''
