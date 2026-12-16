"""`CapabilityResult` — the small dataclass every capability returns."""

from __future__ import annotations

from django.test import SimpleTestCase

from utils.capabilities import CapabilityResult


class CapabilityResultTests(SimpleTestCase):
    def test_should_default_reason_to_empty_string(self) -> None:
        result = CapabilityResult(state=True)
        self.assertEqual(result.reason, '')

    def test_should_allow_helper_return_state_true_and_blank_reason(self) -> None:
        result = CapabilityResult.allow()
        self.assertTrue(result.state)
        self.assertEqual(result.reason, '')

    def test_should_deny_helper_return_state_false_with_the_message(self) -> None:
        result = CapabilityResult.deny('nope')
        self.assertFalse(result.state)
        self.assertEqual(result.reason, 'nope')

    def test_should_evaluate_truthy_for_allow(self) -> None:
        self.assertTrue(bool(CapabilityResult.allow()))

    def test_should_evaluate_falsy_for_deny(self) -> None:
        self.assertFalse(bool(CapabilityResult.deny('x')))

    def test_should_serialise_to_dict_with_state_and_reason(self) -> None:
        payload = CapabilityResult.deny('x').to_dict()
        self.assertEqual(payload, {'state': False, 'reason': 'x'})
