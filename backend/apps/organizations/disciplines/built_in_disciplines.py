"""The disciplines every workspace starts with, in the order the pickers offer them. Manage them here: add, rename or reorder
one and it is offered when joining, shown on the roster and told to the agents; nothing else changes, as a membership
stores its discipline's key as plain text. A discipline with a focus is an engineering one: it sets that focus on the membership,
and the agents may hand its people tickets to build. A workspace adds its own beside these and may hide any of them but
`FALLBACK_DISCIPLINE_KEY`, the discipline somebody is given when theirs is deleted."""

from __future__ import annotations

from apps.organizations.disciplines.discipline import Discipline
from apps.projects.models.project import Specialization

__all__ = ['BUILT_IN_DISCIPLINES', 'FALLBACK_DISCIPLINE_KEY']

BUILT_IN_DISCIPLINES: tuple[Discipline, ...] = (
    Discipline('frontend', 'Frontend', focus=Specialization.FRONTEND),
    Discipline('backend', 'Backend', focus=Specialization.BACKEND),
    Discipline('fullstack', 'Full-stack', focus=Specialization.FULLSTACK),
    Discipline('mobile', 'Mobile', focus=Specialization.MOBILE),
    Discipline('database', 'Database', focus=Specialization.DATABASE),
    Discipline('infrastructure', 'Infrastructure', focus=Specialization.INFRASTRUCTURE),
    Discipline('ml', 'ML', focus=Specialization.ML),
    Discipline('ai_engineering', 'AI Engineering', focus=Specialization.AI_ENGINEERING),
    Discipline('qa', 'Quality Assurance', focus=Specialization.QA),
    Discipline('product', 'Product'),
    Discipline('design', 'Design'),
    Discipline('marketing', 'Marketing'),
    Discipline('sales', 'Sales'),
    Discipline('operations', 'Operations'),
    Discipline('support', 'Support'),
    Discipline('other', 'Other'),
)

FALLBACK_DISCIPLINE_KEY = 'other'
