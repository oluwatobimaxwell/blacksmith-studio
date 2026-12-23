"""`TestLeft` — what a Flow ticket in Test still needs before it may move to Deploy."""

from django.db import models

__all__ = ['TestLeft']


class TestLeft(models.TextChoices):
    PASSED = 'passed', 'Nothing'
    TEST_CASES = 'test_cases', 'Its test cases run'
    CHECKS = 'checks', 'Its review on the head, or its CI'
