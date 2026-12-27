"""What an upload is for, and how far it has got."""

from django.db import models

__all__ = ['UploadPurpose', 'UploadState']


class UploadPurpose(models.TextChoices):
    QA_EVIDENCE = 'qa_evidence', 'Evidence of a failed test case'
    PREVIEW_SHOT = 'preview_shot', "A screenshot an agent took of a ticket's preview"
    DESIGN_REVIEW = 'design_review', 'A screenshot kept with a design review'
    CHAT_ATTACHMENT = 'chat_attachment', 'A file sent in a conversation'
    TASK_MESSAGE = 'task_message', "A file sent to a ticket's teammate"
    IMPORT = 'import', 'A file to import'
    PROFILE_PHOTO = 'profile_photo', "A person's photo"
    BOARD_LOGO = 'board_logo', "A company's logo on its job board"
    CV = 'cv', 'A CV sent with a job application'
    PROFILE_CV = 'profile_cv', "A CV kept on a person's profile"
    PROJECT_DOC = 'project_doc', "A file kept with a project's docs"
    ARTIFACT = 'artifact', "The file an artifact keeps, such as a page's HTML"
    WHITEBOARD_IMAGE = 'whiteboard_image', 'A picture on a whiteboard'
    APP_BUNDLE = 'app_bundle', "An app's code, uploaded into a workspace"
    APP_SOURCE = 'app_source', "An app's source, saved as it is built in Studio"


class UploadState(models.TextChoices):
    #: Allowed, and perhaps in the bucket; not yet part of anything.
    GRANTED = 'granted', 'Granted'
    #: Checked and made part of the record it was for.
    ATTACHED = 'attached', 'Attached'
