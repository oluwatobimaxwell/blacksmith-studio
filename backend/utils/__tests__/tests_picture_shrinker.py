"""A picture is kept as it is when it fits, and made smaller when it does not."""

from __future__ import annotations

from django.test import SimpleTestCase

from utils.__tests__.picture_factory import PictureFactory
from utils.pictures import Picture, PictureShrinker


class PictureShrinkerTests(SimpleTestCase):
    shrinker = PictureShrinker(longest_side=1568, most_bytes=5 * 1024 * 1024)

    def test_should_keep_a_picture_that_fits_as_it_is(self) -> None:
        picture = Picture(PictureFactory.png(40, 30), 'image/png')

        self.assertIs(self.shrinker.shrink(picture), picture)

    def test_should_shrink_a_picture_to_its_longest_side_and_keep_its_format(self) -> None:
        smaller = self.shrinker.shrink(Picture(PictureFactory.png(2589, 1251), 'image/png'))

        self.assertEqual((PictureFactory.size_of(smaller.content), smaller.content_type), ((1568, 758), 'image/png'))

    def test_should_save_as_a_jpeg_when_still_too_many_bytes(self) -> None:
        shrinker = PictureShrinker(longest_side=1568, most_bytes=100)

        smaller = shrinker.shrink(Picture(PictureFactory.png(2000, 1000), 'image/png'))

        self.assertEqual(smaller.content_type, 'image/jpeg')
