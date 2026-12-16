"""DeepSeek model definitions.

Credit rates are Sonnet-anchored so user-facing cost-per-turn stays
consistent across providers — DeepSeek's actual $/M is ~10-20× cheaper
than Anthropic, and that gap lands as margin.

Flash is the general chat, tool-use and coding model, and the one that
reads images (~$0.15/M in, $0.6/M out); DeepSeek serves it as V4.1-Flash
under `deepseek-flash`. Pro is the older heavier variant
(~$0.435/M in, $0.87/M out), text only. Both have 1M-token context windows.
"""

from __future__ import annotations

from utils.pricing import DEEPSEEK_FLASH_CHAT, DEEPSEEK_PRO_CHAT

from apps.ai.framework.models.base import AIModel, ChatProfile

DEEPSEEK_FLASH = AIModel(
    id='deepseek-flash',
    display_name='DeepSeek V4.1 Flash',
    vendor='deepseek',
    chat=ChatProfile(
        context_window=1_000_000, supports_vision=True, **DEEPSEEK_FLASH_CHAT,
    ),
)

DEEPSEEK_V4_PRO = AIModel(
    id='deepseek-v4-pro',
    display_name='DeepSeek V4 Pro',
    vendor='deepseek',
    chat=ChatProfile(
        context_window=1_000_000, supports_vision=False, **DEEPSEEK_PRO_CHAT,
    ),
)

__all__ = ['DEEPSEEK_FLASH', 'DEEPSEEK_V4_PRO']
