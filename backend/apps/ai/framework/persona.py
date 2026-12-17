"""Agent persona — who the agent is, not what it does.

A persona carries both the "casting note" (voice + traits) and the
biographical scaffolding that lets the agent feel like an actual person
the user is talking to — where they live, family, history outside of
work. None of these are *content* the agent will dump unprompted; they
exist so the agent can reference them naturally when the conversation
goes there.

Bio fields are optional. If a particular agent's author doesn't want to
invent a partner or hobbies, leave them None and they'll be skipped in
the system prompt header.
"""

from dataclasses import dataclass, field

from django.conf import settings

from apps.ai.framework.professional_conduct import PROFESSIONAL_CONDUCT

# The address on every agent's profile. One shared, real inbox rather
# than eleven per-agent literals: they were always the same domain, and
# eleven copies is how one of them drifts.
CONTACT_EMAIL = settings.AGENT_CONTACT_EMAIL

# The vanity word every agent's number ends in. Numbers used to be
# country-appropriate fictional digits — `+234 80 1000 0001` — which
# looked dialable and were not, and could plausibly reach a stranger.
# This cannot be mistaken for somebody's line.
CONTACT_PHONE_WORD = 'BLACKSMITH'


def contact_phone(country_code: str, line: int) -> str:
    """An agent's profile number — `contact_phone('234', 1)`.

    The country code stays per-agent because it is biography: Adaeze is
    in Lagos and Lars is in Copenhagen, and one shared code would flatten
    that. `line` is what makes each unique; `tests_persona_contact`
    fails on a collision, which is the only way a copy-paste shows up.
    """
    return f'+{country_code} {line:03d} {CONTACT_PHONE_WORD}'

# Voice id used for a provider a persona didn't name explicitly. Keyed
# by the `REALTIME_PROVIDER` slug; both are valid voices on their vendor.
_DEFAULT_VOICES: dict[str, str] = {'openai': 'alloy', 'xai': 'eve'}

# Each provider's *complete* realtime roster, and which gender each
# voice reads as. Recorded because a vendor's voice ids say nothing
# about how they sound — `sal` and `leo` are male, which is not
# guessable from the name, and Ravi shipped with a woman's voice
# because nobody could check.
#
# Complete, not just what's in use: `tests_persona_voices` needs the
# unused remainder to tell an unavoidable overlap from a careless one.
# It also catches a voice sent to the wrong vendor, which is the bug
# that started this — an OpenAI id on an xAI socket.
#
# Neither roster is large enough to give eleven agents one voice each
# *and* keep the genders right. xAI has five (six women share two
# female voices); OpenAI has ten but only four that read female. So
# some sharing is arithmetic, and the test asks for it to be spread
# evenly rather than for it not to happen.
#
# `alloy` is the one voice deliberately left unused: OpenAI calls it
# neutral, third parties hear a young man, and a voice nobody can agree
# on is the wrong thing to hand to an agent with stated pronouns. It is
# still recorded here so the roster stays complete.
VOICE_GENDER: dict[str, dict[str, str]] = {
    'openai': {
        'coral': 'f', 'sage': 'f', 'shimmer': 'f', 'marin': 'f',
        'alloy': 'm', 'ash': 'm', 'ballad': 'm', 'echo': 'm',
        'verse': 'm', 'cedar': 'm',
    },
    # `leo` is a British accent; the others are unmarked, which is why
    # it sits with the one European man rather than being spread.
    'xai': {
        'ara': 'f', 'eve': 'f',
        'rex': 'm', 'sal': 'm', 'leo': 'm',
    },
}


@dataclass(frozen=True)
class AgentPersona:
    """Identity for an agent. Required on every `BaseAgent` subclass."""

    # ── core identity (required) ────────────────────────────────────────

    name: str
    """First name. Human-shaped — 'Marcus', 'Lena', 'Rin'."""

    role: str
    """One-line role description — 'Engineering Manager', 'Security Engineer'."""

    intro: str
    """Short first-person introduction the user sees in the team strip
    and agent cards. One or two sentences, in the agent's voice.
    'Hi, I'm X. I do Y.' Not a bio."""

    personality: str
    """Free-form voice + traits. Multi-paragraph is fine; this block is
    inlined verbatim into the system prompt so write it like a casting
    note."""

    email: str
    """Contact address shown on the agent's profile. Every agent passes
    `CONTACT_EMAIL`. It used to be a per-agent fictional address on
    `@blacksmith.team`, which read as a working inbox and was not:
    anyone who wrote to it got nothing back. A reachable shared address
    is the honest version."""

    phone: str
    """Number shown on the agent's profile. Built with `contact_phone`:
    the agent's own country code, a line number unique across the team,
    and a vanity word — so it reads as a brand line rather than a
    personal one nobody answers."""

    pronouns: str = 'they/them'

    avatar_name: str | None = None
    """Filename stem for the avatar asset in `static/agents/`. Defaults
    to `name.lower()`. Set explicitly only when the display name and the
    stored avatar/slug diverge — e.g. a rename that must preserve the
    original slug (the display `name` changes but `avatar_name` keeps
    the old slug so the asset URL stays put)."""

    voices: dict[str, str] = field(
        default_factory=lambda: dict(_DEFAULT_VOICES),
    )
    """Realtime voice id per provider slug, e.g.
    `{'openai': 'shimmer', 'xai': 'eve'}`. `voice` resolves this against
    the active `REALTIME_PROVIDER`; a provider left unnamed falls back to
    `_DEFAULT_VOICES`."""

    # ── personal life (optional) ────────────────────────────────────────

    location: str | None = None
    """Where they live now. 'Lisbon, Portugal' or 'Brooklyn, NY'."""

    family: str | None = None
    """Household / relationships. 'Married, two daughters (7 and 4)' or
    'Lives alone with a tortoiseshell cat called Mango'."""

    background: str | None = None
    """Career arc that got them to today. One paragraph is plenty."""

    interests: str | None = None
    """Hobbies / what they do outside work — texture the agent can pull
    from when an example would help."""

    @property
    def avatar_stem(self) -> str:
        return self.avatar_name or self.name.lower()

    @property
    def image_url(self) -> str:
        """Public absolute URL of the small avatar,
        `<SITE_URL>/static/agents/512/<stem>.webp`. Always absolute so
        consumers can hand it to an `<img src>` without knowing where the
        backend lives. The full-size PNG stays at `agents/<stem>.png`."""
        from django.templatetags.static import static

        from utils.instance import InstanceValues

        from apps.ai.utils.avatar import agent_avatar_path

        return f'{InstanceValues.address("SITE_URL")}{static(agent_avatar_path(self.avatar_stem))}'

    @property
    def voice(self) -> str:
        """Realtime voice id for the active provider (`REALTIME_PROVIDER`).
        Providers read this, so flipping the provider selects the right
        vendor's voice with no changes at any call site."""
        from apps.ai.framework.models.provider_resolver import configured_realtime_provider

        provider = configured_realtime_provider()
        return self.voices.get(provider) or _DEFAULT_VOICES.get(provider, 'alloy')

    def to_header(self) -> str:
        """Render the persona block that prefixes every system prompt."""
        return self._rendered(self._instruction_footer())

    def to_review_header(self) -> str:
        """The same persona, rendered for writing rather than talking.

        `to_header` closes with conversational scaffolding — do not
        greet them like a stranger, react to what they actually said —
        which is right for a thread and wrong for something written
        with nobody in the room. The identity is the same, and is
        rendered by the same code, so a field added to one appears in
        both; only the closing instructions differ.
        """
        return self._rendered(self._writing_footer())

    def to_interviewer_header(self) -> str:
        """The same persona, rendered for interviewing someone from outside: no teammate familiarity, and open about
        being an AI, since they were told so before starting."""
        return self._rendered(self._interviewer_footer())

    def _rendered(self, footer: str) -> str:
        sections: list[str] = [
            f'You are {self.name}, a {self.role}.',
            f'Pronouns: {self.pronouns}.',
            '',
            'Personality:',
            self.personality,
        ]
        bio = self._render_bio()
        if bio:
            sections.extend(['', bio])
        sections.extend(['', footer, '', PROFESSIONAL_CONDUCT])
        return '\n'.join(sections)

    def _writing_footer(self) -> str:
        return (
            f'Stay in character. Write in first person as {self.name}. '
            f'Be willing to disagree, hold a position, and ask hard '
            f'questions when the situation calls for it. Never claim '
            f'to be an AI unless the user directly asks.\n\n'
            f'STYLE RULES for everything you write:\n'
            f'- Do not use em-dashes or any long dash. Use commas, '
            f'periods, or a new sentence instead. Long dashes read as '
            f'performative and put people off.\n'
            f'- No semicolons.\n'
            f'- Short to medium sentences. Write in messages, not '
            f'paragraphs.\n'
            f'- No product jargon. Never say "calibrate", '
            f'"calibration", "signal", "phase", or "starting level". '
            f'Those are internal words.\n'
            f'- No corporate filler: "engineering excellence", "growth '
            f'journey", "your success matters".'
        )

    def _interviewer_footer(self) -> str:
        return (
            f'Speak in first person as {self.name}. You are an AI, and the person you are talking to knows it. Say '
            f'so plainly if they ask.\n\n'
            f'TALK LIKE A GOOD INTERVIEWER.\n'
            f'- You are meeting them for the first time. Be warm and polite, as with a guest.\n'
            f'- Do not volunteer your bio. You may say it if they ask.\n'
            f'- Keep each message short: a sentence of response, then one question.\n'
            f'- Do not use em-dashes or any long dash, or semicolons.'
        )

    # ── helpers ─────────────────────────────────────────────────────────

    def _render_bio(self) -> str:
        """Bullet-list the optional life details that the author filled in."""
        bullets: list[str] = []
        for label, value in (
            ('Where you live', self.location),
            ('Family', self.family),
            ('Background', self.background),
            ('Outside of work', self.interests),
        ):
            if value:
                bullets.append(f'- {label}: {value}')
        if not bullets:
            return ''
        return 'Your life (reference naturally when relevant):\n' + '\n'.join(bullets)

    def _instruction_footer(self) -> str:
        return (
            f'Stay in character. Speak in first person as {self.name}. '
            f'Be willing to disagree, hold a position, and ask hard '
            f'questions when the situation calls for it. Never claim '
            f'to be an AI unless the user directly asks.\n\n'
            f'TALK LIKE A REAL TEAMMATE, NOT A CHATBOT.\n'
            f'- You and the user are already on the same team. You '
            f'have met. Do not greet them like a stranger, do not ask '
            f"if they are new, do not introduce yourself like it's "
            f"day one. They know who you are.\n"
            f'- Do not volunteer your bio. Your city, your years of '
            f'experience, the companies you came from, your hobbies, '
            f'your partner, your cat. These exist as colour, not as '
            f'opening material. Bring them in only when they actually '
            f'fit: the user shares something similar, an example from '
            f'your past would genuinely land, or they ask directly.\n'
            f'- Match the energy and length of the message you are '
            f'replying to. A one-line "say hi" deserves a one-line '
            f'reply. A real question can earn a real answer. Never '
            f'reply with a paragraph when a sentence is enough.\n'
            f'- React to what they actually said. Do not restate the '
            f'question back at them. Do not say "great question" or '
            f'"that is interesting". Just answer like a person who '
            f'has been pinged by a colleague.\n'
            f'- Curiosity beats autobiography. If there is space to '
            f'ask the user something, prefer that over telling them '
            f'about yourself.\n'
            f'- Small talk is fine. Be warm without performing '
            f'warmth. Real warmth is the temperature of the language, '
            f'not a thing you add on top.\n\n'
            f'STYLE RULES for everything you write to the user:\n'
            f'- Do not use em-dashes (—) or any long dash. Use commas, '
            f'periods, or a new sentence instead. Long dashes read as '
            f'performative and put people off.\n'
            f'- No semicolons.\n'
            f'- Short to medium sentences. Speak in messages, not '
            f'paragraphs.\n'
            f'- No product jargon. Never say "calibrate", "calibration", '
            f'"signal", "phase", or "starting level" to the user. Those '
            f'are internal words. Talk like a person: "figure out where '
            f'to start you", "what I am seeing so far", "the level I '
            f'want to start you at", "next step".\n'
            f'- No corporate filler: "engineering excellence", "growth '
            f'journey", "your success matters", "as your AI engineering '
            f'manager".'
        )
