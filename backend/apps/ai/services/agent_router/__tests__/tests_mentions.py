from django.test import SimpleTestCase

from apps.ai.services.agent_router.mentions import parse_mentions


class ParseMentionsTests(SimpleTestCase):
    def test_should_return_empty_for_blank_text(self) -> None:
        self.assertEqual(parse_mentions(''), [])
        self.assertEqual(parse_mentions('no mentions here', valid_slugs=['em']), [])

    def test_should_pick_up_a_simple_mention(self) -> None:
        self.assertEqual(parse_mentions('@em can you take this?'), ['em'])

    def test_should_skip_email_addresses(self) -> None:
        self.assertEqual(parse_mentions('email naledi@example.com'), [])

    def test_should_be_case_insensitive(self) -> None:
        self.assertEqual(parse_mentions('@EM @Naledi'), ['em', 'naledi'])

    def test_should_preserve_first_occurrence_order_and_dedupe(self) -> None:
        self.assertEqual(
            parse_mentions('@em ping @marcus then @em again'),
            ['em', 'marcus'],
        )

    def test_should_handle_trailing_punctuation(self) -> None:
        self.assertEqual(parse_mentions('done, @em!'), ['em'])
        self.assertEqual(parse_mentions('hey @em.'), ['em'])

    def test_should_filter_to_valid_slugs_when_provided(self) -> None:
        self.assertEqual(
            parse_mentions('@em @ghost @marcus', valid_slugs=['em', 'marcus']),
            ['em', 'marcus'],
        )

    def test_should_skip_slugs_not_starting_with_letter(self) -> None:
        self.assertEqual(parse_mentions('@1up @-tag'), [])

    def test_should_match_underscored_slugs(self) -> None:
        self.assertEqual(
            parse_mentions('@senior_be please'),
            ['senior_be'],
        )
