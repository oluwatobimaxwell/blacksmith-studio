"""Clear the embedding cells SQLite filled with the column's own name.

Earlier migrations gated `AddField(VectorField(...))` behind
`PostgresOnly`, which left the column out of the SQLite table while
Django's model state carried it. The next operation to remake the table
built its `INSERT ... SELECT` list from the model, so it selected a
column the source table did not have — and SQLite, rather than raising,
resolved the double-quoted identifier as a string literal. Every row
alive at that moment received the text `embedding` where a vector
belongs, and reading one raises `ValueError` inside pgvector's
`from_db_value`, taking down every endpoint that loads the row.

The gating is gone, but the rows it damaged are still on disk. Nulling
them hands them back to the embedding refresh task. Postgres was never
affected: there the column has always existed and is typed.

Sweeps by column rather than by a list of models so it also reaches the
tables damaged by the older migrations, and any that follow.
"""

from django.db import migrations

SYNTHESISED = 'embedding'


def clear_synthesised_embeddings(apps, schema_editor):
    connection = schema_editor.connection
    if connection.vendor != 'sqlite':
        return

    with connection.cursor() as cursor:
        cursor.execute("SELECT name FROM sqlite_master WHERE type = 'table'")
        tables = [row[0] for row in cursor.fetchall()]
        for table in tables:
            cursor.execute(f'PRAGMA table_info("{table}")')
            if not any(column[1] == 'embedding' for column in cursor.fetchall()):
                continue
            cursor.execute(
                f'UPDATE "{table}" SET embedding = NULL WHERE embedding = %s',
                [SYNTHESISED],
            )


class Migration(migrations.Migration):

    dependencies = [
        ('projects', '0060_project_embedding_project_embedding_text_hash_and_more'),
    ]

    operations = [
        migrations.RunPython(
            clear_synthesised_embeddings,
            migrations.RunPython.noop,
        ),
    ]
