"""Every registered provider must actually accept the base signature.

`LLMProvider.generate` is abstract, but Python only enforces that a
subclass defines *a* method called `generate` — not that it takes the
same arguments. So adding a keyword to the base is a silent breaking
change for every provider that overrides the method and forgets it,
and the failure surfaces as a `TypeError` at runtime, from whichever
vendor happens to be configured, on whichever code path first passes
the new argument.

That has now happened twice with `cache_prefix` — once for the test
stubs, once for DeepSeek and OpenAI in production. These tests make
the next one a red build instead.
"""

from __future__ import annotations

import inspect

from django.test import SimpleTestCase

from apps.ai.framework.models.providers import _LLM_PROVIDER_BY_VENDOR, LLMProvider


def _keyword_params(func) -> dict[str, inspect.Parameter]:
    return {
        name: p
        for name, p in inspect.signature(func).parameters.items()
        if p.kind is inspect.Parameter.KEYWORD_ONLY
    }


BASE_PARAMS = _keyword_params(LLMProvider.generate)


class GenerateSignatureTests(SimpleTestCase):
    def test_should_register_at_least_one_provider(self) -> None:
        # Guards the tests below from passing vacuously if the registry
        # is ever renamed or emptied.
        self.assertTrue(_LLM_PROVIDER_BY_VENDOR)

    def test_should_accept_every_keyword_the_base_declares(self) -> None:
        for vendor, cls in _LLM_PROVIDER_BY_VENDOR.items():
            params = _keyword_params(cls.generate)
            # `**kwargs` is a legitimate way to satisfy the contract.
            takes_var_kw = any(
                p.kind is inspect.Parameter.VAR_KEYWORD
                for p in inspect.signature(cls.generate).parameters.values()
            )
            with self.subTest(vendor=vendor):
                if takes_var_kw:
                    continue
                self.assertEqual(
                    set(BASE_PARAMS) - set(params), set(),
                    f'{cls.__name__}.generate is missing keyword(s) the '
                    f'base declares — calls passing them raise TypeError.',
                )

    def test_should_keep_the_base_defaults_for_optional_keywords(self) -> None:
        # A provider that made an optional argument required would
        # break every existing caller just as loudly.
        for vendor, cls in _LLM_PROVIDER_BY_VENDOR.items():
            params = _keyword_params(cls.generate)
            for name, base in BASE_PARAMS.items():
                if base.default is inspect.Parameter.empty:
                    continue
                own = params.get(name)
                if own is None:
                    continue
                with self.subTest(vendor=vendor, param=name):
                    self.assertIsNot(own.default, inspect.Parameter.empty)

    def test_should_bind_a_full_call_for_every_provider(self) -> None:
        # The signature check above is structural; this is the thing
        # the runtime actually does.
        call = {
            'system': '',
            'messages': [],
            'tools': [],
            'max_tokens': 16,
            'tool_choice': None,
            'usage_scope': None,
            'usage_kind': None,
            'cache_prefix': True,
        }
        for vendor, cls in _LLM_PROVIDER_BY_VENDOR.items():
            with self.subTest(vendor=vendor):
                inspect.signature(cls.generate).bind(object(), **call)
