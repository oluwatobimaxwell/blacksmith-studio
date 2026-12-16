"""What every "ask a model, then check what it said" pass has in common.

Two of these exist: filling a library entry for a subject the
curriculum never authored, and finding somewhere to learn one. They
differ only in what they ask for and where they put the answer.
Everything around that is identical — which model to reach for, how to
get its prose back, how to find the JSON in it, and the rule that no
URL is stored until it has actually been fetched.

That was not shared at first and the copy showed the damage you would
predict: `_text_of` had already been fixed once for reading a field
`ProviderResponse` does not have, and the fix had to be made twice.

Subclasses supply the prompt and the storage. This supplies the
plumbing, once.
"""

from __future__ import annotations

import logging
from typing import Any

logger = logging.getLogger(__name__)

# Reasoning first, then a server-side `web_search` the model reaches
# for unprompted, then the answer. Sized for all three: too low and the
# turn stops mid-search having emitted no JSON at all.
MAX_TOKENS = 4000


class WebResearchService:
    #: Named in the logs, so a pass that comes back empty says which.
    label: str = 'web research'

    def __init__(self, ai_model=None, fetcher=None) -> None:
        self._ai_model = ai_model
        self._fetcher = fetcher

    # ── the model ──────────────────────────────────────────────────

    def _ask_json(
        self, *, system: str, prompt: str, user, project,
        subject: str, max_tokens: int = MAX_TOKENS, tools: list[dict] | None = None,
    ) -> dict | None:
        """One turn, one JSON object back, or `None`.

        Every failure is `None` and logged with its context: researching
        is best effort, and a caller that gets nothing back says so to
        the apprentice rather than storing a hollow answer.
        """
        model = self._ai_model or self._default_model()
        if model is None:
            return None
        try:
            response = model.try_generate(
                user=user,
                system=system,
                messages=[{'role': 'user', 'content': [
                    {'type': 'text', 'text': prompt},
                ]}],
                tools=tools or [],
                max_tokens=max_tokens,
                project=project,
            )
        except Exception:  # noqa: BLE001 — best effort by design
            logger.exception('%s call failed for %s', self.label, subject)
            return None
        if response is None:
            logger.warning('%s got no response for %s', self.label, subject)
            return None
        if getattr(response, 'stop_reason', '') == 'max_tokens':
            # Named rather than left to look like a bad answer: a turn
            # cut off mid-thought is a budget problem, and the one
            # failure here that a ceiling change fixes.
            logger.warning(
                '%s for %s was truncated at %d tokens',
                self.label, subject, max_tokens,
            )

        data = self._find_json(response)
        if data is None:
            logger.warning('%s found no JSON for %s', self.label, subject)
        return data

    @staticmethod
    def _find_json(response) -> dict | None:
        from apps.ai.utils import find_json_object, text_from_blocks

        # `content_blocks`, not `content` — `ProviderResponse` has no
        # such field, and reading it swallowed every reply into an
        # empty string while the pass reported the subject as one
        # nobody could look up.
        return find_json_object(
            text_from_blocks(getattr(response, 'content_blocks', None)),
        )

    @staticmethod
    def _default_model():
        try:
            from apps.ai.framework.models.roles import ModelRoles

            return ModelRoles().model(ModelRoles.PREMIUM)
        except Exception:  # noqa: BLE001
            logger.exception('no model available for web research')
            return None

    # ── the web ────────────────────────────────────────────────────

    def _verified_url(self, url: Any) -> str:
        """A URL we have actually fetched, or nothing.

        The whole reason these passes exist is that a model's memory of
        where a page lives goes stale. Storing an unchecked link hands
        a future apprentice a 404 at the moment they are most stuck.

        Returns the address *after* redirects, so a page that has moved
        is stored where it actually lives now.
        """
        page = self._fetched(url)
        return page.url if page else ''

    def _fetched(self, url: Any):
        """The page at `url` with its text, or `None` when there is no
        such page to read."""
        if not isinstance(url, str) or not url.strip():
            return None
        fetcher = self._fetcher or self._default_fetcher()
        if fetcher is None:
            return None
        try:
            return fetcher.fetch(url.strip())
        except Exception:  # noqa: BLE001 — a dead link is a normal outcome
            logger.info('%s dropped unreachable url %s', self.label, url)
            return None

    @staticmethod
    def _default_fetcher():
        try:
            from apps.ai.services.url_fetcher import WebFetcher

            return WebFetcher()
        except Exception:  # noqa: BLE001
            return None
