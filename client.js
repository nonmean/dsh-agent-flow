/**
 * Agent flow: a right-sidebar overview tab plus a detailed flow-map tab.
 *
 * The overview lists the conversation's main agent and its subagent tree.
 * Choosing a subagent redirects the pane to the detailed flow map focused on
 * that agent; the map draws the connected tree with each agent's full task and
 * measurements and can open an agent's conversation beside it.
 *
 * Everything here reads client-side session state that is already loaded
 * (`subagentCatalog`, `subagentTiming`, `tokenUsage`, the live status table,
 * and the session list), so the plugin adds no model request and persists
 * nothing of its own.
 */
window.__ModuleLoader__.load({
  id: '@local/agent-flow',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Client dictionary namespace. */
    const NS = 'agentFlow'
    /** Overview tab implementation identity, also the keyed Slot dispatch key. */
    const TAB_ID = '@local/agent-flow'
    /** Detailed map tab implementation identity. */
    const MAP_ID = '@local/agent-flow-map'
    /** Overview tab kind opened by `openTab`. */
    const KIND = 'agent-flow'
    /** Detailed map tab kind. */
    const MAP_KIND = 'agent-flow-map'
    /** Guide entry identity within the overview tab type. */
    const GUIDE_ID = 'agent-flow'

    const en = {
      'action.open': 'Open agent flow',
      'action.refresh': 'Refresh agent flow',
      'action.retry': 'Retry',
      'action.openAside': 'Open the conversation beside the flow',
      'action.openMap': 'Open the detailed flow map',
      'action.openConversation': 'Open conversation',
      'tab.title': 'Agent flow',
      'map.title': 'Flow map',
      'map.back': 'Agent flow',
      'map.aria': 'Detailed agent flow map',
      'guide.title': 'Agent flow',
      'guide.description': 'Main agent and subagents with their tasks',
      'panel.aria': 'Agent flow',
      'count.subagents': '{count} subagents',
      'count.subagentOne': '{count} subagent',
      'count.running': '{count} running',
      'count.none': 'No subagents',
      'root.label': 'Main agent',
      'root.untitled': 'Untitled conversation',
      'status.running': 'Running',
      'status.completed': 'Completed',
      'status.inactive': 'Not running',
      'status.external': 'External task',
      'status.current': 'Current',
      'mode.continuable': 'continuable',
      'mode.oneShot': 'one-shot',
      'mode.external': 'External task',
      'mode.unknown': 'unknown mode',
      'empty.title': 'No subagents yet',
      'empty.body': 'When the main agent delegates work, its subagents and their tasks appear here.',
      'state.error': 'Could not read the agent flow.',
      'state.unavailable': 'The agent flow is unavailable for this conversation.',
      'loading': 'Loading agents…',
      'metrics.tokens': '{value} tokens',
      'duration.hours': '{hours}h {minutes}m',
      'duration.minutes': '{minutes}m {seconds}s',
      'duration.seconds': '{seconds}s',
    }

    const zh = {
      'action.open': '打开智能体流程',
      'action.refresh': '刷新智能体流程',
      'action.retry': '重试',
      'action.openAside': '在流程旁打开该对话',
      'action.openMap': '打开详细流程地图',
      'action.openConversation': '打开对话',
      'tab.title': '智能体流程',
      'map.title': '流程地图',
      'map.back': '智能体流程',
      'map.aria': '智能体详细流程地图',
      'guide.title': '智能体流程',
      'guide.description': '主智能体与子智能体及其任务',
      'panel.aria': '智能体流程',
      'count.subagents': '{count} 个子智能体',
      'count.subagentOne': '{count} 个子智能体',
      'count.running': '{count} 个运行中',
      'count.none': '暂无子智能体',
      'root.label': '主智能体',
      'root.untitled': '未命名对话',
      'status.running': '运行中',
      'status.completed': '已完成',
      'status.inactive': '未运行',
      'status.external': '外部任务',
      'status.current': '当前',
      'mode.continuable': '可继续',
      'mode.oneShot': '一次性',
      'mode.external': '外部任务',
      'mode.unknown': '未知模式',
      'empty.title': '还没有子智能体',
      'empty.body': '当主智能体分派任务时，子智能体及其任务会显示在这里。',
      'state.error': '无法读取智能体流程。',
      'state.unavailable': '此对话的智能体流程暂不可用。',
      'loading': '正在加载智能体…',
      'metrics.tokens': '{value} 个 token',
      'duration.hours': '{hours} 小时 {minutes} 分',
      'duration.minutes': '{minutes} 分 {seconds} 秒',
      'duration.seconds': '{seconds} 秒',
    }

    const panelStyles = `
.dsh-af-root { box-sizing: border-box; height: 100%; overflow: auto; padding: 14px 14px 28px; font: inherit; color: var(--dsw-alias-label-primary); }
.dsh-af-head { display: flex; align-items: center; gap: 6px; padding: 0 2px 10px; }
.dsh-af-count { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; font-variant-numeric: tabular-nums; }
.dsh-af-icon-button { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 28px; background: transparent; color: var(--dsw-alias-label-tertiary); cursor: pointer; }
@media (hover: hover) { .dsh-af-icon-button:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-secondary); } }
.dsh-af-icon-button:focus-visible, .dsh-af-row:focus-visible, .dsh-af-retry:focus-visible, .dsh-af-back:focus-visible, .dsh-af-map-select:focus-visible, .dsh-af-map-action:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.dsh-af-rootcard { box-sizing: border-box; padding: 10px 12px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); }
.dsh-af-cap { color: var(--dsw-alias-label-tertiary); font-size: 10px; line-height: 16px; letter-spacing: 0.04em; text-transform: uppercase; }
.dsh-af-roottask { margin-top: 2px; font-size: 14px; font-weight: 600; line-height: 20px; overflow-wrap: anywhere; }
.dsh-af-children { display: flex; flex-direction: column; gap: 2px; margin-left: 9px; padding-left: 10px; border-left: 1px solid var(--dsw-alias-border-l1); }
.dsh-af-top { position: relative; margin-top: 10px; }
.dsh-af-top::before { content: ''; position: absolute; left: 0; top: -10px; width: 1px; height: 10px; background: var(--dsw-alias-border-l1); }
.dsh-af-node { position: relative; }
.dsh-af-row { box-sizing: border-box; display: flex; flex-direction: column; gap: 3px; padding: 7px 9px; border-radius: 8px; cursor: pointer; }
@media (hover: hover) { .dsh-af-row:hover { background: var(--dsw-alias-interactive-bg-hover); } }
.dsh-af-row-static { cursor: default; }
.dsh-af-row-current { background: var(--dsw-alias-bg-layer-1); }
.dsh-af-rowhead { display: flex; align-items: flex-start; gap: 7px; min-width: 0; }
.dsh-af-dot { flex: none; width: 7px; height: 7px; margin-top: 5px; border-radius: 50%; }
.dsh-af-dot-running { background: var(--dsw-alias-brand-primary); animation: dsh-af-pulse 1.6s ease-in-out infinite; }
@keyframes dsh-af-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
@media (prefers-reduced-motion: reduce) { .dsh-af-dot-running { animation: none; } }
.dsh-af-dot-done { background: var(--dsw-alias-state-success-primary); }
.dsh-af-dot-idle { background: var(--dsw-alias-state-idle-primary); }
.dsh-af-task { flex: 1 1 auto; min-width: 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; font-size: 13px; font-weight: 500; line-height: 18px; }
.dsh-af-status { flex: none; margin-top: 1px; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; }
.dsh-af-meta { display: flex; align-items: center; gap: 6px; min-width: 0; padding-left: 14px; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; }
.dsh-af-name { flex: 0 1 auto; min-width: 0; max-width: 55%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 500; line-height: 16px; }
.dsh-af-mode { flex: none; padding: 0 5px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 999px; font-size: 10px; line-height: 15px; }
.dsh-af-current { flex: none; color: var(--dsw-alias-brand-primary); font-size: 10px; line-height: 15px; }
.dsh-af-metrics { flex: none; font-variant-numeric: tabular-nums; }
.dsh-af-rootcard .dsh-af-metrics { margin-top: 3px; }
.dsh-af-aside { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; margin: -2px -4px -2px 0; padding: 0; border: 0; border-radius: 6px; background: transparent; color: var(--dsw-alias-label-tertiary); cursor: pointer; }
@media (hover: hover) { .dsh-af-aside:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); } }
.dsh-af-aside:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }
.dsh-af-empty { padding: 18px 6px; font-size: 13px; line-height: 20px; }
.dsh-af-empty-title { color: var(--dsw-alias-label-primary); font-weight: 600; }
.dsh-af-empty-body { margin-top: 4px; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.dsh-af-retry { margin-top: 8px; display: inline-flex; align-items: center; height: 28px; padding: 0 10px; border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 8px; background: var(--dsw-alias-button-floating-fill); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; cursor: pointer; }
.dsh-af-map-head { display: flex; align-items: center; gap: 8px; padding: 0 2px 12px; }
.dsh-af-back { flex: none; display: inline-flex; align-items: center; gap: 4px; height: 28px; padding: 0 8px 0 6px; border: 0; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; cursor: pointer; }
@media (hover: hover) { .dsh-af-back:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); } }
.dsh-af-map-title { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; font-weight: 600; line-height: 20px; }
.dsh-af-map-children { display: flex; flex-direction: column; gap: 8px; margin-left: 16px; padding-left: 16px; border-left: 1px solid var(--dsw-alias-border-l1); }
.dsh-af-map-top { position: relative; margin-top: 14px; }
.dsh-af-map-top::before { content: ''; position: absolute; left: 0; top: -14px; width: 1px; height: 14px; background: var(--dsw-alias-border-l1); }
.dsh-af-map-node { position: relative; }
.dsh-af-map-children > .dsh-af-map-node::before { content: ''; position: absolute; left: -17px; top: 20px; width: 16px; height: 1px; background: var(--dsw-alias-border-l1); }
.dsh-af-map-card { box-sizing: border-box; display: flex; flex-direction: column; gap: 3px; padding: 10px 12px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); }
.dsh-af-map-card[data-selected='true'], .dsh-af-rootcard[data-selected='true'] { border-color: var(--dsw-alias-border-selected); box-shadow: 0 0 0 1px var(--dsw-alias-border-selected); }
.dsh-af-map-select { display: flex; flex-direction: column; gap: 3px; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; border-radius: 6px; }
.dsh-af-map-task { overflow-wrap: anywhere; font-size: 13px; font-weight: 500; line-height: 19px; }
.dsh-af-map-root .dsh-af-roottask { font-size: 15px; line-height: 22px; }
.dsh-af-map-actions { display: flex; gap: 6px; margin-top: 5px; }
.dsh-af-map-action { display: inline-flex; align-items: center; height: 24px; padding: 0 8px; border: 0.5px solid var(--dsw-alias-border-l3); border-radius: 6px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11px; cursor: pointer; }
@media (hover: hover) { .dsh-af-map-action:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); } }
`

    const buttonStyles = `
.dsh-af-open { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 28px; background: transparent; color: var(--dsw-alias-label-tertiary); cursor: pointer; }
@media (hover: hover) { .dsh-af-open:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-secondary); } }
.dsh-af-open:focus-visible { color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-interactive-bg-hover); outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
`

    const MODE_KEY = { 'one-shot': 'oneShot', continuable: 'continuable', external: 'external', unknown: 'unknown' }

    /** The agent glyph: one parent node above two children. */
    function AgentFlowIcon(props) {
      const size = props !== null && props !== undefined && props.size !== undefined ? props.size : 16
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, style: { display: 'block' },
      },
      h('circle', { cx: 8, cy: 3.2, r: 1.6 }),
      h('circle', { cx: 3.4, cy: 12.4, r: 1.5 }),
      h('circle', { cx: 12.6, cy: 12.4, r: 1.5 }),
      h('path', { d: 'M8 4.8v2.6M8 7.4H3.4v3.5M8 7.4h4.6v3.5' }),
      )
    }

    /** A circular refresh arrow. */
    function RefreshIcon(props) {
      const size = props !== null && props !== undefined && props.size !== undefined ? props.size : 14
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, style: { display: 'block' },
      },
      h('path', { d: 'M13.2 8a5.2 5.2 0 1 1-1.7-3.9' }),
      h('path', { d: 'M13.2 3.1v2.9h-2.9' }),
      )
    }

    /** A left chevron for the map's back control. */
    function ChevronLeftIcon(props) {
      const size = props !== null && props !== undefined && props.size !== undefined ? props.size : 14
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, style: { display: 'block' },
      }, h('path', { d: 'M10 3.5 5.5 8 10 12.5' }))
    }

    /** A right chevron for the overview's open-beside control. */
    function ChevronRightIcon(props) {
      const size = props !== null && props !== undefined && props.size !== undefined ? props.size : 13
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, style: { display: 'block' },
      }, h('path', { d: 'M6 3.5 10.5 8 6 12.5' }))
    }

    /** A small map glyph: one box branching into two. */
    function MapIcon(props) {
      const size = props !== null && props !== undefined && props.size !== undefined ? props.size : 15
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, style: { display: 'block' },
      },
      h('rect', { x: 2.2, y: 1.8, width: 5.4, height: 4.2, rx: 1.2 }),
      h('rect', { x: 8.4, y: 10, width: 5.4, height: 4.2, rx: 1.2 }),
      h('rect', { x: 2.2, y: 10, width: 5.4, height: 4.2, rx: 1.2 }),
      h('path', { d: 'M4.9 6v4M4.9 8.4h6.2V10' }),
      )
    }

    /** Sum the four disjoint durable provider-usage buckets. */
    function tokenTotal(usage) {
      if (usage === undefined || usage === null) return undefined
      return usage.uncachedInputTokens + usage.outputTokens + usage.cacheReadTokens + usage.cacheWriteTokens
    }

    /** Compact token count for the metric line. */
    function formatTokens(value) {
      if (value < 1000) return String(value)
      if (value < 1000000) return String(Math.round(value / 100) / 10) + 'k'
      return String(Math.round(value / 100000) / 10) + 'M'
    }

    /** Localized whole-second duration that loses precision only as it grows. */
    function formatDuration(ms, t) {
      const totalSeconds = Math.floor(Math.max(0, ms) / 1000)
      const seconds = totalSeconds % 60
      const minutes = Math.floor(totalSeconds / 60) % 60
      const hours = Math.floor(totalSeconds / 3600)
      if (hours > 0) return t('duration.hours', { hours, minutes })
      if (minutes > 0) return t('duration.minutes', { minutes, seconds })
      return t('duration.seconds', { seconds })
    }

    /** Stable row label: the agent name, falling back to the session id. */
    function entryName(entry) {
      return entry.mode === 'continuable' || entry.mode === 'external' ? (entry.name || entry.id) : entry.id
    }

    /** Active-turn duration of one descriptor-backed child, measured or settled. */
    function durationOf(timing, running, now) {
      if (timing === undefined || timing === null) return undefined
      if (timing.active === undefined) return timing.settledMs
      const end = running ? now : timing.active.through
      return timing.settledMs + Math.max(0, end - timing.active.since)
    }

    /**
     * The root of the flow the given Session belongs to.
     * @param state - Session list snapshot.
     * @param sessionId - Session whose sidebar is open.
     * @param parentOf - resolved durable direct-parent address lookup.
     * @returns the top-most ancestor id, or the Session itself.
     */
    function rootOf(state, sessionId, parentOf) {
      let current = sessionId
      const seen = new Set()
      for (let guard = 0; guard < 64; guard += 1) {
        if (seen.has(current)) break
        seen.add(current)
        let address
        try { address = parentOf(current) } catch (error) { address = undefined }
        const row = state.byId[current]
        const parent = address !== undefined && address !== null && address.parentSessionId !== undefined
          ? address.parentSessionId
          : (row !== undefined ? row.parentId : undefined)
        if (parent === undefined || parent === null || parent === '' || parent === current) break
        current = parent
      }
      return current
    }

    /** Whether one Session runs, by its live status or, without one, its list row. */
    function isRunning(statuses, summary, id) {
      const live = statuses !== undefined && statuses !== null ? statuses.get(id) : undefined
      if (live !== undefined && live !== null && live.running !== undefined) return live.running === true
      return summary !== undefined && summary.running === true
    }

    /**
     * Fold the loaded session state into one agent tree.
     * @param state - Session list snapshot, including held projections.
     * @param currentSessionId - Session whose sidebar is open.
     * @param parentOf - resolved durable direct-parent address lookup.
     * @param statuses - live Session status table.
     * @returns the root row, its subagent descendants, and running totals.
     */
    function buildFlow(state, currentSessionId, parentOf, statuses) {
      const rootId = rootOf(state, currentSessionId, parentOf)
      const seen = new Set([rootId])
      let count = 0
      let runningCount = 0
      const visit = (parentId, depth) => {
        const snapshot = state.projectionsBySession[parentId]
        const entries = snapshot !== undefined && snapshot.values !== undefined && snapshot.values.subagentCatalog !== undefined
          ? snapshot.values.subagentCatalog
          : []
        const children = []
        for (const entry of entries) {
          if (seen.has(entry.id)) continue
          seen.add(entry.id)
          const external = entry.mode === 'external'
          const summary = state.byId[entry.id]
          const running = !external && isRunning(statuses, summary, entry.id)
          const timing = summary !== undefined && summary.projectionValues !== undefined ? summary.projectionValues.subagentTiming : undefined
          const completed = !external && !running && timing !== undefined && timing.lastTurnCompleted === true
          const tokens = summary !== undefined && summary.projectionValues !== undefined
            ? tokenTotal(summary.projectionValues.tokenUsage)
            : undefined
          count += 1
          if (running) runningCount += 1
          children.push({
            id: entry.id,
            parentId,
            depth,
            mode: entry.mode,
            external,
            running,
            completed,
            name: entryName(entry),
            task: entry.label || (summary !== undefined ? summary.title : undefined) || entryName(entry),
            tokens,
            timing,
            isCurrent: entry.id === currentSessionId,
            children: external ? [] : visit(entry.id, depth + 1),
          })
        }
        return children
      }
      const children = visit(rootId, 0)
      const rootRow = state.byId[rootId]
      return {
        rootId,
        rootRow,
        rootRunning: isRunning(statuses, rootRow, rootId),
        rootTokens: rootRow !== undefined && rootRow.projectionValues !== undefined
          ? tokenTotal(rootRow.projectionValues.tokenUsage)
          : undefined,
        children,
        count,
        runningCount,
        currentSessionId,
      }
    }

    /** Every descendant id in the tree, in traversal order. */
    function collectIds(nodes) {
      const ids = []
      const walk = (list) => {
        for (const node of list) {
          ids.push(node.id)
          walk(node.children)
        }
      }
      walk(nodes)
      return ids
    }

    /** The one-shot focus the map tab was opened with, when it is a Session id. */
    function readFocus(params) {
      if (params === undefined || params === null || typeof params !== 'object') return undefined
      return typeof params.focus === 'string' && params.focus !== '' ? params.focus : undefined
    }

    /** Repaint durations once a second while anything runs. */
    function useNow(active) {
      const [now, setNow] = React.useState(() => Date.now())
      React.useEffect(() => {
        if (!active) return undefined
        const timer = setInterval(() => { setNow(Date.now()) }, 1000)
        return () => { clearInterval(timer) }
      }, [active])
      return now
    }

    /** Load the flow both tab bodies render, refreshing each agent's projections once per mount. */
    function useFlowData(props) {
      const state = props.useSessions(value => value)
      const statuses = props.useSessionStatus(value => value)
      const actions = props.actions
      const flow = React.useMemo(() => buildFlow(state, props.sessionId, actions.parentOf, statuses), [state, statuses, props.sessionId, actions])
      const prepared = React.useRef(null)
      if (prepared.current === null) prepared.current = new Set()
      React.useEffect(() => {
        const fresh = [flow.rootId].concat(collectIds(flow.children)).filter(id => !prepared.current.has(id))
        for (const id of fresh) prepared.current.add(id)
        if (fresh.length > 0) actions.refresh(fresh)
      }, [flow, actions])
      return { state, flow }
    }

    /** One row's status word. */
    function statusTextOf(node, t) {
      if (node.external) return t('status.external')
      if (node.running) return t('status.running')
      if (node.completed) return t('status.completed')
      return t('status.inactive')
    }

    /** The dot class for one row's state. */
    function dotClassOf(node) {
      return node.running ? 'dsh-af-dot-running' : node.completed ? 'dsh-af-dot-done' : 'dsh-af-dot-idle'
    }

    /** The metric list for one row: duration then tokens. */
    function metricsOf(node, t, now) {
      const durationMs = node.external ? undefined : durationOf(node.timing, node.running, now)
      const metrics = []
      if (durationMs !== undefined) metrics.push(formatDuration(durationMs, t))
      if (node.tokens !== undefined) metrics.push(t('metrics.tokens', { value: formatTokens(node.tokens) }))
      return metrics
    }

    /** The empty, loading, error, or unavailable state under the main-agent card. */
    function renderEmpty(t, state, rootId, retry) {
      const snapshot = state.projectionsBySession[rootId]
      const phase = snapshot !== undefined ? snapshot.state : 'idle'
      if (phase === 'error') {
        return h('div', { className: 'dsh-af-empty' },
          h('div', { className: 'dsh-af-empty-title' }, t('state.error')),
          h('button', { type: 'button', className: 'dsh-af-retry', onClick: retry }, t('action.retry')),
        )
      }
      if (phase === 'migration-required') {
        return h('div', { className: 'dsh-af-empty' }, h('div', { className: 'dsh-af-empty-title' }, t('state.unavailable')))
      }
      if (phase !== 'ready') {
        return h('div', { className: 'dsh-af-empty', role: 'status' }, h('div', { className: 'dsh-af-empty-title' }, t('loading')))
      }
      return h('div', { className: 'dsh-af-empty' },
        h('div', { className: 'dsh-af-empty-title' }, t('empty.title')),
        h('div', { className: 'dsh-af-empty-body' }, t('empty.body')),
      )
    }

    /** The main-agent card shared by both tabs. */
    function rootCard(flow, t, className, selected) {
      const rootTask = (flow.rootRow !== undefined && (flow.rootRow.title || flow.rootRow.displayTitle)) || t('root.untitled')
      const rootMetrics = [
        flow.rootRunning ? t('status.running') : t('status.inactive'),
        flow.rootTokens === undefined ? undefined : t('metrics.tokens', { value: formatTokens(flow.rootTokens) }),
      ].filter(value => value !== undefined).join(' · ')
      return h('div', { className: 'dsh-af-rootcard' + (className === undefined ? '' : ' ' + className), 'data-selected': selected ? 'true' : undefined },
        h('div', { className: 'dsh-af-cap' }, t('root.label')),
        h('div', { className: 'dsh-af-roottask', title: rootTask }, rootTask),
        h('div', { className: 'dsh-af-metrics' }, rootMetrics),
      )
    }

    /** One overview tree row and its nested descendants. */
    function renderCompactNode(node, t, now, actions, openMap, level) {
      const metrics = metricsOf(node, t, now)
      const statusText = statusTextOf(node, t)
      const modeText = t('mode.' + (MODE_KEY[node.mode] || 'unknown'))
      const clickable = !node.external
      const spoken = [node.task, node.name, modeText, statusText].concat(metrics).join(' · ')
      const rowProps = {
        role: 'treeitem',
        'aria-level': level,
        'aria-current': node.isCurrent ? 'true' : undefined,
        'aria-disabled': node.external ? 'true' : undefined,
        tabIndex: clickable ? 0 : -1,
        className: 'dsh-af-row' + (clickable ? '' : ' dsh-af-row-static') + (node.isCurrent ? ' dsh-af-row-current' : ''),
        title: node.task,
        'aria-label': clickable ? spoken + ' — ' + t('action.openMap') : spoken,
      }
      if (clickable) {
        rowProps.onClick = () => { openMap(node.id) }
        rowProps.onKeyDown = (event) => {
          if (event.key !== 'Enter' && event.key !== ' ') return
          event.preventDefault()
          openMap(node.id)
        }
      }
      const meta = [h('span', { key: 'name', className: 'dsh-af-name' }, node.name)]
      if (node.isCurrent) meta.push(h('span', { key: 'current', className: 'dsh-af-current' }, t('status.current')))
      if (!node.external) meta.push(h('span', { key: 'mode', className: 'dsh-af-mode' }, modeText))
      if (metrics.length > 0) meta.push(h('span', { key: 'metrics', className: 'dsh-af-metrics' }, metrics.join(' · ')))
      if (clickable) {
        meta.push(h('button', {
          key: 'aside',
          type: 'button',
          className: 'dsh-af-aside',
          title: t('action.openAside'),
          'aria-label': t('action.openAside') + ' — ' + node.task,
          onClick: (event) => { event.stopPropagation(); actions.openNode(node) },
          onKeyDown: (event) => { event.stopPropagation() },
        }, h(ChevronRightIcon, { size: 13 })))
      }
      const childrenBlock = node.children.length > 0
        ? h('div', { className: 'dsh-af-children', role: 'group' }, node.children.map(child => renderCompactNode(child, t, now, actions, openMap, level + 1)))
        : null
      return h('div', { key: node.id, className: 'dsh-af-node' },
        h('div', rowProps,
          h('div', { className: 'dsh-af-rowhead' },
            h('span', { className: 'dsh-af-dot ' + dotClassOf(node), 'aria-hidden': true }),
            h('div', { className: 'dsh-af-task' }, node.task),
            h('span', { className: 'dsh-af-status' }, statusText),
          ),
          h('div', { className: 'dsh-af-meta' }, meta),
        ),
        childrenBlock,
      )
    }

    /** The overview tab body. */
    function AgentFlowPanel(props) {
      const t = props.t
      const actions = props.actions
      const { state, flow } = useFlowData(props)
      const tabInfo = props.useTabInfo()
      const now = useNow(flow.rootRunning || flow.runningCount > 0)
      const openMap = (focusId) => {
        tabInfo.tab.actions.openTab(MAP_KIND, focusId === undefined
          ? { replaceTab: true }
          : { params: { focus: focusId }, replaceTab: true })
      }
      const rootPhase = state.projectionsBySession[flow.rootId] !== undefined ? state.projectionsBySession[flow.rootId].state : 'idle'
      const countText = flow.count > 0
        ? [
          flow.count === 1 ? t('count.subagentOne', { count: flow.count }) : t('count.subagents', { count: flow.count }),
          flow.runningCount > 0 ? t('count.running', { count: flow.runningCount }) : undefined,
        ].filter(value => value !== undefined).join(' · ')
        : rootPhase === 'ready' ? t('count.none') : ''
      return h(React.Fragment, null,
        h('style', { key: 'agent-flow-styles' }, panelStyles),
        h('section', { className: 'dsh-af-root', 'aria-label': t('panel.aria') },
          h('div', { className: 'dsh-af-head' },
            h('span', { className: 'dsh-af-count' }, countText),
            h('button', {
              type: 'button',
              className: 'dsh-af-icon-button',
              title: t('action.openMap'),
              'aria-label': t('action.openMap'),
              onClick: () => { openMap(undefined) },
            }, h(MapIcon, { size: 15 })),
            h('button', {
              type: 'button',
              className: 'dsh-af-icon-button',
              title: t('action.refresh'),
              'aria-label': t('action.refresh'),
              onClick: () => { actions.refresh([flow.rootId].concat(collectIds(flow.children))) },
            }, h(RefreshIcon, { size: 14 })),
          ),
          rootCard(flow, t),
          flow.children.length > 0
            ? h('div', { className: 'dsh-af-children dsh-af-top', role: 'tree', 'aria-label': t('panel.aria') },
              flow.children.map(node => renderCompactNode(node, t, now, actions, openMap, 1)))
            : renderEmpty(t, state, flow.rootId, () => { actions.refresh([flow.rootId]) }),
        ),
      )
    }

    /** One map card and its nested descendants. */
    function renderMapNode(node, t, now, actions, selectedId, onSelect, selectedRef) {
      const metrics = metricsOf(node, t, now)
      const statusText = statusTextOf(node, t)
      const modeText = t('mode.' + (MODE_KEY[node.mode] || 'unknown'))
      const meta = [h('span', { key: 'name', className: 'dsh-af-name' }, node.name)]
      if (node.isCurrent) meta.push(h('span', { key: 'current', className: 'dsh-af-current' }, t('status.current')))
      if (!node.external) meta.push(h('span', { key: 'mode', className: 'dsh-af-mode' }, modeText))
      if (metrics.length > 0) meta.push(h('span', { key: 'metrics', className: 'dsh-af-metrics' }, metrics.join(' · ')))
      if (node.children.length > 0) {
        meta.push(h('span', { key: 'children', className: 'dsh-af-metrics' }, node.children.length === 1
          ? t('count.subagentOne', { count: node.children.length })
          : t('count.subagents', { count: node.children.length })))
      }
      const isSelected = node.id === selectedId
      const select = () => { onSelect(node.id) }
      const childrenBlock = node.children.length > 0
        ? h('div', { className: 'dsh-af-map-children' },
          node.children.map(child => renderMapNode(child, t, now, actions, selectedId, onSelect, selectedRef)))
        : null
      return h('div', { key: node.id, className: 'dsh-af-map-node', ref: isSelected ? selectedRef : undefined },
        h('div', { className: 'dsh-af-map-card', 'data-selected': isSelected ? 'true' : 'false' },
          h('div', {
            className: 'dsh-af-map-select',
            role: 'button',
            tabIndex: 0,
            'aria-pressed': isSelected ? 'true' : 'false',
            'aria-label': [node.task, node.name, modeText, statusText].concat(metrics).join(' · '),
            onClick: select,
            onKeyDown: (event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return
              event.preventDefault()
              select()
            },
          },
          h('div', { className: 'dsh-af-rowhead' },
            h('span', { className: 'dsh-af-dot ' + dotClassOf(node), 'aria-hidden': true }),
            h('div', { className: 'dsh-af-map-task' }, node.task),
            h('span', { className: 'dsh-af-status' }, statusText),
          ),
          h('div', { className: 'dsh-af-meta' }, meta),
          ),
          node.external ? null : h('div', { className: 'dsh-af-map-actions' },
            h('button', {
              type: 'button',
              className: 'dsh-af-map-action',
              onClick: () => { actions.openNode(node) },
            }, t('action.openConversation')),
          ),
        ),
        childrenBlock,
      )
    }

    /** The detailed flow-map tab body. */
    function AgentFlowMapPanel(props) {
      const t = props.t
      const actions = props.actions
      const { state, flow } = useFlowData(props)
      const tabInfo = props.useTabInfo()
      const navigation = tabInfo.tab.navigation
      const focus = readFocus(navigation.params)
      const [selectedId, setSelectedId] = React.useState(focus)
      React.useEffect(() => {
        if (focus !== undefined) setSelectedId(focus)
      }, [focus, navigation.revision])
      const selectedRef = React.useRef(null)
      const scrolledFor = React.useRef(undefined)
      React.useEffect(() => {
        if (scrolledFor.current === selectedId) return
        const element = selectedRef.current
        if (element === null) return
        scrolledFor.current = selectedId
        if (typeof element.scrollIntoView === 'function') element.scrollIntoView({ block: 'nearest' })
      }, [selectedId, flow])
      const now = useNow(flow.rootRunning || flow.runningCount > 0)
      const rootPhase = state.projectionsBySession[flow.rootId] !== undefined ? state.projectionsBySession[flow.rootId].state : 'idle'
      const countText = flow.count > 0
        ? [
          flow.count === 1 ? t('count.subagentOne', { count: flow.count }) : t('count.subagents', { count: flow.count }),
          flow.runningCount > 0 ? t('count.running', { count: flow.runningCount }) : undefined,
        ].filter(value => value !== undefined).join(' · ')
        : rootPhase === 'ready' ? t('count.none') : ''
      return h(React.Fragment, null,
        h('style', { key: 'agent-flow-styles' }, panelStyles),
        h('section', { className: 'dsh-af-root', 'aria-label': t('map.aria') },
          h('div', { className: 'dsh-af-map-head' },
            h('button', {
              type: 'button',
              className: 'dsh-af-back',
              onClick: () => { tabInfo.tab.actions.openTab(KIND, { replaceTab: true }) },
            }, h(ChevronLeftIcon, { size: 14 }), t('map.back')),
            h('span', { className: 'dsh-af-map-title' }, t('map.title')),
            h('button', {
              type: 'button',
              className: 'dsh-af-icon-button',
              title: t('action.refresh'),
              'aria-label': t('action.refresh'),
              onClick: () => { actions.refresh([flow.rootId].concat(collectIds(flow.children))) },
            }, h(RefreshIcon, { size: 14 })),
          ),
          h('div', { className: 'dsh-af-count', style: { padding: '0 2px 10px' } }, countText),
          rootCard(flow, t, 'dsh-af-map-root', selectedId === flow.rootId),
          flow.children.length > 0
            ? h('div', { className: 'dsh-af-map-children dsh-af-map-top' },
              flow.children.map(node => renderMapNode(node, t, now, actions, selectedId, setSelectedId, selectedRef)))
            : renderEmpty(t, state, flow.rootId, () => { actions.refresh([flow.rootId]) }),
        ),
      )
    }

    /** The session-header control that opens the overview tab. */
    function AgentFlowButton(props) {
      const t = props.t
      return h(React.Fragment, null,
        h('style', { key: 'agent-flow-button-styles' }, buttonStyles),
        h('button', {
          type: 'button',
          className: 'dsh-af-open',
          title: t('action.open'),
          'aria-label': t('action.open'),
          onClick: () => { props.actions.open() },
        }, h(AgentFlowIcon, { size: 16 })),
      )
    }

    /** Canonical right-Sidebar chat address for one durable child address. */
    function subagentChatAddress(address) {
      const query = new URLSearchParams({ parent: address.parentSessionId, mode: address.mode })
      return 'dsh-resource://subagentchat/session/' + encodeURIComponent(address.childSessionId) + '?' + query.toString()
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'sidebarRight', 'sidebarRightTabs', 'uiSession', 'uiSession.sessionStatus', 'uiWorkspace'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'agent-flow: dictionaries')
        const t = ctx.locale.bind(NS)
        const readProjections = (ids) => {
          for (const id of ids) {
            void ctx.sessions.refreshProjections(id).catch(() => {})
          }
        }
        const actions = {
          parentOf: id => ctx.sessions.subagentAddress(id),
          refresh: (ids) => { readProjections(ids) },
          openNode: (node) => {
            if (node.external) return
            const address = { parentSessionId: node.parentId, childSessionId: node.id, mode: node.mode }
            if (node.mode !== 'unknown') {
              try {
                ctx.sidebarRight.openResource(subagentChatAddress(address), { kind: 'subagentchat', preferNewPane: true })
                return
              } catch (error) {
                // The subagent chat type is absent in this profile: fall back to the main conversation.
              }
            }
            ctx.uiWorkspace.openSession(address)
          },
        }
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: TAB_ID,
          kind: KIND,
          title: () => t('tab.title'),
          guide: [{
            id: GUIDE_ID,
            order: 40,
            title: () => t('guide.title'),
            description: () => t('guide.description'),
            icon: AgentFlowIcon,
          }],
        }), 'agent-flow: overview tab type')
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: MAP_ID,
          kind: MAP_KIND,
          title: () => t('map.title'),
        }), 'agent-flow: map tab type')
        ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab',
          key: TAB_ID,
          locale: NS,
          inject: () => ({ actions }),
        }, AgentFlowPanel))
        ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab',
          key: MAP_ID,
          locale: NS,
          inject: () => ({ actions }),
        }, AgentFlowMapPanel))
        ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
          name: 'conversation.session.header.utilities',
          id: TAB_ID,
          order: 0,
          locale: NS,
          inject: () => ({ actions: { open: () => { ctx.sidebarRight.openTab(KIND) } } }),
        }, AgentFlowButton))
      },
    }
  },
})