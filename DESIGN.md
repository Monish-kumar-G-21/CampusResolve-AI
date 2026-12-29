# Design notes

## One case, several witnesses

The client suggests up to three open matches. An identical title or a photo within six differing bits qualifies at the same normalized location. Otherwise matching categories need weighted text similarity above 0.25. Low-contrast photos skip hashing. The code compares original attachments only. Similar rooms and repeated generic terms can produce false positives, so the user can file separately. Linking can raise priority but never lower it.

## State and consistency

| Current | Action | Next | Team permission |
| --- | --- | --- | --- |
| Open | Start | In progress | Staff |
| In progress | Submit repair | Verify | Staff |
| Verify | Confirm fix | Resolved | Reporter |
| Verify or resolved | Reopen | Open | Either |
| Any unresolved | Link report | Unchanged | Either |

The team API takes JSON POST requests with the X-Campus-Key header. The client keeps the key in memory. POST /api/board returns role and rows. POST /api/report creates a case. POST /api/change takes the case ID, history length as version, action and supporting note or evidence. PostgreSQL locks the row during updates. A stale version returns HTTP 409 so the client can refresh. The browser demo checks the same version in a read-write IndexedDB transaction.

POST /api/forecast sends only aggregate category counts to the Python service. The browser calculates an estimate if that service is unavailable. Redis is optional for correctness.

## Pilot boundaries

Team assignment is a queue label. Staff select their queue in the dashboard. Refresh to see other users' changes. No emails, emergency alerts or external work orders are generated. Shared role keys cannot establish who filed a case or confirm that a specific person verified it. An after photo is evidence for human review and does not prove a fix.

The browser resizes photos to at most 900 pixels on the long side and encodes JPEG. Voice recording stops after 30 seconds in supported browsers. Audio playback depends on browser codecs. The service stores media inline and returns the entire board, suitable only for a small test dataset. At scale use paginated queries, separate attachment storage, content inspection and individual audit records. Before operational use, evaluate routing errors and duplicate suggestions on consented, labelled campus examples.
