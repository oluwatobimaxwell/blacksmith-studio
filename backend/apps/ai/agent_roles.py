from django.db import models


class AgentRole(models.TextChoices):
    """The roles agents fill, for callers that mean the role not the
    persona.

    Separate from `AgentSlug` because the two answer different questions.
    A slug names *who* ('adaeze'); a role names *what they do for the
    team* ('em'). Callers that say "the lead is the TL" want the role, so
    a persona swap costs them nothing — migration `0039` renamed the EM's
    slug across every slug column in the database without touching a
    single role.

    A leaf module for the same reason `agent_slugs` is one: this enum has
    no dependencies, so anything can import it — track definitions in
    `apps.curriculum`, the seeder, the tutor resolver — without pulling in
    `apps.teammates.agents`, which imports every agent class and transitively
    their tools, and closes a cycle back through those tools' models.
    Each agent declares its `role_key` from here, so the enum and the
    roster cannot drift.

    Labels are the role tags, matching `AgentSlug`'s.
    """

    EM = 'em', 'EM'
    TL = 'tl', 'TL'
    STAFF = 'staff', 'Staff'
    SENIOR_BE = 'senior_be', 'Senior Backend'
    SENIOR_FE = 'senior_fe', 'Senior Frontend'
    SENIOR_DB = 'senior_db', 'Senior Database'
    PM = 'pm', 'PM'
    DESIGNER = 'designer', 'Designer'
    DEVOPS = 'devops', 'DevOps'
    SECURITY = 'security', 'Security'
    QA = 'qa', 'QA'
    TECHNICAL_RECRUITER = 'technical_recruiter', 'Talent partner'
