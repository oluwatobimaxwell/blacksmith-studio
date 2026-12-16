from __future__ import annotations

from django.test import SimpleTestCase

from apps.users.services.display_name import DisplayName


class DisplayNameTests(SimpleTestCase):
    def test_should_read_a_persons_first_and_last_names(self) -> None:
        name = DisplayName('Ada Lovelace King')

        self.assertTrue(name.is_a_persons)
        self.assertEqual((name.first, name.last), ('Ada', 'Lovelace King'))

    def test_should_not_take_a_brand_for_a_person(self) -> None:
        self.assertFalse(DisplayName('The Blacksmith').is_a_persons)
