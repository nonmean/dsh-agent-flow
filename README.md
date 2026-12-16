# Agent flow

A DeepSeek Harness bundle with two right-sidebar tabs for one conversation's agents: an **Agent flow** overview and a **detailed flow map**.

## Preview

Rendered from the plugin's components with fixture data (not a live session).

![Flow map with digests, checks, and usage heat colors in the light theme](docs/screenshots/map-light.png)

![Agent flow overview in the light theme](docs/screenshots/overview-light.png)

Dark theme: [flow map](docs/screenshots/map-dark.png) · [overview](docs/screenshots/overview-dark.png)

## Use

Open the overview from any of these places:

- the agent-flow button in the session header utilities (to the right of the conversation title);
- the right sidebar guide, or its **More tools** menu;
- the add control in the right sidebar tab strip, which opens the guide.

The overview lists the main agent above its subagent tree. Each subagent row shows the task it was created for, its agent name, mode, status, active duration, and token usage.

- **Choose an agent row** to redirect the pane to the **flow map**, focused on that agent. The map draws the connected tree on a dotted canvas with larger cards, each showing the full task, status, mode, duration, tokens, and how many subagents it has. Running agents get a glowing accent and moving dashes along their link, and selecting a card outlines it with the accent color; all motion follows the reduced-motion preference.
- The jump control at the end of a row opens that subagent's conversation in a separate right-sidebar pane instead, so the flow stays beside it.
- The overview's map button opens the flow map without choosing an agent.
- In the map, **Open conversation** on a card opens that agent's conversation in a separate pane, and the back control returns to the overview.
- Every map card, including the main-agent card, carries a compact digest beside the full-conversation control: **Input** (the task the agent was given), **Output** (its latest text answer), **Quality** (how its last turn ended, turns, tool calls, and failed tool calls), **Checks** (each detected test, lint, typecheck, or build command with its pass/fail result), and **Tools** (how many times each tool ran). The digest refreshes when an agent stops running.
- When the sidebar is in its fullscreen presentation, the content is centered in a column capped at 1080 px with extra padding, larger type, and a two-column digest (Input beside Output, Quality beside Checks, Tools spanning the row). The roomier layout also engages whenever the pane is at least 820 px wide.
- Card accent bars, icon orbs, and duration/token metrics change color from green to red as runtime or token usage rises. The legend at the top of the map shows the scale. Thresholds are 30 s / 2 min / 10 min for runtime and 5k / 30k / 100k tokens; whichever of the two scales is higher sets the color. Overview rows color their duration/token metrics the same way.

The header of either tab shows how many subagents the flow has and how many are running. The refresh control re-reads every agent's projections and digests.

Design notes, including data sources, navigation, and states, live in [docs/DESIGN.md](docs/DESIGN.md).

## Data and limits

Both tabs read only session data the Host and browser already hold: the parent catalog of direct subagents, their turn timing, their token usage, the live session status table, the session list, and the bundle's own derived `agentFlowDigest` projection. They issue no model request and store no state of their own.

The digest comes from a Host projection that folds each session's own log (input message, text answers, tool calls and results, turn endings). Its text fields are bounded: input to 700 characters and output to 900. A shell command is treated as a check when it runs a recognisable test runner, linter, typechecker, or build (`npm test`, `pnpm lint`, `vitest`, `pytest`, `cargo test`, `tsc`, `eslint`, `make check`, test scripts, …); a check passes unless the result is an error, a nonzero exit code, or a kill/timeout marker. The last 6 checks are kept per agent. External tasks have no digest.

- A subagent's task text is the durable creation label recorded by the delegation tool; when a child was created without one, its session title is shown instead.
- External subagent tasks have no local conversation: their cards are not selectable destinations for a conversation, offer no **Open conversation** control, and stay neutral instead of using the usage color scale.
- Subagents are discovered from the sessions this browser has seen. A child that was never loaded appears after the first refresh of its parent catalog.
- Nested subagents appear only when the profile allows a second delegation level (**Plugins → Subagent → Limits → Maximum recursion depth**, at least `2`). The shipped default of `1` lets the main agent delegate but keeps every subagent a leaf, so the grandchild path needs that setting raised.
- The tabs belong to one conversation. Navigating the main conversation to another session shows that session's own sidebar layout.

## Requirements

DeepSeek Harness 0.3.0-rc.1 (declared in `engines.dsh`). The bundle depends only on the built-in web client (sessions, slots, locale, right sidebar) and the built-in session projection service; the optional open-beside action uses the built-in subagent chat tab when it is present.
