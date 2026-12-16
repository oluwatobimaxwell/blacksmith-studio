"""The step tests' judgements, without calling Firebase or a bucket."""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase, override_settings

from apps.uploads.services.upload_cors_rule import UploadCorsRule

from apps.instance.services.checks import CheckStatus
from apps.instance.services.setup.sign_in_probe import SignInProbe
from apps.instance.services.setup.storage_probe import StorageProbe

APP = 'https://studio.acme.dev'


@override_settings(TEAM_APP_URL=APP)
class SignInProbeTests(SimpleTestCase):
    def setUp(self) -> None:
        values = mock.patch('apps.instance.services.setup.sign_in_probe.InstanceValues')
        self.values = values.start()
        self.addCleanup(values.stop)
        self.values.address.return_value = APP

    def test_should_pass_with_email_sign_in_on_and_the_domain_authorised(self) -> None:
        found = SignInProbe._judge({'signIn': {'email': {'enabled': True}}, 'authorizedDomains': ['studio.acme.dev']})
        self.assertEqual(found.status, CheckStatus.PASSED)

    def test_should_say_how_to_turn_email_sign_in_on(self) -> None:
        found = SignInProbe._judge({'signIn': {'email': {'enabled': False}}})
        self.assertEqual(found.status, CheckStatus.FAILED)
        self.assertIn('Email/Password', found.fix)

    def test_should_name_the_domain_to_authorise(self) -> None:
        found = SignInProbe._judge({'signIn': {'email': {'enabled': True}}, 'authorizedDomains': ['localhost']})
        self.assertIn('studio.acme.dev', found.fix)

    def test_should_refuse_a_service_account_from_another_project(self) -> None:
        self.values.get.side_effect = {
            'FIREBASE_PROJECT_ID': 'acme', 'FIREBASE_SERVICE_ACCOUNT': '{"project_id": "other"}',
        }.get
        found = SignInProbe().run()
        self.assertEqual(found.status, CheckStatus.FAILED)
        self.assertIn('other', found.finding)


class StorageProbeCorsTests(SimpleTestCase):
    def setUp(self) -> None:
        values = mock.patch('apps.instance.services.setup.storage_probe.InstanceValues')
        values.start().address.return_value = APP
        self.addCleanup(values.stop)
        bucket = mock.patch('apps.instance.services.setup.storage_probe.Bucket')
        self.bucket = bucket.start().return_value
        self.addCleanup(bucket.stop)

    def test_should_pass_without_setting_a_rule_when_the_bucket_already_lets_the_app_upload(self) -> None:
        self.bucket.lets_upload_from.return_value = True
        found = StorageProbe(storage=mock.MagicMock())._cors()
        self.assertEqual(found.status, CheckStatus.PASSED)
        self.bucket.allow_uploads_from.assert_not_called()

    def test_should_set_the_rule_and_pass_when_the_bucket_takes_it(self) -> None:
        self.bucket.lets_upload_from.side_effect = [False, True]
        found = StorageProbe(storage=mock.MagicMock())._cors()
        self.assertEqual(found.status, CheckStatus.PASSED)
        self.bucket.allow_uploads_from.assert_called_once_with([APP])

    def test_should_give_the_rule_to_add_when_the_bucket_refuses_it(self) -> None:
        from botocore.exceptions import ClientError

        self.bucket.lets_upload_from.return_value = False
        self.bucket.allow_uploads_from.side_effect = ClientError({'Error': {'Code': 'NotImplemented'}}, 'PutBucketCors')
        found = StorageProbe(storage=mock.MagicMock())._cors()
        self.assertEqual(found.status, CheckStatus.FAILED)
        self.assertIn(UploadCorsRule.ID, found.fix)

