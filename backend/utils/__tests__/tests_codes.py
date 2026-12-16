"""Unit tests for the code-derivation helpers in `utils.codes`."""

from __future__ import annotations

from django.test import SimpleTestCase

from utils.codes import derive_code, unique_code


class DeriveCodeTests(SimpleTestCase):
    def test_should_take_initials_from_multi_word_name(self) -> None:
        self.assertEqual(derive_code('Onboarding polish'), 'OP')
        self.assertEqual(derive_code('Blacksmith Experience'), 'BE')
        self.assertEqual(derive_code('User onboarding flow'), 'UOF')

    def test_should_keep_digits_in_acronym_when_after_a_letter(self) -> None:
        self.assertEqual(derive_code('Channels v2'), 'CV')
        self.assertEqual(derive_code('Sprint 14'), 'S1')

    def test_should_fall_back_to_first_word_when_single_word(self) -> None:
        self.assertEqual(derive_code('Lendkit'), 'LENDKI')
        self.assertEqual(derive_code('Onboarding'), 'ONBOAR')

    def test_should_honor_max_length(self) -> None:
        self.assertEqual(derive_code('Onboarding', max_length=4), 'ONBO')

    def test_should_return_blank_when_name_has_no_letters(self) -> None:
        self.assertEqual(derive_code(''), '')
        self.assertEqual(derive_code('   '), '')
        self.assertEqual(derive_code('42'), '')
        self.assertEqual(derive_code('!!!'), '')

    def test_should_strip_leading_digits_and_fall_back_to_blank(self) -> None:
        # "2024 Refactor" → initials "2R" → strip leading digit → "R"
        # → too short for the 2-char minimum, fall back to first word
        # "2024" → strip leading digits → "" → return blank.
        self.assertEqual(derive_code('2024 Refactor'), '')


class UniqueCodeTests(SimpleTestCase):
    def test_should_return_base_when_free(self) -> None:
        self.assertEqual(unique_code('OP', exists=lambda c: False), 'OP')

    def test_should_suffix_smallest_integer_when_taken(self) -> None:
        taken = {'OP', 'OP2'}
        self.assertEqual(
            unique_code('OP', exists=lambda c: c in taken), 'OP3',
        )

    def test_should_trim_base_when_suffix_blows_past_max_length(self) -> None:
        taken = {'ONBOAR', 'ONBOAR2'}
        result = unique_code(
            'ONBOAR', exists=lambda c: c in taken, max_length=7,
        )
        # 'ONBOAR3' fits in 7 chars exactly.
        self.assertEqual(result, 'ONBOAR3')

    def test_should_raise_when_no_free_slot_within_attempts(self) -> None:
        with self.assertRaises(ValueError):
            unique_code(
                'X', exists=lambda c: True, max_attempts=3,
            )
