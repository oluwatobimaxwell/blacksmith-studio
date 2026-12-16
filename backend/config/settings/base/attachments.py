"""Attachment extraction — turning a file the model can't open into text.

A model that can't read a `.docx` gets a filename reference instead of
the file. Extraction closes that gap by converting the attachment to
markdown *before* the runner serializes history, so the existing text
budget carries it. Runs entirely in-process — no vendor, no key, no
per-file cost.

Unlike the rest of the package, this module reads its own environment
rather than taking it from `env.py`: the feature's dials and the one
derived limit they have to agree with are easier to keep in step when
they sit together. Anything added here should follow suit, so the
module stays the whole story for extraction.
"""

from config.settings.base.__utils__ import flag, text

# --- Environment ---

# Off by default: the deploy is a no-op until an environment opts in.
ATTACHMENT_EXTRACTION_ENABLED = (
    flag('ATTACHMENT_EXTRACTION_ENABLED')
)

# Wall-clock ceiling for one attachment. Conversion runs inside the
# send-message request, so this is latency the user feels; past it the
# attachment degrades to the reference it would have been anyway.
ATTACHMENT_EXTRACTION_TIMEOUT = float(
    text('ATTACHMENT_EXTRACTION_TIMEOUT', '8'),
)

# --- Derived ---

# Converted text is stored capped, because the runner's per-file budget
# (`AttachmentInflater.MAX_FILE_TEXT_BYTES`, which reads this) can never
# hand out more than this to a single attachment — anything past it
# would be a column nobody reads. Not an env var: the two sides have to
# be the same number, and a deployment that could set one without the
# other is a way for them to disagree.
ATTACHMENT_EXTRACTION_MAX_BYTES = 64 * 1024
