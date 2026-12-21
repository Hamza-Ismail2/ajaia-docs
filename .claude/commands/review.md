---
description: Run the independent reviewer subagent on the current phase and triage its findings
---

Use the `reviewer` subagent to review: $ARGUMENTS (default: all changes since the last tag or since `main` if on a branch).

Then, for each finding:
- **Must fix** → fix it now, each fix as its own small commit via the /checkpoint flow.
- **Should fix / Nits** → fix if under ~5 minutes, otherwise list it under "Known gaps" in README.
- If you disagree with a finding, say why — don't silently skip it.

Finally append a short entry to `docs/REVIEWS.md`:
```
## <date> — <phase name>
Verdict: ...
Fixed: ...
Deferred (with reason): ...
Rejected (with reason): ...
```
