# Generated for the Sprint.brief surface.

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("sprints", "0009_sprint_focus_competency_slug_sprint_focus_set_at_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="sprint",
            name="brief",
            field=models.TextField(blank=True, default=""),
        ),
        migrations.AddField(
            model_name="sprint",
            name="brief_set_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="sprint",
            name="brief_set_by_agent",
            field=models.CharField(
                blank=True,
                choices=[
                    ("adaeze", "Adaeze (EM)"),
                    ("maya", "Maya (TL)"),
                    ("lars", "Lars (Staff)"),
                    ("tunde", "Tunde (Senior Backend)"),
                    ("ravi", "Ravi (Senior Frontend)"),
                    ("rosa", "Rosa (Senior Database)"),
                    ("naledi", "Naledi (PM)"),
                    ("mei", "Mei (Designer)"),
                    ("yusuf", "Yusuf (DevOps)"),
                    ("aleks", "Aleks (Security)"),
                    ("farah", "Farah (QA)"),
                ],
                default="",
                max_length=64,
            ),
        ),
        migrations.AlterField(
            model_name="sprintevent",
            name="action",
            field=models.CharField(
                choices=[
                    ("sprint_planned", "Sprint planned"),
                    ("sprint_started", "Sprint started"),
                    ("sprint_completed", "Sprint completed"),
                    ("sprint_archived", "Sprint archived"),
                    ("sprint_reopened", "Sprint reopened"),
                    ("sprint_updated", "Sprint updated"),
                    ("member_added", "Member added"),
                    ("member_removed", "Member removed"),
                    ("task_created", "Task created"),
                    ("tasks_drafted", "Tasks drafted"),
                    ("task_enriched", "Task enriched"),
                    ("task_enrichment_failed", "Task enrichment failed"),
                    ("task_updated", "Task updated"),
                    ("task_assigned", "Task assigned"),
                    ("task_status_changed", "Task status changed"),
                    ("task_carried_over", "Task carried over"),
                    ("task_deleted", "Task deleted"),
                    ("em_note_set", "EM note set"),
                    ("focus_set", "Sprint focus set"),
                    ("brief_set", "Sprint brief set"),
                ],
                max_length=32,
            ),
        ),
    ]
