from django.test import SimpleTestCase

from apps.realtime_v2.policies import POLICIES
from apps.realtime_v2.utils import ChannelKind


class PoliciesTests(SimpleTestCase):
    def test_should_have_exactly_one_policy_per_channel_kind(self) -> None:
        self.assertEqual(set(POLICIES), set(ChannelKind))
