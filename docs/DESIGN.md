# Agent flow — design

This document describes how the `@local/agent-flow` bundle is built: which DeepSeek Harness surfaces it occupies, where its data comes from, how the two tab types relate, and what it deliberately does not do.

## Goal

Show, beside a conversation, which agents produced it: the main agent and the subagents it delegated to, each with the task it was given and enough measurement to tell what is happening now and what it cost.

The feature is a view over existing session data. It adds no model-facing input, no tools, and no stored state.

## Surfaces

| Surface | Kind | Purpose |
| --- | --- | --- |
| `conversation.session.header.utilities` | list entry (id `@local/agent-flow`, order 0) | A 28px round control with the agent-flow glyph that opens the overview tab. |
| `sidebar.right.pane.tab` key `@local/agent-flow` | keyed slot body | The overview tab (`agent-flow`): main-agent card plus a compact subagent tree. |
| `sidebar.right.pane.tab` key `@local/agent-flow-map` | keyed slot body | The detailed flow-map tab (`agent-flow-map`): the connected tree with full task text and per-agent actions. |
| `sidebar.right.pane.tab.title` | not registered | The chip uses the title captured by the tab registry (`Agent flow`, `Flow map`). |
| Right-sidebar guide entry | `guide` on the overview type, order 40 | Discoverability in the guide page and its More menu. |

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

Everything is read from client state the browser already holds; nothing is fetched for the plugin itself and no projection is added.

| Source | Read through | Used for |
| --- | --- | --- |
| Session list | `useSessions(snapshot => snapshot)` | Session rows (`byId`) and held projections (`projectionsBySession`). |
| Live status table | `useSessionStatus(snapshot => snapshot)` | Authoritative `running` per agent; the list row is only a fallback. |
| `subagentCatalog` projection | the parent's `projectionsBySession[parentId].values.subagentCatalog` | Direct children: mode (`continuable` / `one-shot` / `external` / `unknown`), creation label, agent name. |
| `subagentTiming` projection | the child's summary `projectionValues.subagentTiming` | Accumulated turn duration, open-turn bounds, and `lastTurnCompleted`. |
| `tokenUsage` projection | the summary `projectionValues.tokenUsage` | Sum of the four durable provider-usage buckets. |
| Session title | the summary `title` / `displayTitle` | Main-agent card title, and the task fallback for children without a creation label. |

### Building the tree

`buildFlow(snapshot, sessionId, parentOf, statuses)` runs in a `useMemo`:

1. **Root resolution.** Walk `parentOf(id)` (`ctx.sessions.subagentAddress`) and the list row's `parentId` upward until there is no parent, guarding against cycles. The result is the flow the current sidebar belongs to, even when the main conversation is a subagent.
2. **Depth-first traversal** from the root through each held catalog, marking visited ids so a fork or a malformed catalog cannot loop. External children are leaves.
3. **Per-node facts:** live/fallback running state, `completed` from the timing projection, tokens, timing, and `isCurrent` for the session that owns the sidebar.

`useFlowData` also schedules one `ctx.sessions.refreshProjections(id)` per agent per mount, tracked in a `useRef`, so a catalog that was never loaded appears after the first pass. A failed read surfaces as the projection's `error` state and is retried by the user.

### Live updates

Duration text repaints once a second while anything runs (`useNow`); the interval is removed when nothing runs. Running/completed changes come from the status and session-list subscriptions, not from polling.

## Rendering

- **Overview** — a main-agent card (`MAIN AGENT` caption, conversation title, status, tokens) above a `role="tree"` of `treeitem` rows. A row shows the task as its primary line, with the agent name, `Current` marker, mode chip, duration, and tokens beneath it; status sits at the right of the task line.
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

All registrations sit on the plugin's own context: `ctx.effect` owns the locale dictionary, the two tab types, and the type registration; `ctx.slots.inject` owns the two tab bodies and the header control, so they disappear when the sidebar slot declaration collapses. Disabling the bundle removes the header button, the guide entry, and both bodies; an already-open tab shows the sidebar's “nothing can view this” notice. No timers, listeners, or DOM nodes are left behind.

## Constraints

- No model request, tool, command, or session event is added.
- No plugin-owned persistence: the sidebar stores the tab choice per session, as it does for any page tab.
- The tabs belong to one conversation; switching the main conversation shows that conversation's sidebar layout.
- External tasks have no local session, so their rows are not clickable and offer no conversation.

## Verification

- A headless React render of the production components with a five-session fixture (nested grandchild, external task, running/completed states, external focus) checks registration, both tab bodies, tree/level semantics, selection, empty/loading/error states, and localized durations.
- Map connectors, selection, resize reflow, and reduced-motion behavior were checked in headless Chrome against a standalone page carrying the host theme tokens, in light and dark themes. The running-link dash animation and card entrance are CSS only.
- Manifest, locale JSON, JavaScript syntax, and both SVGs are validated.
- The bundle is installed in the `web` profile; the plugin row reports `active` and recomposition reports `applied` with no warnings.
- **Not verified here:** the tabs inside the running application. The standalone render confirms structure and styling with the host tokens; the live slot layout and redirect still need a visual pass.

## Known limitations

- Only agents that are reachable from the loaded catalogs are shown; a session that was never loaded appears after its parent's catalog refresh.
- Task text is the durable creation label (or the title fallback); the plugin does not reconstruct the full prompt.
- The map is a vertical tree, not a free-form graph: it favors narrow sidebars over a canvas that needs horizontal scrolling.
