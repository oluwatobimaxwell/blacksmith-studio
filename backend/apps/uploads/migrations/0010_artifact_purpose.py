from django.db import migrations, models


def respell(apps, schema_editor, old, new):
    apps.get_model('uploads', 'Upload').objects.filter(purpose=old).update(purpose=new)


class Migration(migrations.Migration):

    dependencies = [
        ('uploads', '0009_artefact_purpose'),
    ]

    operations = [
        migrations.AlterField(
            model_name='upload',
            name='purpose',
            field=models.CharField(choices=[('qa_evidence', 'Evidence of a failed test case'), ('design_review', 'A screenshot kept with a design review'), ('chat_attachment', 'A file sent in a conversation'), ('task_message', "A file sent to a ticket's teammate"), ('import', 'A file to import'), ('profile_photo', "A person's photo"), ('board_logo', "A company's logo on its job board"), ('cv', 'A CV sent with a job application'), ('profile_cv', "A CV kept on a person's profile"), ('project_doc', "A file kept with a project's docs"), ('artifact', "The file an artifact keeps, such as a page's HTML")], max_length=24),
        ),
        migrations.RunPython(
            lambda apps, editor: respell(apps, editor, 'artefact', 'artifact'),
            lambda apps, editor: respell(apps, editor, 'artifact', 'artefact'),
        ),
    ]
