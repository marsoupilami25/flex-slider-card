# Specification

Before you write or change a file of `specs/`, read
`.specify/memory/constitution.md`: it says how the specs are written and numbered.

# Reviews

The documents (specs, guides) are reviewed with
[MRSF](https://github.com/wictorwilen/MRSF), the *Sidemark* extension of VS Code.
The comments on `<name>.md` are in `<name>.md.review.yaml`, next to it. These files
are not in git.

When asked to handle a review:

1. Read the comments that are not resolved, and correct the document.
2. Answer each comment in the same file, in its language: add to `comments` an item
   with `id` (a new UUID, quoted), `author: Claude`, `timestamp` (ISO, quoted),
   `text`, `resolved: false` and `reply_to: <id of the comment>`.
3. Never change, resolve or delete the comments of someone else.
4. Then ask the reviewer to run *Sidemark: Refresh Comments* before they add a
   comment: the extension keeps the file in memory, and can overwrite the answers.
