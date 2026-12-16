"""`InstanceValues`: the environment first, then what the wizard saved, then
the code's default; secrets sealed in the database."""

from __future__ import annotations

from django.test import TestCase, override_settings

from utils.instance import InstanceValues, SettingSource

from apps.instance.models import InstanceSettings


class InstanceValuesTests(TestCase):
    @override_settings(DEEPSEEK_API_KEY='from-settings')
    def test_should_fall_back_to_the_setting_with_nothing_saved(self) -> None:
        self.assertEqual(InstanceValues.read('DEEPSEEK_API_KEY'), ('from-settings', SettingSource.DEFAULT))

    @override_settings(DEEPSEEK_API_KEY='from-settings')
    def test_should_prefer_a_saved_value_to_the_default(self) -> None:
        InstanceValues.save({'DEEPSEEK_API_KEY': 'sk-saved'})
        self.assertEqual(InstanceValues.read('DEEPSEEK_API_KEY'), ('sk-saved', SettingSource.SAVED))

    @override_settings(DEEPSEEK_API_KEY='sk-env', SERVER_SET_NAMES=frozenset({'DEEPSEEK_API_KEY'}))
    def test_should_let_the_environment_win(self) -> None:
        InstanceValues.save({'DEEPSEEK_API_KEY': 'sk-saved'})
        self.assertEqual(InstanceValues.read('DEEPSEEK_API_KEY'), ('sk-env', SettingSource.SERVER))

    def test_should_keep_a_secret_sealed_in_the_database(self) -> None:
        InstanceValues.save({'DEEPSEEK_API_KEY': 'sk-saved'})
        row = InstanceSettings.load()
        self.assertNotIn('DEEPSEEK_API_KEY', row.values)
        self.assertNotIn('sk-saved', row.sealed['DEEPSEEK_API_KEY'])

    def test_should_keep_a_plain_value_readable(self) -> None:
        InstanceValues.save({'EMAIL_HOST': 'smtp.example.com'})
        self.assertEqual(InstanceSettings.load().values['EMAIL_HOST'], 'smtp.example.com')

    def test_should_pick_up_a_change_at_once(self) -> None:
        InstanceValues.save({'EMAIL_HOST': 'smtp.one.com'})
        self.assertEqual(InstanceValues.get('EMAIL_HOST'), 'smtp.one.com')
        InstanceValues.save({'EMAIL_HOST': 'smtp.two.com'})
        self.assertEqual(InstanceValues.get('EMAIL_HOST'), 'smtp.two.com')

    @override_settings(EMAIL_HOST='default.example.com')
    def test_should_clear_a_value_saved_empty(self) -> None:
        InstanceValues.save({'EMAIL_HOST': 'smtp.one.com'})
        InstanceValues.save({'EMAIL_HOST': ''})
        self.assertEqual(InstanceValues.read('EMAIL_HOST'), ('default.example.com', SettingSource.DEFAULT))

    def test_should_refuse_a_name_it_does_not_know(self) -> None:
        with self.assertRaises(KeyError):
            InstanceValues.get('NOT_A_SETTING')
