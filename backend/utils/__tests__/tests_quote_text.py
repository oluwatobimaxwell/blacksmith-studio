from django.test import SimpleTestCase

from utils.quote_text import normalize_quote, passage_found

PAGE = 'An API description file (sometimes called contract ) is a machine-readable specification of an API. It should strive to be complete.'


class NormalizeQuoteTests(SimpleTestCase):
    def test_should_ignore_case_punctuation_and_spacing(self) -> None:
        self.assertEqual(normalize_quote('It’s  the   LOCK, that matters!'), normalize_quote("it's the lock that matters"))


class PassageFoundTests(SimpleTestCase):
    def test_should_find_a_passage_whatever_spacing_the_markup_left(self) -> None:
        self.assertTrue(passage_found('An API description file (sometimes called contract) is a machine-readable specification', PAGE))

    def test_should_find_a_passage_with_a_word_dropped(self) -> None:
        self.assertTrue(passage_found('An API description file (sometimes called contract) is a machine-readable specification of API. It should strive to be complete.', PAGE))

    def test_should_not_find_a_passage_the_page_never_held(self) -> None:
        self.assertFalse(passage_found('OpenAPI is a framework that approves API changes before release', PAGE))

    def test_should_not_find_an_empty_passage(self) -> None:
        self.assertFalse(passage_found('', PAGE))
