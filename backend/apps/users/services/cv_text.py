"""`CvText` — a CV as an AI reads it: its words, with how to reach the person and the personal details nobody should be
judged on taken out. The CV sent with an application and the one kept on a profile are read the same way."""

from __future__ import annotations

import mimetypes
import re
from types import SimpleNamespace

__all__ = ['CvText']

#: How much of a CV is kept; a long one is cut, and says so.
MAX_CHARS = 12000
EMAIL = re.compile(r'[\w.+-]+@[\w-]+(\.[\w-]+)+')
PHONE = re.compile(r'(?<!\w)\+?\d[\d ().-]{7,}\d(?!\w)')
#: Fewer digits than this is a date range or a figure, not a phone number.
MIN_PHONE_DIGITS = 9
#: Lines that state something about the person rather than their work.
PERSONAL_LINE = re.compile(
    r'^\s*(address|home address|date of birth|d\.?o\.?b\.?|born|age|nationality|citizenship|marital status|gender|sex|'
    r'religion|ethnicity|place of birth|passport|national id|ssn)\b.*$',
    re.IGNORECASE | re.MULTILINE,
)


class CvText:
    def of(self, record) -> str:
        """The words of `record`'s CV (its `cv` file, an application's or a person's), personal details out, read
        from the file the first time and kept in its `cv_text` after. Blank when there is no CV, or one with no text
        to read, such as a scan."""
        if not record.cv:
            return ''
        if not record.cv_text:
            record.cv_text = self._read(record)
            if record.cv_text:
                type(record).objects.filter(pk=record.pk).update(cv_text=record.cv_text)
        return record.cv_text

    def _read(self, record) -> str:
        from apps.ai.extraction import ExtractorRouter

        name = record.cv.name
        file = SimpleNamespace(
            pk=record.pk, file=record.cv, original_name=name,
            content_type=mimetypes.guess_type(name)[0] or '', size=record.cv.size,
        )
        extractor = ExtractorRouter().route(file)
        result = extractor.extract(file) if extractor is not None else None
        return self._cleaned(result.text) if result is not None and result.ok else ''

    @staticmethod
    def _phone(match: re.Match) -> str:
        return '[phone removed]' if sum(char.isdigit() for char in match.group()) >= MIN_PHONE_DIGITS else match.group()

    @staticmethod
    def _cleaned(text: str) -> str:
        text = PERSONAL_LINE.sub('', EMAIL.sub('[email removed]', text))
        text = PHONE.sub(CvText._phone, text)
        text = re.sub(r'\n{3,}', '\n\n', text).strip()
        return text if len(text) <= MAX_CHARS else f'{text[:MAX_CHARS]}\n[the rest of the CV is cut]'
