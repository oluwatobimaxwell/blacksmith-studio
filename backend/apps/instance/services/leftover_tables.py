"""`LeftoverTables`: tables in the database that no app installed here owns."""

from __future__ import annotations

from django.db import connection

__all__ = ['LeftoverTables']


class LeftoverTables:
    """Tables left by apps an older version held. Their rows still point at ours, and the database refuses to delete
    a row something points at."""

    def release(self) -> None:
        """Take away their links to our tables, and keep the tables and their rows."""
        if connection.vendor != 'postgresql':
            return
        with connection.cursor() as cursor:
            for table, constraint in self._links(cursor):
                cursor.execute(
                    f'ALTER TABLE {connection.ops.quote_name(table)} '
                    f'DROP CONSTRAINT {connection.ops.quote_name(constraint)}',
                )

    @staticmethod
    def _links(cursor) -> list[tuple[str, str]]:
        """Each foreign key from a leftover table to one of ours, as its table and its name."""
        ours = [*connection.introspection.django_table_names(), 'django_migrations']
        cursor.execute(
            """
            SELECT source.relname, link.conname
            FROM pg_constraint link
            JOIN pg_class source ON source.oid = link.conrelid
            JOIN pg_class target ON target.oid = link.confrelid
            WHERE link.contype = 'f'
              AND source.relnamespace = current_schema()::regnamespace
              AND NOT source.relname = ANY(%s)
              AND target.relname = ANY(%s)
            """,
            [ours, ours],
        )
        return cursor.fetchall()
