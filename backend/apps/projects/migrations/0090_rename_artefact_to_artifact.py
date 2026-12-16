from django.conf import settings
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('projects', '0089_artefact_threads'),
    ]

    operations = [
        migrations.RenameModel('ArtefactThread', 'ArtifactThread'),
        migrations.RenameModel('ArtefactSuggestion', 'ArtifactSuggestion'),
        migrations.RenameIndex(
            model_name='artifactthread',
            new_name='projects_ar_documen_61970f_idx',
            old_name='projects_ar_documen_e3973a_idx',
        ),
        migrations.AlterField(
            model_name='artifactsuggestion',
            name='made_by_user',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='artifact_suggestions', to=settings.AUTH_USER_MODEL),
        ),
        migrations.AlterField(
            model_name='artifactthread',
            name='created_by_user',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='artifact_threads', to=settings.AUTH_USER_MODEL),
        ),
    ]
