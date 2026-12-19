/** What an app's screen may do in its frame. It runs on an origin of its own, so same-origin reaches only its own
 *  files, never Studio's session; no popups, top navigation or downloads. */
export const APP_FRAME_SANDBOX = 'allow-scripts allow-same-origin allow-forms'
