/** The id a chat's attachments of one kind are kept under: the chat's own id with the kind. */
export const composerListId = (ownerId: string, kind: string) => `studio:${ownerId}:${kind}`

/** Every kind of attachment a code chat's next message carries, so sending can take them all at once. */
export const COMPOSER_LIST_KINDS = ['references', 'design-notes', 'code-notes', 'threats', 'docs', 'logs', 'app-cards']
