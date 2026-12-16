"""Every model's credit rates keep the margin `MAX_PROVIDER_USD_PER_CREDIT`
promises: no token class may cost us more per credit than that."""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.ai.framework.models import catalog
from utils.pricing import MAX_PROVIDER_USD_PER_CREDIT


def chat_models():
    return [m for m in (getattr(catalog, name) for name in catalog.__all__) if m.chat is not None]


class PricingMarginTests(SimpleTestCase):
    def test_should_keep_every_chat_token_class_above_the_margin_floor(self) -> None:
        for model in chat_models():
            chat = model.chat
            classes = {
                'input': (chat.usd_per_kilo_input, chat.credits_per_kilo_input),
                'output': (chat.usd_per_kilo_output, chat.credits_per_kilo_output),
                'cached input': (chat.usd_per_kilo_cached_input or 0.1 * chat.usd_per_kilo_input, chat.cached_input_credit_rate),
            }
            for token_class, (usd, credits) in classes.items():
                if credits == 0:
                    continue
                with self.subTest(model=model.id, tokens=token_class):
                    self.assertLessEqual(usd / credits, MAX_PROVIDER_USD_PER_CREDIT)
