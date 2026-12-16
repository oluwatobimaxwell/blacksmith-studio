from __future__ import annotations

from django.test import SimpleTestCase, override_settings

from apps.ai.framework.models.roles import ModelRoles


class ModelRolesTests(SimpleTestCase):
    @override_settings(AI_PROVIDER='deepseek')
    def test_should_run_deepseek_chat_on_flash_which_reads_images(self) -> None:
        chat = ModelRoles().model(ModelRoles.CHAT)

        self.assertEqual(chat.id, 'deepseek-flash')
        self.assertTrue(chat.chat.supports_vision)

    def test_should_fall_back_to_the_chat_model_for_a_role_a_provider_does_not_name(self) -> None:
        self.assertEqual(ModelRoles('deepseek').model(ModelRoles.FAST), ModelRoles('deepseek').model(ModelRoles.CHAT))

    @override_settings(AI_PROVIDER='nobody')
    def test_should_refuse_an_unknown_provider(self) -> None:
        with self.assertRaises(KeyError):
            ModelRoles()

    @override_settings(AI_PROVIDER='deepseek')
    def test_should_keep_the_premium_model_apart(self) -> None:
        self.assertEqual(ModelRoles().model(ModelRoles.PREMIUM).id, 'deepseek-v4-pro')
