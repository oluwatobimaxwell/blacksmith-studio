"""`AiProbe`: the AI step's test, one small call per key given.

DeepSeek is checked on both paths the instance uses: its own API (chat and
planning) and its Anthropic-compatible endpoint, which agents' coding in the
sandboxes goes through. Anthropic and OpenAI are checked only when given.
"""

from __future__ import annotations

import logging

import requests

from apps.ai.framework.models.providers.deepseek_files import DEEPSEEK_BASE_URL
from utils.instance import InstanceValues

from apps.instance.services.checks.check_finding import CheckFinding

logger = logging.getLogger(__name__)

DEEPSEEK_MODELS_URL = 'https://api.deepseek.com/models'
#: The cheapest model, for a one-token reply.
DEEPSEEK_PROBE_MODEL = 'deepseek-v4-flash'
OPENAI_MODELS_URL = 'https://api.openai.com/v1/models'
TIMEOUT_SECONDS = 15


class AiProbe:
    def run(self) -> CheckFinding:
        problems = [problem for problem in map(self._safely, (self._deepseek, self._anthropic, self._openai)) if problem]
        if problems:
            finding, fix = problems[0]
            return CheckFinding.failed(finding, fix)
        return CheckFinding.passed('Every key given answers.')

    @staticmethod
    def _safely(probe) -> tuple[str, str] | None:
        try:
            return probe()
        except requests.RequestException:
            logger.warning('ai check: a provider could not be reached', exc_info=True)
            return 'An AI provider could not be reached.', 'Check this server can reach the internet.'

    def _deepseek(self) -> tuple[str, str] | None:
        key = InstanceValues.get('DEEPSEEK_API_KEY')
        fix = 'Check the key at platform.deepseek.com, and that the account has a balance.'
        if not key:
            return 'No DeepSeek key is saved.', 'Paste a key from platform.deepseek.com, API keys.'
        listed = requests.get(DEEPSEEK_MODELS_URL, headers={'Authorization': f'Bearer {key}'}, timeout=TIMEOUT_SECONDS)
        if listed.status_code != 200:
            return f'DeepSeek refused the key ({listed.status_code}).', fix
        try:
            self._anthropic_client(key, DEEPSEEK_BASE_URL).messages.create(
                model=DEEPSEEK_PROBE_MODEL, max_tokens=1, messages=[{'role': 'user', 'content': 'Hi'}],
            )
        except Exception:  # noqa: BLE001 — any failure is the finding
            logger.warning("ai check: DeepSeek's Anthropic-compatible endpoint failed", exc_info=True)
            return "DeepSeek's coding endpoint refused the key.", fix
        return None

    def _anthropic(self) -> tuple[str, str] | None:
        key = InstanceValues.get('ANTHROPIC_API_KEY')
        if not key:
            return None
        try:
            self._anthropic_client(key).models.list(limit=1)
        except Exception:  # noqa: BLE001
            logger.warning('ai check: Anthropic refused the key', exc_info=True)
            return 'Anthropic refused the key.', 'Check the key at console.anthropic.com, or remove it.'
        return None

    @staticmethod
    def _openai() -> tuple[str, str] | None:
        key = InstanceValues.get('OPENAI_API_KEY')
        if not key:
            return None
        listed = requests.get(OPENAI_MODELS_URL, headers={'Authorization': f'Bearer {key}'}, timeout=TIMEOUT_SECONDS)
        if listed.status_code != 200:
            return (
                f'OpenAI refused the key ({listed.status_code}).',
                'Check the key at platform.openai.com, or remove it.',
            )
        return None

    @staticmethod
    def _anthropic_client(key: str, base_url: str | None = None):
        from anthropic import Anthropic

        return Anthropic(api_key=key, base_url=base_url, timeout=TIMEOUT_SECONDS, max_retries=0)
