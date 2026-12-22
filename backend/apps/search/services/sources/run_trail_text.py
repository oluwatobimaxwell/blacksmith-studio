"""`RunTrailText`: what a teammate's finished turns showed in the chat, as words to match."""

from __future__ import annotations

from django.db.models import F, Func, QuerySet, TextField


class RunTrailText(Func):
    """A turn's kept steps hold its replies, plans and questions beside its tool calls. Only what the chat shows as
    words is read: a reply as said, a plan's text, a question asked, and the answers and note given to one. Each
    becomes one line, in order.

    A card's line is the JSON the reporter wrote for it, always an object: its strings are read, its keys are not.
    """

    output_field = TextField()
    template = """(
        SELECT string_agg(
            CASE WHEN t.s->>'kind' = '{said}' THEN t.s->>'line'
            ELSE (
                SELECT string_agg(v #>> '{{}}', ' ')
                FROM jsonb_path_query(
                    CASE t.s->>'kind'
                        WHEN '{plan}' THEN jsonb_build_array((t.s->>'line')::jsonb -> 'plan')
                        WHEN '{ask}' THEN jsonb_path_query_array((t.s->>'line')::jsonb, '$.questions[*].question')
                        ELSE jsonb_build_array((t.s->>'line')::jsonb -> 'answers', (t.s->>'line')::jsonb -> 'note')
                    END,
                    'strict $.** ? (@.type() == "string")'
                ) AS v
            ) END,
            E'\\n' ORDER BY t.ord
        )
        FROM jsonb_array_elements(%(expressions)s) WITH ORDINALITY AS t(s, ord)
        WHERE t.s->>'kind' IN ('{said}', '{plan}', '{ask}', '{answer}')
          AND (t.s->>'kind' = '{said}' OR left(t.s->>'line', 1) = '{{')
    )"""

    def __init__(self, steps: str = 'steps') -> None:
        from services.developer.progress.trail import ANSWER, ASK, PLAN, SAID

        self.template = self.template.format(said=SAID, plan=PLAN, ask=ASK, answer=ANSWER)
        super().__init__(F(steps))

    @classmethod
    def annotated(cls, trails: QuerySet) -> QuerySet:
        return trails.annotate(_text=cls())
