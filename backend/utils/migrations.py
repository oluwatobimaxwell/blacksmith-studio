"""Migration helpers for operations that only make sense on Postgres.

pgvector's `HnswIndex` emits Postgres-specific DDL — `USING hnsw` with
a vector opclass — that SQLite cannot parse. `postgres_only_index()`
creates one on Postgres and skips it everywhere else.

Anything gated here must be invisible to Django's model state, because
state is what a SQLite table remake replays. A gated operation that
*does* alter state leaves the state describing something the table has
never had, and the next remake tries to reproduce it — see
`postgres_only_index` for the index case and `PostgresOnly.__init__`
for the column one. Both failure modes were paid for in full once.
"""

from __future__ import annotations

from django.db.migrations.operations.base import Operation
from django.db.migrations.operations.fields import AddField, RemoveField
from django.db.migrations.operations.models import AddIndex
from django.db.migrations.operations.special import SeparateDatabaseAndState
from django.db.models import Index


class PostgresOnly(Operation):
    """Run `wrapped`'s DB side only on Postgres backends; apply its
    state delta everywhere so the model registry stays in sync.

    For index operations — `AddIndex(HnswIndex(...))`, `RemoveIndex` —
    and other Postgres-only DDL that leaves the table's columns alone.

    `AlterField` is allowed: the column exists on both backends either
    way, and SQLite ignores the declared type, so skipping the alter
    changes nothing it can observe.
    """

    reduces_to_sql = False
    reversible = True

    def __init__(self, wrapped: Operation) -> None:
        # Refused rather than documented-against, because the failure is
        # silent and arrives much later. Gating a column puts the field
        # in Django's state while the SQLite table lacks it; the next
        # operation that remakes the table (SQLite remakes for any NOT
        # NULL or defaulted AddField) builds its INSERT...SELECT column
        # list from the model, so it selects a column the source table
        # does not have. SQLite then resolves the double-quoted
        # identifier as a string literal instead of raising, and every
        # row silently receives the field's own name as its value.
        # `vector(n)` is a legal free-form SQLite column type, so there
        # is nothing to gate in the first place.
        if isinstance(wrapped, (AddField, RemoveField)):
            raise TypeError(
                f'PostgresOnly cannot gate column DDL ({wrapped.describe()}). '
                'A gated column is absent from the table but present in '
                'model state, and the next SQLite table remake fills it '
                f'with the literal string "{wrapped.name}". Let the column '
                'be created on every backend and gate only the index.'
            )
        self.wrapped = wrapped

    def state_forwards(self, app_label, state):
        self.wrapped.state_forwards(app_label, state)

    def database_forwards(self, app_label, schema_editor, from_state, to_state):
        if schema_editor.connection.vendor != 'postgresql':
            return
        self.wrapped.database_forwards(app_label, schema_editor, from_state, to_state)

    def database_backwards(self, app_label, schema_editor, from_state, to_state):
        if schema_editor.connection.vendor != 'postgresql':
            return
        self.wrapped.database_backwards(app_label, schema_editor, from_state, to_state)

    def describe(self) -> str:
        return f'PostgresOnly({self.wrapped.describe()})'

    def deconstruct(self):
        return (
            'utils.migrations.PostgresOnly',
            [self.wrapped],
            {},
        )

    @property
    def migration_name_fragment(self) -> str:
        return self.wrapped.migration_name_fragment


def postgres_only_index(*, model_name: str, index: Index) -> Operation:
    """Create `index` on Postgres, and leave Django's model state alone.

    The index is deliberately absent from the model's `Meta.indexes`.
    Django rebuilds every index in `Meta` whenever SQLite remakes a
    table — which it does for any NOT NULL or defaulted `AddField` —
    and a `CREATE INDEX ... USING hnsw` reaches SQLite as a syntax
    error at `WITH`. Gating the `AddIndex` operation alone does not
    help: the state delta still lands, so the index is still in `Meta`
    by the time some later migration remakes the table.

    So the index lives here, in the migration, and nowhere else. The
    cost is that `makemigrations` cannot see it — a change to its
    definition needs a hand-written migration, and this is the only
    place that records it exists.

    `AddIndex` still generates the DDL, rather than a hand-written
    `RunSQL`, so the SQL stays pgvector's to define.
    """

    return PostgresOnly(
        SeparateDatabaseAndState(
            database_operations=[AddIndex(model_name=model_name, index=index)],
        )
    )
