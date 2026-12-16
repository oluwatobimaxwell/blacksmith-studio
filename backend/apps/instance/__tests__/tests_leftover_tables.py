from __future__ import annotations

from unittest import skipUnless

from django.contrib.contenttypes.models import ContentType
from django.db import connection
from django.test import TestCase

from apps.instance.services.leftover_tables import LeftoverTables


@skipUnless(connection.vendor == 'postgresql', 'Only PostgreSQL holds an older install.')
class LeftoverTablesTests(TestCase):
    def test_should_free_a_leftover_table_and_keep_its_rows(self) -> None:
        row = ContentType.objects.create(app_label='gone', model='note')
        with connection.cursor() as cursor:
            cursor.execute('CREATE TABLE gone_note (type_id integer REFERENCES django_content_type (id))')
            cursor.execute('INSERT INTO gone_note VALUES (%s)', [row.pk])

            LeftoverTables().release()

            cursor.execute('DELETE FROM django_content_type WHERE id = %s', [row.pk])
            cursor.execute('SELECT count(*) FROM gone_note')
            self.assertEqual(cursor.fetchone()[0], 1)

    def test_should_leave_our_own_tables_linked(self) -> None:
        before = self._link_count()

        LeftoverTables().release()

        self.assertEqual(self._link_count(), before)

    @staticmethod
    def _link_count() -> int:
        with connection.cursor() as cursor:
            cursor.execute("SELECT count(*) FROM pg_constraint WHERE contype = 'f'")
            return cursor.fetchone()[0]
