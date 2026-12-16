"""`Money` and `Currencies`: one spelling and one rate per currency."""

from __future__ import annotations

from django.test import SimpleTestCase, override_settings

from utils.money import Currencies, Money, UnknownCurrency


class FormatTests(SimpleTestCase):
    def test_should_write_a_whole_amount_without_cents(self) -> None:
        self.assertEqual(Money.format_minor(600, 'usd'), '$6')

    def test_should_write_cents_to_two_places(self) -> None:
        self.assertEqual(Money.format_minor(750, 'USD'), '$7.50')
        self.assertEqual(Money.format_minor(638, 'USD'), '$6.38')

    def test_should_group_thousands(self) -> None:
        self.assertEqual(Money.format_minor(1_250_000, 'USD'), '$12,500')

    def test_should_write_each_currency_with_its_own_symbol(self) -> None:
        self.assertEqual(Money.format_minor(1_599_950, 'NGN'), '₦15,999.50')
        self.assertEqual(Money.format_major(300_000, 'NGN'), '₦300,000')
        self.assertEqual(Money.format_major(50, 'GBP'), '£50')

    def test_should_refuse_a_currency_it_does_not_know(self) -> None:
        with self.assertRaises(UnknownCurrency):
            Money.format_minor(100, 'XXX')


@override_settings(NGN_PER_USD=1400)
class ConvertTests(SimpleTestCase):
    def test_should_convert_dollars_to_naira_at_the_configured_rate(self) -> None:
        self.assertEqual(Money.convert_minor(500, 'NGN'), 700_000)

    def test_should_convert_back(self) -> None:
        self.assertEqual(Money.convert_minor(700_000, 'usd', from_currency='NGN'), 500)

    def test_should_convert_a_sub_cent_price_rounding_once(self) -> None:
        self.assertEqual(Money.convert_usd_micros(5_000, 'NGN'), 700)

    def test_should_refuse_a_currency_it_has_no_rate_for(self) -> None:
        with self.assertRaises(ValueError):
            Money.convert_minor(500, 'GBP')

    def test_should_read_the_rate_from_settings(self) -> None:
        with override_settings(NGN_PER_USD=1500):
            self.assertEqual(Currencies.get('NGN').per_usd, 1500)
