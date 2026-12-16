"""The studio's skills, run by slash command under the plugin's own name."""

from __future__ import annotations

from django.test import SimpleTestCase

from services.claude_code.server.skill_commands import PLUGIN_DIR, SkillCommands


class SkillCommandsTests(SimpleTestCase):
    def test_should_ship_the_studios_skills(self) -> None:
        self.assertTrue(
            {'code-review', 'create-pr', 'test-cases', 'address-review', 'update-pr', 'design-notes', 'code-notes'}
            <= set(SkillCommands().names()),
        )

    def test_should_ship_the_devops_skills(self) -> None:
        self.assertTrue(
            {'diagnose-deploy', 'check-services', 'check-variables', 'explain-setup', 'fix-preview'} <= set(SkillCommands().names()),
        )

    def test_should_ship_the_security_skills(self) -> None:
        self.assertTrue({'triage-threats', 'fix-threats'} <= set(SkillCommands().names()))

    def test_should_run_one_of_ours_under_the_plugins_name(self) -> None:
        self.assertEqual(SkillCommands().expand('/code-review the auth part'), '/blacksmith:code-review the auth part')
        self.assertEqual(SkillCommands().expand('/create-pr'), '/blacksmith:create-pr')

    def test_should_leave_anything_else_as_written(self) -> None:
        for text in ('/compact', '/simplify the views', 'Use /code-review later', '/code-reviewer', 'hello'):
            with self.subTest(text=text):
                self.assertEqual(SkillCommands().expand(text), text)

    def test_should_run_claude_codes_own_review_as_bug_review(self) -> None:
        self.assertEqual(SkillCommands().expand('/bug-review the auth part'), '/code-review the auth part')

    def test_should_load_the_plugin_with_its_skills_and_the_offered_built_ins_on(self) -> None:
        options = SkillCommands().options()

        self.assertEqual(options['plugins'], [{'type': 'local', 'path': str(PLUGIN_DIR)}])
        self.assertIn('blacksmith:code-review', options['skills'])
        self.assertTrue({'simplify', 'security-review', 'code-review'} <= set(options['skills']))
        self.assertNotIn('loop', options['skills'])

    def test_should_know_a_prompt_that_runs_one_of_ours(self) -> None:
        commands = SkillCommands()

        self.assertTrue(commands.runs_one(commands.expand('/write-artifact A spec')))
        self.assertFalse(commands.runs_one('Write a spec'))
        self.assertFalse(commands.runs_one(commands.expand('/bug-review')))
