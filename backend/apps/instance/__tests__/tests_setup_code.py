"""`SetupCode`: the code claims the instance, and `setup_code` prints a new
one that replaces it."""

from __future__ import annotations

from io import StringIO

from django.core.management import call_command
from django.test import TestCase

from apps.instance.services.setup_code import SetupCode


class SetupCodeTests(TestCase):
    def test_should_accept_the_code_however_it_is_typed(self) -> None:
        code = SetupCode.issue()
        self.assertTrue(SetupCode.matches(code))
        self.assertTrue(SetupCode.matches(f" {code.lower().replace('-', ' ')} "))

    def test_should_refuse_a_wrong_or_empty_code(self) -> None:
        code = SetupCode.issue()
        self.assertFalse(SetupCode.matches(code[:-1] + ('2' if code[-1] != '2' else '3')))
        self.assertFalse(SetupCode.matches(''))

    def test_should_refuse_everything_with_no_code_issued(self) -> None:
        self.assertFalse(SetupCode.matches('ABCD-EFGH-JKLM'))

    def test_should_replace_the_code_before_it_with_a_new_one(self) -> None:
        first = SetupCode.issue()
        out = StringIO()
        call_command('setup_code', stdout=out)
        code = out.getvalue().strip().removeprefix('Setup code: ')
        self.assertTrue(SetupCode.matches(code))
        self.assertFalse(SetupCode.matches(first))

    def test_should_print_the_code_alone_when_bare(self) -> None:
        out = StringIO()
        call_command('setup_code', '--bare', stdout=out)
        self.assertTrue(SetupCode.matches(out.getvalue().strip()))
