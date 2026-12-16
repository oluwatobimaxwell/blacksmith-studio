from django.db import models


class AiProviderVendor(models.TextChoices):
    OPENAI = 'openai', 'OpenAI'
    ANTHROPIC = 'anthropic', 'Anthropic'
    DEEPSEEK = 'deepseek', 'DeepSeek'
    XAI = 'xai', 'xAI'
