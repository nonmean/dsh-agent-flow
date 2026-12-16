# Agent flow — design

This document describes how the `@local/agent-flow` bundle is built: which DeepSeek Harness surfaces it occupies, where its data comes from, how the two tab types relate, and what it deliberately does not do.

## Goal

Show, beside a conversation, which agents produced it: the main agent and the subagents it delegated to, each with the task it was given and enough measurement to tell what is happening now and what it cost.

The feature is a view over existing session data and one derived Host projection. It adds no model-facing input, no tools, and no plugin-owned storage beyond that projection's derived cache.

## Surfaces

| Surface | Kind | Purpose |
| --- | --- | --- |
| `conversation.session.header.utilities` | list entry (id `@local/agent-flow`, order 0) | A 28px round control with the agent-flow glyph that opens the overview tab. |
| `sidebar.right.pane.tab` key `@local/agent-flow` | keyed slot body | The overview tab (`agent-flow`): main-agent card plus a compact subagent tree. |
| `sidebar.right.pane.tab` key `@local/agent-flow-map` | keyed slot body | The detailed flow-map tab (`agent-flow-map`): the connected tree with full task text and per-agent actions. |
| `sidebar.right.pane.tab.title` | not registered | The chip uses the title captured by the tab registry (`Agent flow`, `Flow map`). |
| Right-sidebar guide entry | `guide` on the overview type, order 40 | Discoverability in the guide page and its More menu. |
| `sessionProjections` key `agentFlowDigest` (Host) | wire projection, `summary: false` | Per-agent digest folded from the session's own log: input, output, turn outcome, tool use, verification checks. |

Both tabs live in the right sidebar, so they stay visible beside Chat and Trajectory, which are shared views of the conversation.

## Navigation

The two tab types form a small two-step flow:

```
header button / guide ──▶ overview tab
                            │  click an agent row
                            ▼
                          flow map (focused on that agent)
                            │  back control
                            └──▶ overview tab
```

- A row calls `tab.actions.openTab('agent-flow-map', { params: { focus: id }, replaceTab: true })`. The map takes the overview tab's place in its pane, so the transition is a redirect, not a second tab.
- The map reads the focus from `useTabInfo().tab.navigation.params` and scrolls the matching card into view once it is present in the tree.
- The map's back control calls `tab.actions.openTab('agent-flow', { replaceTab: true })`.
- The overview header's map button opens the map without a focus, so no card starts selected.
- The trailing chevron on an overview row keeps the earlier behavior: `ctx.sidebarRight.openResource('dsh-resource://subagentchat/session/<child>?parent=…&mode=…', { kind: 'subagentchat', preferNewPane: true })` opens that subagent's conversation beside the flow. If the subagent chat type is absent, the plugin falls back to `ctx.uiWorkspace.openSession(address)`.

## Data

The tabs read client state the browser already holds and one digest projection served by the bundle's Host half. Before the digest existed, nothing was fetched for the plugin itself; now each agent's digest is read on demand (see below).

| Source | Read through | Used for |
| --- | --- | --- |
| Session list | `useSessions(snapshot => snapshot)` | Session rows (`byId`) and held projections (`projectionsBySession`). |
| Live status table | `useSessionStatus(snapshot => snapshot)` | Authoritative `running` per agent; the list row is only a fallback. |
| `subagentCatalog` projection | the parent's `projectionsBySession[parentId].values.subagentCatalog` | Direct children: mode (`continuable` / `one-shot` / `external` / `unknown`), creation label, agent name. |
| `subagentTiming` projection | the child's summary `projectionValues.subagentTiming` | Accumulated turn duration, open-turn bounds, and `lastTurnCompleted`. |
| `tokenUsage` projection | the summary `projectionValues.tokenUsage` | Sum of the four durable provider-usage buckets. |
| Session title | the summary `title` / `displayTitle` | Main-agent card title, and the task fallback for children without a creation label. |
| `agentFlowDigest` projection | `ctx.remote.session.projections({ sessionId })` | Compact digest: input, output, outcome, turns, tool calls and errors, verification checks, tool counts. |

### Building the tree

`buildFlow(snapshot, sessionId, parentOf, statuses)` runs in a `useMemo`:

1. **Root resolution.** Walk `parentOf(id)` (`ctx.sessions.subagentAddress`) and the list row's `parentId` upward until there is no parent, guarding against cycles. The result is the flow the current sidebar belongs to, even when the main conversation is a subagent.
2. **Depth-first traversal** from the root through each held catalog, marking visited ids so a fork or a malformed catalog cannot loop. External children are leaves.
3. **Per-node facts:** live/fallback running state, `completed` from the timing projection, tokens, timing, and `isCurrent` for the session that owns the sidebar.

`useFlowData` also schedules one `ctx.sessions.refreshProjections(id)` per local agent per mount, tracked in a `useRef`, so a catalog that was never loaded appears after the first pass. External tasks have no Session and are skipped. A failed read surfaces as the projection's `error` state and is retried by the user.

Each local agent's digest is read with `ctx.remote.session.projections({ sessionId }, signal)` into component state, one read per agent when the agent set changes, when the user refreshes, and when an agent stops running. The request is aborted when the tab body unmounts or the agent set changes.

### Live updates

Duration text repaints once a second while anything runs (`useNow`); the interval is removed when nothing runs. Running/completed changes come from the status and session-list subscriptions, not from polling. When an agent's running state flips from true to false, `useFlowData` re-reads the digests so the finished agent's final output replaces its partial one.

## Rendering

- **Overview** — a main-agent card (`MAIN AGENT` caption, conversation title, status, tokens) above a `role="tree"` of `treeitem` rows. A row shows the task as its primary line, with the agent name, `Current` marker, mode chip, duration, and tokens beneath it; status sits at the right of the task line.
- **Per-agent digest** — each map card (and the map's main-agent card) shows the digest under its foot: **Input** (first direct task message, clipped to 3 lines), **Output** (latest text answer, clipped to 4 lines), **Quality** (last turn outcome, turns, tool calls, failed tool calls), **Checks** (each detected test/lint/typecheck/build command with a green ✓ passed, red ✗ failed, or grey … pending mark and a screen-reader status), and **Tools** (name × count, top eight). Full text is in the row's `title`. The overview tab stays compact and does not show digests.
- **Wide and fullscreen** — the tab bodies read `useTabInfo().sidebar.fullscreen` and mark their root with `data-fullscreen`. In fullscreen the scroll container gets 28/32/56 px padding and its content sits in a `.dsh-af-frame` capped at 1080 px, centred. The root is also a CSS size container: at a content width of 820 px or more, type sizes, padding, spacing, and controls step up (task 14 px, digest 12 px, name 14 px, status pill 11 px, 32 px controls) and the digest becomes a two-column grid with Input/Output and Quality/Checks side by side and Tools spanning both columns. Below that width the compact single-column layout is unchanged. This is pure CSS; the measured links re-run on resize as before.
- **Usage heat** — map cards, the map's main-agent card, and overview rows carry `data-heat` (0–3) computed from runtime and token usage. The map card accent bar, the icon orb, and the duration/token metrics take the heat color: green (low), amber, orange, red (high). Runtime thresholds are 30 s / 2 min / 10 min; token thresholds are 5k / 30k / 100k; the higher of the two scales wins. The main-agent card has no runtime projection, so its heat follows tokens only; external tasks and sessions without measurements stay neutral. A legend with the four swatches and a tooltip naming the thresholds sits above the map; overview rows color only their metrics and carry no legend.
- **Map** — the same root card, then the connected tree on a dotted canvas. A measured SVG layer draws one rounded rail connector per card from its parent and follows wrapping tasks, fonts, and resizes; links to running agents carry moving dashes. Each card has a state-tinted icon orb and accent bar, the agent name and status pill, the full task, mode/duration/tokens, the child count, and an `Open conversation` button for local agents. Running cards get an accent glow and a slow sheen, completed cards a success tint, and cards rise in with a short stagger. Cards are selectable buttons; the focused card is outlined with the accent color and marked `aria-pressed`.
- Both tabs use one `<style>` element rendered by the component, class prefix `dsh-af-`, and only `--dsw-alias-*` / `--dsw-font-*` / `--dsw-focus-ring-*` tokens. No Harness Client package is imported; React comes from the browser module table.
- Copy is registered in the `agentFlow` locale namespace in English and Chinese. Durations, statuses, modes, and empty/error text are localized with `{placeholders}`.
- Motion is limited to the running pulse, the card rise, the running-card sheen, and the link dash flow; `prefers-reduced-motion` disables all four. The link SVG is decorative (`aria-hidden`, unfocusable) and every card keeps its full text as its accessible name.

### States

| Projection state | What the area under the main-agent card shows |
| --- | --- |
| `ready` and no children | “No subagents yet” with guidance |
| `ready` with children | the tree |
| `loading` / `idle` / absent | “Loading agents…” |
| `error` | “Could not read the agent flow.” plus a Retry button |
| `migration-required` | “The agent flow is unavailable for this conversation.” |

## Lifecycle

All registrations sit on the plugin's own context: `ctx.effect` owns the locale dictionary, the two tab types, and the type registration; `ctx.slots.inject` owns the two tab bodies and the header control, so they disappear when the sidebar slot declaration collapses. The Host half registers `agentFlowDigest` on the plugin's context through `ctx.sessionProjections.register`, so disabling the bundle releases the projection and its checkpoints stop being maintained. Disabling the bundle removes the header button, the guide entry, both bodies, and the digest; an already-open tab shows the sidebar's “nothing can view this” notice. No timers, listeners, or DOM nodes are left behind.

### Per-agent digest

The Host projection lives in `index.js`. Its state is plain JSON with `stateVersion: 1`: the inherited prefix length, input text, latest output text, closed-turn count, tool-call and tool-error counts, tool-name counts, last outcome, and last turn error. `init` records the Session's fork-inherited prefix and `apply` ignores events at or before it, so a fork child's digest covers only its own work.

- **Input** is the first own `user/message` whose source kind is `user` or `agent-message` (injected context and runtime notices are skipped). The relay heading an agent message carries (`Agent <name> sent a message: `) is removed. Clipped to 700 characters.
- **Output** is the text of the latest own `assistant/message` with non-empty text (tool-call-only messages are ignored). Clipped to 900 characters.
- **Quality** derives from the last `turn/end` reason (`completed`, `error`, `aborted`, `blocked`, `max-tokens`, `interrupted`, `forked`; unknown plugin kinds are shown verbatim), plus closed-turn count, tool calls, and failed tool results (`error` present or `message.isError`). The latest turn error message is clipped to 300 characters and shown in the quality row's tooltip.
- **Checks** tracks verification commands. A `tool/call` becomes a pending check when its tool is a shell (`bash`, `pwsh`, `shell`, `sh`, `zsh`, `fish`, `terminal`) whose `command` argument matches a conservative test/lint/typecheck/build pattern (npm/pnpm/yarn/bun/deno test|check|lint|typecheck|build, vitest/jest/pytest/mocha/rspec/phpunit/ctest/tox/nox/playwright, cargo/go/dotnet/mvn/gradle/swift/zig test|check|build|vet, tsc/eslint/ruff/mypy/pyright/stylelint/flake8/shellcheck/biome, `prettier --check`, `make test|check|lint`, `node --test`, test scripts, `git diff --check`), or when the tool name itself is a test/check/lint/typecheck/verify tool. The matching `tool/result` sets the status to `passed` unless the result has an error flag, `isError`, a nonzero `[exit code: N]` marker, or a timeout/killed/stopped marker. The last 6 checks are kept; commands are clipped to 160 characters. Pending checks stay pending if no result ever arrives.
- **Tools** counts `tool/call` events by name (16 distinct names kept, the rest grouped as `other`), sorted by count.
- The wire view is a stable object keyed by its JSON signature, and `summary: false` keeps the digest out of session-list summaries. It is served by the session-projections service and read on demand by the Client.

## Constraints

- No model request, tool, command, or session event is added.
- The only derived data is the togglable `agentFlowDigest` projection; its state is cached by DeepSeek Harness's projection cache like any other projection, not by a plugin store. The sidebar stores the tab choice per session, as it does for any page tab.
- The tabs belong to one conversation; switching the main conversation shows that conversation's sidebar layout.
- External tasks have no local session, so their rows are not clickable and offer no conversation.

## Verification

- The Host projection is exercised directly in Node with synthetic event logs: inherited-prefix exclusion, user and agent-message input, injected-context skipping, relay-heading stripping, assistant text selection, tool counting and errors, test-command detection and pass/fail status (exit-code markers, error flags, pending checks), turn outcomes, malformed-state recovery, and stable view references.
- A headless React render of the production components with a five-session fixture (nested grandchild, external task, running/completed states, external focus, digest fixtures) checks registration, both tab bodies, tree/level semantics, selection, empty/loading/error states, localized durations, and the digest rows on the main-agent card and local map cards (external tasks show none).
- Headless Chrome checks the checks list (green passed, red failed, grey pending marks) and the heat levels: the fixture's runtime/token combinations map to levels 0–2 with the matching accent-bar and metric colors, the legend renders four swatches, and external or unmeasured cards stay neutral.
- Fullscreen is checked in headless Chrome by rendering the map and overview with `sidebar.fullscreen = true` in a 1100 px frame: the root carries `data-fullscreen`, the frame is capped at 1080 px, the digest switches from flex to a two-column grid (Tools spans the row), type sizes step up, links still start at card bottoms, and the non-fullscreen 340 px layout keeps the compact flex digest and original padding.
- Map connectors, selection, resize reflow, and reduced-motion behavior were checked in headless Chrome against a standalone page carrying the host theme tokens, in light and dark themes. The running-link dash animation and card entrance are CSS only.
- Manifest, locale JSON, JavaScript syntax, and both SVGs are validated.
- The bundle is installed in the `web` profile; the plugin row reports `active` and recomposition reports `applied` with no warnings.
- **Nested delegation, live:** with the profile's **Plugins → Subagent → Limits → Maximum recursion depth** raised from the default `1` to `2`, a root-delegated `dummy-l1` spawned its own child `dummy-l2`, which answered `L2-OK — spawned by dummy-l1`. `list_agents` then reported the nested entry `dummy-l1/dummy-l2`, confirming that the catalog the map walks can contain a second level. Raising the depth changes the profile for every session; the plugin does not change it.
- **Not verified here:** the tabs inside the running application. The standalone render confirms structure and styling with the host tokens, and the nested agent tree was confirmed through the agent list, but the live slot layout, nested connector, and redirect still need a visual pass in the browser.

## Known limitations

- Only agents that are reachable from the loaded catalogs are shown; a session that was never loaded appears after its parent's catalog refresh.
- Task text is the durable creation label (or the title fallback); the plugin does not reconstruct the full prompt.
- The map is a vertical tree, not a free-form graph: it favors narrow sidebars over a canvas that needs horizontal scrolling. Fullscreen widens and enlarges the same tree rather than rearranging it into columns; text measure is bounded by the 1080 px frame, not by a per-paragraph limit.
- Digest text is clipped and summarised: input is the first direct task, output is the last text answer, and verification is represented by the detected check commands' exit status plus outcome and tool usage rather than a semantic quality judgement. A session's model route and per-tool arguments are not included. Check detection is pattern-based: an unusual test runner or wrapped command may not be recognised, and a non-test command that mentions a test tool can be misread as a check.
- The usage heat color is a coarse four-level scale with fixed thresholds; it is meant for scanning relative cost and runtime, not for billing or precise benchmarking. The main-agent card has no runtime measurement, so it reflects tokens alone.
- A second agent level exists only while the profile's Subagent **Maximum recursion depth** is at least 2; the map renders whatever levels the catalogs expose.
