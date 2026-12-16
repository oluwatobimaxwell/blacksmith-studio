from django.db.migrations import CreateModel

__all__ = ['AdoptModel']


class AdoptModel(CreateModel):
    """A model that moved here from another app: an older database keeps the table it has, rows and all."""

    # Undoing it would drop a table that was there first.
    reversible = False

    def database_forwards(self, app_label, schema_editor, from_state, to_state):
        if self.options['db_table'] not in schema_editor.connection.introspection.table_names():
            super().database_forwards(app_label, schema_editor, from_state, to_state)
