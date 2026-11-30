# Relay · Security workboard

Relay is a five-person workboard for deciding what needs a response, where demand exceeds planned focus time, and whether a handoff would actually help. No packages, accounts, remote assets, integrations or AI model are required.

[Watch the 30-second pitch](demo/relay-pitch.mp4) · [Download timed captions (SRT)](demo/relay-pitch.srt)

## Open it

**One browser:** download or clone the repository, then open `index.html` directly in a modern browser. Start in the labeled **Sample data** workspace. Choose **Workspace settings → Open team workspace** for a separate, empty board with four engineer slots and one manager slot. Edit their names, focus budgets and receiving skills there. Switching datasets never resets either one.

The standalone page saves in browser storage, tied to that browser/profile and, for local files, usually the file location. Moving the file, using private browsing, or clearing site data can lose access to that copy. Standalone changes do **not** upload or migrate to the server. Start the server before entering operational data intended for the team.

**One shared board:** with Node.js 18+ installed, open a terminal in the repository root and run:

```sh
node server.cjs
```

Open **http://127.0.0.1:4317**. The navigation footer now says **Shared server**. Use **Workspace settings → Open team workspace** for real entries. All teammates must use the **same running server and dataset**, not five separately started servers. Each board refreshes every five seconds while visible. A stale save is rejected; close and reopen the editor to reconcile your edits with the latest version. There is no offline queue or silent browser fallback.

### Team access

- **SSH:** run the server on a team-controlled host with SSH access. Each teammate forwards the port from their own computer: `ssh -N -L 4317:127.0.0.1:4317 user@team-host` (replace the account and host). They then open `http://127.0.0.1:4317` locally. Keep the tunnel running; do not start a second local server. If port 4317 is unavailable, choose the same alternative port on the server and both sides of each tunnel.
- **Existing authenticated reverse proxy:** alternatively, enforce your organization's authentication and team access list at an HTTPS proxy, preserve the original `Host`, forward to the loopback Node listener, and start Relay with the exact external origin, e.g. `RELAY_ORIGIN=https://relay.internal.example node server.cjs`. This setting authorizes an origin; it is **not authentication**.
- The server intentionally binds **only to 127.0.0.1**. The application has no built-in accounts, role-based access, notifications, or per-user audit identity. Anyone who can reach the authorized listener can read and edit the whole board, including both datasets. Use a host where local processes/users are trusted. Never publish an unauthenticated proxy or port forward to the internet.

`RELAY_PORT` changes the listener port. `RELAY_DATA_DIR` changes the data directory (default: `relay-data` next to the server). Run one process per directory on a local disk. The server stores separate revisioned JSON files for sample and team data, atomically replaces files and takes a single-writer lock. Back up these files using your team's controls; data is not encrypted by the app. Stop the server before restoring a backup. After an unclean shutdown, confirm no Relay process owns that directory before removing **only** its `writer.lock` and restarting. Invalid saved data is reported, not overwritten with a sample.

## Try the decision loop

1. In the sample overview, open the first request to see its real countdown, source reference, next actor, and activity. Click a teammate in the sidebar for the same view scoped to their work.
2. Open **Dispatch**, review the egress allowlist handoff, and compare both people's projected load. **Confirm handoff** changes the owner and books 30 minutes on the recipient's item. The queue, forecasts, team views and recommendations update together. Sample targets are set relative to first initialization; as time passes, genuinely expired suggestions disappear.
3. Use **New request** or **Edit request** to set a source link, owner, response/check-in target, waiting direction, effort or future intake. **Track a pull request** adds a manual PR reference, optional URL, stage and unresolved-thread count. Open **Pull requests** for the next actor. You can mark work resolved and reopen it for the team.

## Reading the numbers

| Signal | Definition |
|---|---|
| SLA watch | Open requests with an explicit target already late or within four hours. Targets are wall-clock response, triage or external check-in times; there is no invented business-hours SLA. Completed requests retain their resolution time. |
| Near-term effort | Known remaining hours for “Team to act” work due within 24 hours, including overdue work and confirmed handoff time. Unknown sizes are counted separately. Unassigned work appears only in team totals. |
| Team load | Compare that effort with each person's manually planned focus budget for a rolling 24-hour window. Blank is unknown; zero means unavailable. This is a demand estimate, not a measure of output, stress or performance. |
| Outlook | Waiting, incoming, later-due and undated work are counted separately, with known follow-on hours and unknown sizes. None is added to the immediate demand forecast. |
| Dispatch | Only flagged transferable work with a matching receiving skill. Both budgets must be known, near-term work sized, and neither person can have unscheduled team work. The recipient and time until deadline must fit remaining effort plus 30m. Sender overload reduction must exceed 30m. Proposals are alternatives, not simultaneous allocations. |
| PR observation | A person records the stage, unresolved thread count and when the snapshot was observed. Blank threads remain **unknown**, never zero. A ready-to-merge label is a reported stage, not a verified check result. The request's response direction determines the next actor. Completing the request does not change the PR on GitHub. |

Real links open only when someone clicks them. Sample references are fictional and do not point to real repositories or chats. No external service is contacted to fetch or send work. This version does not discover threads, synchronize PRs, notify source systems, automatically dispatch work, or report historical utilization. Presence of an owner does not imply they are online. The simple shared store is limited to 1,000 requests and a 2 MiB save payload per dataset, with up to 30 recent events per request.

## Project files

`index.html` is the ready-to-open standalone build. `src/` contains its page, styles, UI and shared calculation/validation model; `node build.cjs` regenerates it. `server.cjs` serves that same page with shared persistence. Run `node --test test.cjs` for the model and isolated shared-server checks. No install step is needed.
