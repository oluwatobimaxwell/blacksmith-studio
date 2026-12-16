from __future__ import annotations

from django.template.loader import render_to_string
from django.test import TestCase, override_settings

from apps.notifications.emails import EmailProduct

SPLIT = override_settings(
    INSTANCE_APPS='user,team', FRONTEND_URL='https://app.test', TEAM_APP_URL='https://studio.test',
    PRODUCT_NAME='Main Product', PRODUCT_WORDMARK='main.png', DEFAULT_FROM_EMAIL='Main Product <mail@app.test>',
)


@SPLIT
class EmailProductTests(TestCase):
    def test_should_be_studios_when_it_opens_the_team_app(self) -> None:
        for url in ('https://studio.test', 'https://studio.test/w1/projects/p1/'):
            with self.subTest(url=url):
                product = EmailProduct.opening(url)

                self.assertEqual(product.name, 'Blacksmith Studio')
                self.assertEqual(product.sender, 'Blacksmith Studio <mail@app.test>')
                self.assertEqual(product.preferences_url, 'https://studio.test/settings/notifications')

    def test_should_be_the_main_apps_when_it_opens_anything_else(self) -> None:
        for url in ('https://app.test/w1', 'https://studio.test.example/w1', ''):
            with self.subTest(url=url):
                product = EmailProduct.opening(url)

                self.assertEqual(product.name, 'Main Product')
                self.assertEqual(product.sender, 'Main Product <mail@app.test>')
                self.assertEqual(product.help_url, 'https://app.test/help')

    def test_should_carry_the_products_logo_and_name(self) -> None:
        html = render_to_string('notifications/email/task_assigned.html', {'cta_url': 'https://studio.test/w1'})

        self.assertIn('studio-wordmark.png', html)
        self.assertIn('Blacksmith Studio', html)
        self.assertNotIn('Main Product', html)


@override_settings(INSTANCE_APPS='team', TEAM_APP_URL='https://studio.test', DEFAULT_FROM_EMAIL='Acme <mail@acme.test>')
class SelfHostedEmailProductTests(TestCase):
    def test_should_keep_the_sender_an_owner_set(self) -> None:
        with self.settings(PRODUCT_NAME='Blacksmith Studio'):
            self.assertEqual(EmailProduct.opening('https://studio.test/w1').sender, 'Acme <mail@acme.test>')
