"""Email an app sends to any address with Studio's mail: only with `email:send`, in Studio's template, once per key,
never to an address that unsubscribed from the workspace, and within the day's caps."""

from __future__ import annotations

from unittest.mock import patch

from django.core import mail
from django.test import TestCase

from apps.studio_apps.__tests__._app_api_test_case import AppApiTestCase
from apps.studio_apps.__tests__._app_backend_test_case import AppBackendTestCase
from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.manifests.app_permission import AppPermission
from apps.studio_apps.manifests.permissions_reader import PermissionsReader
from apps.studio_apps.models import AppEmail, AppEmailState, AppEmailSuppression
from apps.studio_apps.services.app_email_caps import AppEmailCaps
from apps.studio_apps.services.app_email_delivery import AppEmailDelivery
from apps.studio_apps.services.app_email_unsubscribe import AppEmailUnsubscribe

QUEUE = 'apps.studio_apps.tasks.send_app_email.delay'
ASK = {
    'to': ['Ada@Example.com', 'ben@example.com'],
    'subject': 'Your agreement is ready to sign',
    'text': 'Hi Ada,\n\nThe <b>lease</b> is ready.',
    'action': {'label': 'Review and sign', 'url': 'https://desk.example.com/a/1'},
}


class _Sending:
    """Sends straight through the mail worker's half, as the worker would once the request commits."""

    def _grant(self) -> None:
        self.installation.granted = [*self.installation.granted, 'email:send']
        self.installation.save(update_fields=['granted'])

    def _send(self, call, data=None):
        with patch(QUEUE, side_effect=AppEmailDelivery().deliver), self.captureOnCommitCallbacks(execute=True):
            return call(data or ASK)


class AppEmailTests(_Sending, AppApiTestCase):
    def _post(self, data, *, read_only: bool = False):
        return self._api('post', 'email/send/', self._token(read_only=read_only), data)

    def test_should_refuse_an_app_not_given_email_send(self) -> None:
        response = self._send(self._post)

        self.assertEqual(response.status_code, 403)
        self.assertIn('was not given "email:send"', response.data['detail'])
        self.assertEqual((AppEmail.objects.count(), len(mail.outbox)), (0, 0))

    def test_should_refuse_a_token_that_only_reads(self) -> None:
        self._grant()

        response = self._send(lambda data: self._post(data, read_only=True))

        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.data['detail'], 'This token only reads: ask for one that may send email.')

    def test_should_send_each_address_its_own_email_in_studios_template(self) -> None:
        self._grant()

        response = self._send(self._post)

        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual([each['to'] for each in response.data['emails']], ['ada@example.com', 'ben@example.com'])
        self.assertEqual([each.to for each in mail.outbox], [['ada@example.com'], ['ben@example.com']])
        sent = mail.outbox[0]
        html = sent.alternatives[0][0]
        self.assertEqual(sent.subject, 'Your agreement is ready to sign')
        self.assertIn(' via ', sent.from_email)
        self.assertIn('/api/apps/email/unsubscribe/', sent.extra_headers['List-Unsubscribe'])
        self.assertEqual(sent.extra_headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click')
        self.assertIn('&lt;b&gt;lease&lt;/b&gt;', html)
        self.assertIn('https://desk.example.com/a/1', html)
        self.assertIn('Unsubscribe', html)
        self.assertNotIn('you have an account', html)
        self.assertEqual(
            set(AppEmail.objects.values_list('state', 'sent_by')), {(AppEmailState.SENT, self.member.pk)}
        )

    def test_should_send_a_key_once_per_address(self) -> None:
        self._grant()
        first = self._send(self._post, {**ASK, 'key': 'agreement-1'})
        again = self._send(self._post, {**ASK, 'to': ['ada@example.com', 'cy@example.com'], 'key': 'agreement-1'})

        self.assertEqual(again.data['emails'][0]['id'], first.data['emails'][0]['id'])
        self.assertEqual([each.to for each in mail.outbox][2:], [['cy@example.com']])

    def test_should_not_send_to_an_address_that_unsubscribed_from_the_workspace(self) -> None:
        self._grant()
        AppEmailSuppression.objects.create(organization=self.installation.organization, address='ben@example.com')

        response = self._send(self._post)

        self.assertEqual(
            [each['state'] for each in response.data['emails']], [AppEmailState.QUEUED, AppEmailState.SUPPRESSED]
        )
        self.assertEqual([each.to for each in mail.outbox], [['ada@example.com']])

    def test_should_refuse_a_send_past_the_days_cap_saying_when_to_try_again(self) -> None:
        self._grant()
        with patch.object(AppEmailCaps, 'PER_DAY', 3):
            self._send(self._post)
            response = self._send(self._post, {**ASK, 'to': ['cy@example.com', 'di@example.com']})

        self.assertEqual(response.status_code, 429)
        self.assertIn('3 emails a day', response.data['detail'])
        self.assertTrue(int(response['Retry-After']) > 0)
        self.assertEqual(AppEmail.objects.count(), 2)

    def test_should_refuse_more_email_to_one_address_than_its_cap(self) -> None:
        self._grant()
        with patch.object(AppEmailCaps, 'PER_ADDRESS_PER_DAY', 1):
            self._send(self._post)
            response = self._send(self._post, {**ASK, 'to': ['ada@example.com']})

        self.assertEqual(response.status_code, 429)
        self.assertIn('ada@example.com has had them', response.data['detail'])

    def test_should_refuse_html_headers_and_buttons_that_are_not_web_addresses(self) -> None:
        self._grant()
        for asked in (
            {**ASK, 'subject': 'Hi\nBcc: everyone@example.com'},
            {**ASK, 'action': {'label': 'Open', 'url': 'ftp://example.com/x'}},
            {**ASK, 'to': [f'p{n}@example.com' for n in range(11)]},
        ):
            with self.subTest(asked=asked):
                self.assertEqual(self._send(self._post, asked).status_code, 400)

    def test_should_keep_how_many_it_sent_to_in_the_audit_never_whom(self) -> None:
        self._grant()
        self._send(self._post)

        entry = self.installation.audit.get(action='email_sent')
        self.assertEqual(entry.details, {'recipients': 2})


class AppBackendEmailTests(_Sending, AppBackendTestCase):
    def test_should_send_from_the_apps_own_backend_as_no_one(self) -> None:
        self._grant()
        client = self._backend_client()

        response = self._send(lambda data: client.post('/api/apps/backend/email/send/', data, format='json'))

        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(set(AppEmail.objects.values_list('sent_by', flat=True)), {None})
        self.assertEqual(len(mail.outbox), 2)

    def test_should_refuse_a_backend_whose_app_was_not_given_email_send(self) -> None:
        client = self._backend_client()

        response = client.post('/api/apps/backend/email/send/', ASK, format='json')

        self.assertEqual(response.status_code, 403)
        self.assertIn('was not given "email:send"', response.data['detail'])


class AppEmailUnsubscribeTests(AppApiTestCase):
    def _link(self, address: str = 'ada@example.com') -> str:
        url = AppEmailUnsubscribe().url(self.installation.organization_id, address)
        return url[url.index('/api/'):]

    def test_should_ask_then_unsubscribe_the_address_from_the_workspaces_apps(self) -> None:
        asked = self.client.get(self._link())
        done = self.client.post(self._link())

        self.assertContains(asked, 'ada@example.com')
        self.assertContains(done, "You're unsubscribed")
        self.assertTrue(
            AppEmailSuppression.objects.filter(
                organization=self.installation.organization, address='ada@example.com'
            ).exists()
        )

    def test_should_take_a_link_that_was_not_ours_for_nothing(self) -> None:
        link = self._link()[:-6] + 'abcde/'

        self.assertEqual(self.client.post(link).status_code, 404)
        self.assertFalse(AppEmailSuppression.objects.exists())


class EmailScopeTests(TestCase):
    def test_should_take_email_send_and_no_other_email_access(self) -> None:
        PermissionsReader().read({'required': [{'scope': 'email:send', 'reason': 'Emails recipients.'}]})
        for scope in ('email:read', 'email:change', 'tickets:send'):
            with self.subTest(scope=scope), self.assertRaises(AppRefused):
                PermissionsReader().read({'required': [{'scope': scope, 'reason': 'Because.'}]})

    def test_should_read_it_to_the_admin_as_send_email(self) -> None:
        self.assertEqual(AppPermission('email', 'send', 'Emails recipients.', False).label, 'Send email')
