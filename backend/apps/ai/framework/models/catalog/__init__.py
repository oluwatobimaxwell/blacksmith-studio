"""Aggregator over every vendor's model catalog.

Adding a vendor file under this package and listing its models in
its `__all__` is enough — the registry's enumeration walks every
`AIModel` re-exported from here, no second registration step.
"""

from .anthropic import CLAUDE_HAIKU_45, CLAUDE_OPUS_47, CLAUDE_SONNET_46
from .deepseek import DEEPSEEK_FLASH, DEEPSEEK_V4_PRO
from .openai import GPT_4O, GPT_REALTIME
from .xai import GROK_VOICE

__all__ = [
    'CLAUDE_HAIKU_45',
    'CLAUDE_OPUS_47',
    'CLAUDE_SONNET_46',
    'DEEPSEEK_FLASH',
    'DEEPSEEK_V4_PRO',
    'GPT_4O',
    'GPT_REALTIME',
    'GROK_VOICE',
]
