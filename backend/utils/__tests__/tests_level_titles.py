"""`LevelTitles` — each level by its hiring title."""

from __future__ import annotations

from django.test import SimpleTestCase

from utils.level_titles import LevelTitles


class LevelTitlesTests(SimpleTestCase):
    def test_should_name_each_level_from_intern_to_lead(self) -> None:
        self.assertEqual([LevelTitles.of(level) for level in range(1, 6)], ['Intern', 'Junior', 'Mid-level', 'Senior', 'Lead'])
        self.assertEqual(LevelTitles.of(6), 'Level 6')

    def test_should_say_a_minimum_level_as_that_level_or_above_but_the_top_alone(self) -> None:
        self.assertEqual((LevelTitles.requirement(3), LevelTitles.requirement(5)), ('Mid-level or above', 'Lead'))
