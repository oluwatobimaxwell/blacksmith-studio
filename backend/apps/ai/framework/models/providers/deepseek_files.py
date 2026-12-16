"""`DeepSeekFileStore` — the Files API behind DeepSeek's Anthropic-compatible
endpoint: the same upload, reference and delete calls, against DeepSeek,
with the id kept in its own column."""

from __future__ import annotations

from apps.ai.framework.models.providers.anthropic_files import AnthropicFileStore

__all__ = ['DeepSeekFileStore']

#: DeepSeek's Anthropic-compatible endpoint; the provider imports it from here.
DEEPSEEK_BASE_URL = 'https://api.deepseek.com/anthropic'


class DeepSeekFileStore(AnthropicFileStore):
    FILE_ID_FIELD = 'deepseek_file_id'
    API_KEY_SETTING = 'DEEPSEEK_API_KEY'
    BASE_URL = DEEPSEEK_BASE_URL
