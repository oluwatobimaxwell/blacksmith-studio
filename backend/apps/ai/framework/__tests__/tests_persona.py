"""Framework-level tests — assert the abstractions themselves behave."""

from django.test import SimpleTestCase, override_settings

from apps.ai.framework.persona import AgentPersona


class AgentPersonaTests(SimpleTestCase):
    def test_should_render_required_fields_in_header(self) -> None:
        persona = AgentPersona(
            name='Marcus',
            role='Engineering Manager',
            intro="Hi, I'm Marcus.",
            personality='Direct and kind.',
            email='marcus@example.test',
            phone='+1 555 000 0001',
            pronouns='he/him',
        )
        header = persona.to_header()
        self.assertIn('You are Marcus, a Engineering Manager.', header)
        self.assertIn('Pronouns: he/him.', header)
        self.assertIn('Direct and kind.', header)

    def test_should_skip_bio_section_when_no_life_details_set(self) -> None:
        persona = AgentPersona(
            name='Ghost',
            role='Tester',
            intro="Hi, I'm Ghost.",
            personality='Brief.',
            email='ghost@example.test',
            phone='+1 555 000 0002',
        )
        header = persona.to_header()
        self.assertNotIn('Your life', header)
        self.assertNotIn('Where you live', header)
        self.assertNotIn('Family:', header)

    def test_should_render_all_provided_life_details(self) -> None:
        persona = AgentPersona(
            name='Lena',
            role='Coach',
            intro="Hi, I'm Lena.",
            personality='Listens hard.',
            email='lena@example.test',
            phone='+1 555 000 0003',
            location='Berlin',
            family='Lives with her partner and a dog.',
            background='Ex-therapist, then started coaching engineers.',
            interests='Pottery and long walks.',
        )
        header = persona.to_header()
        self.assertIn('Your life', header)
        self.assertIn('Where you live: Berlin', header)
        self.assertIn('Family: Lives with her partner and a dog.', header)
        self.assertIn('Background: Ex-therapist', header)
        self.assertIn('Outside of work: Pottery', header)

    def test_should_omit_only_the_unset_life_details(self) -> None:
        persona = AgentPersona(
            name='Rin',
            role='Reviewer',
            intro="Hi, I'm Rin.",
            personality='Pedantic.',
            email='rin@example.test',
            phone='+1 555 000 0004',
            location='Tokyo',
            interests='Bouldering.',
        )
        header = persona.to_header()
        self.assertIn('Where you live: Tokyo', header)
        self.assertIn('Outside of work: Bouldering.', header)
        self.assertNotIn('Family:', header)
        self.assertNotIn('Background:', header)


class AgentPersonaVoiceTests(SimpleTestCase):
    def _persona(self) -> AgentPersona:
        return AgentPersona(
            name='Rin',
            role='Reviewer',
            intro="Hi, I'm Rin.",
            personality='Brief.',
            email='rin@example.test',
            phone='+1 555 000 0009',
            voices={'openai': 'shimmer', 'xai': 'eve'},
        )

    @override_settings(REALTIME_PROVIDER='openai')
    def test_should_resolve_openai_voice_for_openai_provider(self) -> None:
        self.assertEqual(self._persona().voice, 'shimmer')

    @override_settings(REALTIME_PROVIDER='xai')
    def test_should_resolve_xai_voice_for_xai_provider(self) -> None:
        self.assertEqual(self._persona().voice, 'eve')

    @override_settings(REALTIME_PROVIDER='')
    def test_should_default_to_openai_voice_when_provider_unset(self) -> None:
        self.assertEqual(self._persona().voice, 'shimmer')

    @override_settings(REALTIME_PROVIDER='xai')
    def test_should_fall_back_to_default_voice_for_unnamed_provider(self) -> None:
        persona = AgentPersona(
            name='Rin',
            role='Reviewer',
            intro="Hi, I'm Rin.",
            personality='Brief.',
            email='rin@example.test',
            phone='+1 555 000 0009',
            voices={'openai': 'shimmer'},
        )
        self.assertEqual(persona.voice, 'eve')
