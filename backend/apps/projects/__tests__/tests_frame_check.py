from __future__ import annotations

from django.test import SimpleTestCase

from apps.projects.services import FrameCheck, FrameVerdict

ORIGIN = 'https://team.example.com'


class FrameCheckJudgeTests(SimpleTestCase):
    def judge(self, **headers):
        return FrameCheck.judge({name.replace('_', '-'): value for name, value in headers.items()}, ORIGIN)

    def test_should_allow_a_site_that_says_nothing(self) -> None:
        self.assertEqual(self.judge(), FrameVerdict.ALLOWED)

    def test_should_refuse_x_frame_options_deny_and_sameorigin(self) -> None:
        self.assertEqual(self.judge(x_frame_options='DENY'), FrameVerdict.REFUSED)
        self.assertEqual(self.judge(x_frame_options='SAMEORIGIN'), FrameVerdict.REFUSED)

    def test_should_let_frame_ancestors_override_x_frame_options(self) -> None:
        verdict = self.judge(x_frame_options='DENY', content_security_policy=f"frame-ancestors 'self' {ORIGIN}")
        self.assertEqual(verdict, FrameVerdict.ALLOWED)

    def test_should_refuse_frame_ancestors_that_leave_us_out(self) -> None:
        self.assertEqual(self.judge(content_security_policy="frame-ancestors 'none'"), FrameVerdict.REFUSED)
        self.assertEqual(self.judge(content_security_policy="frame-ancestors 'self'"), FrameVerdict.REFUSED)
        self.assertEqual(
            self.judge(content_security_policy='frame-ancestors https://other.example.org'), FrameVerdict.REFUSED,
        )

    def test_should_allow_wildcards_and_schemes_that_cover_us(self) -> None:
        for sources in ('*', 'https:', '*.example.com', 'team.example.com', 'https://team.example.com'):
            with self.subTest(sources=sources):
                verdict = self.judge(content_security_policy=f'default-src *; frame-ancestors {sources}')
                self.assertEqual(verdict, FrameVerdict.ALLOWED)

    def test_should_refuse_when_any_policy_leaves_us_out(self) -> None:
        verdict = self.judge(content_security_policy="frame-ancestors *, frame-ancestors 'none'")
        self.assertEqual(verdict, FrameVerdict.REFUSED)
