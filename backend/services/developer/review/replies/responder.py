"""`ThreadResponder` — read the thread, answer it, post the answer.

Internal to the reviewer, and constructed the same way: handed a
checkout that is already current, because the whole reason this moved
off a bare language model is that it can now go and read the code
before it argues.

Handed the pull request rather than fetching it: the reviewer that
builds this has already read it, and asking GitHub twice for one
answer invites the two copies to disagree.

Returns the body it posted, or `None` when there was nothing to answer
or nothing came back. Neither is an error — a thread whose last word
is ours needs no reply, and a reviewer with nothing to add should say
nothing rather than fill the space.
"""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Any

from pydantic import BaseModel

from services.developer.review.replies.prompt import ReplyPrompt
from services.developer.review.replies.thread import Thread

__all__ = ['ReplyResponse', 'ThreadResponder']

logger = logging.getLogger(__name__)


class ReplyResponse(BaseModel):
    body: str


class ThreadResponder:
    def __init__(
        self,
        *,
        github,
        agent,
        cwd: Path,
        pull_request,
        pr_number: int,
        bot_login: str,
        max_comments: int,
        persona: str = '',
        spend=None,
    ) -> None:
        self._github = github
        self._agent = agent
        self._cwd = cwd
        self._pull_request = pull_request
        self._number = pr_number
        self._bot_login = bot_login
        self._max_comments = max_comments
        self._persona = persona
        self._spend = spend

    def respond(self) -> str | None:
        thread = self._thread()
        if not thread:
            logger.info('reply: nothing to answer on PR #%s', self._number)
            return None
        if self.is_ours(thread, self._bot_login):
            # Answering ourselves is the failure mode worth being
            # most careful about: two agents in a thread will talk
            # until someone stops them, and here both are us.
            logger.info(
                'reply: last word on PR #%s is already ours', self._number,
            )
            return None

        body = self._compose(thread)
        if not body:
            return None
        return body if self._post(body) else None

    # ── pure ───────────────────────────────────────────────────────

    @staticmethod
    def is_ours(thread: Thread, bot_login: str) -> bool:
        last = thread.last
        return last is not None and last.author == bot_login

    @staticmethod
    def _body(answer: Any) -> str:
        if not isinstance(answer, dict):
            return ''
        return str(answer.get('body') or '').strip()

    # ── internals ──────────────────────────────────────────────────

    def _thread(self) -> Thread:
        try:
            comments = self._github.issue_comments(self._number)
        except Exception:
            logger.exception(
                'reply: could not read the thread on PR #%s', self._number,
            )
            return Thread()
        return Thread.of(comments, limit=self._max_comments)

    def _compose(self, thread: Thread) -> str:
        try:
            answer = self._agent.ask_json(
                cwd=self._cwd,
                prompt=ReplyPrompt.build(
                    thread=thread,
                    pr_number=self._number,
                    pr_title=getattr(self._pull_request, 'title', '') or '',
                    pr_body=getattr(self._pull_request, 'body', '') or '',
                    bot_login=self._bot_login,
                    persona=self._persona,
                ),
                schema=ReplyResponse.model_json_schema(),
                **(self._spend.kwargs if self._spend else {}),
            )
        except Exception:
            logger.exception('reply: agent failed on PR #%s', self._number)
            return ''
        body = self._body(answer)
        if not body:
            logger.warning(
                'reply: nothing came back for PR #%s', self._number,
            )
        return body

    def _post(self, body: str) -> bool:
        try:
            self._github.comment(self._number, body)
        except Exception:
            logger.exception(
                'reply: could not post to PR #%s', self._number,
            )
            return False
        logger.info('reply: posted on PR #%s', self._number)
        return True
