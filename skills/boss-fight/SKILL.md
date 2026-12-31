---
name: boss-fight
description: Beat a change by explaining why it works. Use before merging, or when the user wants a rematch on merged changes.
---

The change is the boss. The user beats it by explaining it in their own words.

Read the change, then ask one question: **why** is it built this way, or **what breaks** without it? Pick the decision that would hurt most if it were wrong. Wait for the answer.

- **Win**: they give the reason. Any language, any length.
- **Hit**: they only say what the code does. Ask for the why.
- **Miss**: explain it with an example from this project, then ask something smaller.

No merge before a win. A win counts only for the code you asked about, and it is not an order to merge. Only the user can win, never another agent on their behalf. If they insist on skipping, remind them once, then it is their call.

**Rematch**: three questions about changes that are already merged, one at a time. Finish with the score and what to read again.
