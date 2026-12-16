"""`TeammateSerializer` — the unified shape for one project teammate,
AI agent or human, returned by the project teammates endpoint.

`ProjectTeamService` builds the final dicts directly (reusing
`AgentSerializer` for the agent half), so this serializer exists to
type the response for the OpenAPI schema / generated client. `kind`
discriminates; the fields it doesn't apply to are null / blank.
"""

from __future__ import annotations

from rest_framework import serializers

from apps.ai.team_duties import TeamDuty
from apps.ai.serializers.agent import TeamSerializer
from apps.ai.serializers.message import MessageSerializer


class TeammateSerializer(serializers.Serializer):
    kind = serializers.ChoiceField(
        choices=['agent', 'human'],
        help_text="Discriminator — 'agent' for an AI teammate, 'human' "
        'for a person on the project.',
    )
    id = serializers.CharField(
        help_text="Stable, globally-unique id — 'agent:<slug>' or "
        "'human:<user_id>'.",
    )
    name = serializers.CharField()
    role = serializers.CharField(
        help_text='Display role — the agent role, or "Project owner" / a '
        "human's focus / \"Teammate\".",
    )
    pronouns = serializers.CharField(allow_blank=True)
    email = serializers.CharField(allow_blank=True)
    phone = serializers.CharField(allow_blank=True)
    avatar_url = serializers.CharField(
        allow_blank=True,
        help_text='Absolute avatar URL for agents; blank for humans '
        '(render the initials fallback).',
    )
    initials = serializers.CharField()
    team = TeamSerializer(
        allow_null=True,
        help_text="The teammate's sub-team. Humans share a synthetic "
        "'people' group so they sort ahead of the AI sub-teams.",
    )
    is_owner = serializers.BooleanField(
        help_text='True for the human who owns the project.',
    )
    is_you = serializers.BooleanField(
        help_text='True for the human row that is the caller.',
    )

    # ── agent-only (null / blank / false for humans) ────────────────
    slug = serializers.CharField(
        allow_null=True,
        help_text='Agent slug for DM / call routing; null for humans.',
    )
    intro = serializers.CharField(allow_blank=True)
    role_key = serializers.CharField(
        allow_blank=True,
        help_text='The role this agent fills (em, tl, staff, …); blank for humans.',
    )
    duties = serializers.ListField(
        child=serializers.ChoiceField(choices=TeamDuty.choices),
        help_text='What this teammate is asked to do, such as reviewing pull requests.',
    )
    has_unread = serializers.BooleanField(
        help_text="Unread DM from this agent in the project's channel; "
        'always false for humans.',
    )
    latest_message = MessageSerializer(
        allow_null=True,
        help_text='Most recent DM message with this agent, scoped to the '
        'project; null for humans.',
    )

    # ── human-only (null / blank for agents) ────────────────────────
    user_id = serializers.IntegerField(
        allow_null=True,
        help_text='The person\'s user id; null for agents.',
    )
    archetype = serializers.CharField(allow_blank=True)
    specialization = serializers.CharField(allow_blank=True)
    level = serializers.IntegerField(
        allow_null=True,
        help_text="The human's per-project rolled-up level (1–5); null "
        'for agents.',
    )
    joined_at = serializers.DateTimeField(allow_null=True)
    onboarding_completed_at = serializers.DateTimeField(allow_null=True)
