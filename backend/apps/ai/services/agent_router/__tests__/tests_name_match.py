"""Tests for the addressed-by-name fast path used by channel-meeting
routing. Pure function; no Django needed but TestCase keeps style
consistent with the rest of the router suite."""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.ai.services.agent_router.candidate import AgentCandidate
from apps.ai.services.agent_router.name_match import match_by_name


def _c(slug: str, name: str) -> AgentCandidate:
    return AgentCandidate(slug=slug, name=name, role='', intro='')


class MatchByNameTests(SimpleTestCase):
    def test_matches_whole_word_case_insensitive(self) -> None:
        candidates = [_c('tunde', 'Tunde'), _c('marcus', 'Marcus')]
        self.assertEqual(
            match_by_name('Tunde, what do you think?', candidates),
            'tunde',
        )
        self.assertEqual(
            match_by_name('TUNDE — your take?', candidates),
            'tunde',
        )
        self.assertEqual(
            match_by_name('hey tunde', candidates),
            'tunde',
        )

    def test_tolerates_surrounding_punctuation(self) -> None:
        candidates = [_c('naledi', 'Naledi')]
        for line in [
            'Naledi, can you start?',
            '"Naledi"',
            '(Naledi) takes the lead.',
            'Naledi.',
        ]:
            self.assertEqual(match_by_name(line, candidates), 'naledi', line)

    def test_does_not_match_partial_words(self) -> None:
        # "Tundes" should NOT pull "Tunde" — voice transcripts sometimes
        # mangle endings and we'd rather miss than misroute.
        candidates = [_c('tunde', 'Tunde')]
        self.assertIsNone(match_by_name('Tundes notes were great', candidates))
        self.assertIsNone(match_by_name('multitunde', candidates))

    def test_first_appearance_wins(self) -> None:
        # Vocative-style addressing puts the addressee first; later
        # names are usually being talked ABOUT, not TO.
        candidates = [_c('tunde', 'Tunde'), _c('naledi', 'Naledi')]
        self.assertEqual(
            match_by_name(
                'Tunde, what does Naledi think about it?', candidates,
            ),
            'tunde',
        )

    def test_returns_none_when_no_name_found(self) -> None:
        candidates = [_c('tunde', 'Tunde'), _c('marcus', 'Marcus')]
        self.assertIsNone(
            match_by_name('walk me through the migration', candidates),
        )

    def test_handles_empty_inputs(self) -> None:
        self.assertIsNone(match_by_name('', [_c('tunde', 'Tunde')]))
        self.assertIsNone(match_by_name('Tunde', []))
        self.assertIsNone(match_by_name('', []))

    def test_skips_candidates_with_blank_names(self) -> None:
        # An empty `name` shouldn't match anything (and definitely
        # shouldn't crash the regex).
        candidates = [_c('tunde', ''), _c('marcus', 'Marcus')]
        self.assertEqual(match_by_name('marcus, go', candidates), 'marcus')
        self.assertIsNone(match_by_name('anything', candidates))

    def test_first_registered_wins_on_name_collision(self) -> None:
        # Two personas with the same display name shouldn't crash; the
        # first-registered slug wins so behaviour is stable.
        candidates = [
            _c('alice_one', 'Alice'),
            _c('alice_two', 'Alice'),
        ]
        self.assertEqual(
            match_by_name('Alice, take it', candidates), 'alice_one',
        )

    def test_supports_multi_word_names(self) -> None:
        candidates = [_c('john', 'John Smith')]
        self.assertEqual(
            match_by_name('John Smith, do you have a minute?', candidates),
            'john',
        )
        # Half-match doesn't count — the full name has to appear.
        self.assertIsNone(match_by_name('John, do you?', candidates))

    def test_handles_regex_special_chars_in_names(self) -> None:
        # Defensive — `re.escape` ought to cover us but assert it does.
        candidates = [_c('ozzy', 'Oz.zy')]
        self.assertEqual(
            match_by_name('Oz.zy, run the deploy', candidates), 'ozzy',
        )
        self.assertIsNone(match_by_name('Ozzzy', candidates))


