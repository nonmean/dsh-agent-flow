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
      'digest.input': 'Input',
      'digest.output': 'Output',
      'digest.quality': 'Quality',
      'digest.tools': 'Tools',
      'digest.checks': 'Checks',
      'digest.noChecks': 'No checks recorded',
      'digest.passed': 'passed',
      'digest.failed': 'failed',
      'digest.pending': 'pending',
      'legend.usage': 'Color = runtime & tokens',
      'legend.usageTitle': 'Color rises with runtime (30s, 2m, 10m) or token usage (5k, 30k, 100k) — low to high.',
      'digest.noInput': 'No input recorded',
      'digest.noOutput': 'No output yet',
      'digest.noTools': 'No tool calls',
      'digest.turns': '{count} turns',
      'digest.turnOne': '{count} turn',
      'digest.toolCalls': '{count} tool calls',
      'digest.toolCallOne': '{count} tool call',
      'digest.toolErrors': '{count} failed',
      'outcome.completed': 'Completed',
      'outcome.error': 'Failed',
      'outcome.aborted': 'Stopped',
      'outcome.blocked': 'Blocked',
      'outcome.maxTokens': 'Token limit reached',
      'outcome.interrupted': 'Interrupted',
      'outcome.forked': 'Forked',
      'outcome.running': 'Running',
      'outcome.unknown': 'Unknown state',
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
      'digest.input': '输入',
      'digest.output': '输出',
      'digest.quality': '质量',
      'digest.tools': '工具',
      'digest.checks': '检查项',
      'digest.noChecks': '未记录检查项',
      'digest.passed': '通过',
      'digest.failed': '失败',
      'digest.pending': '待完成',
      'legend.usage': '颜色 = 耗时与 token 用量',
      'legend.usageTitle': '颜色随耗时（30 秒、2 分钟、10 分钟）或 token 用量（5k、30k、100k）由低到高变化。',
      'digest.noInput': '未记录输入',
      'digest.noOutput': '暂无输出',
      'digest.noTools': '无工具调用',
      'digest.turns': '{count} 轮',
      'digest.turnOne': '{count} 轮',
      'digest.toolCalls': '{count} 次工具调用',
      'digest.toolCallOne': '{count} 次工具调用',
      'digest.toolErrors': '{count} 次失败',
      'outcome.completed': '正常完成',
      'outcome.error': '失败',
      'outcome.aborted': '已停止',
      'outcome.blocked': '被阻塞',
      'outcome.maxTokens': '达到 token 上限',
      'outcome.interrupted': '被中断',
      'outcome.forked': '已分叉',
      'outcome.running': '运行中',
      'outcome.unknown': '未知状态',
      'metrics.tokens': '{value} 个 token',
      'duration.hours': '{hours} 小时 {minutes} 分',
      'duration.minutes': '{minutes} 分 {seconds} 秒',
      'duration.seconds': '{seconds} 秒',
    }

    const panelStyles = `
.dsh-af-root { box-sizing: border-box; height: 100%; overflow: auto; padding: 14px 14px 28px; font: inherit; color: var(--dsw-alias-label-primary); container-type: inline-size; }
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
.dsh-af-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 6px; min-width: 0; padding-left: 14px; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; }
.dsh-af-name { flex: 0 1 auto; min-width: 0; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 500; line-height: 16px; }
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
.dsh-af-map-canvas { position: relative; margin: -2px -2px 0; padding: 14px 2px 4px; border-radius: var(--dsw-radius-md); background-image: radial-gradient(circle at 1px 1px, color-mix(in srgb, var(--dsw-alias-label-tertiary) 13%, transparent) 1px, transparent 0); background-size: 15px 15px; }
.dsh-af-map-links { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; z-index: 0; }
.dsh-af-map-link { fill: none; stroke: var(--dsw-alias-border-l2); stroke-width: 1; }
.dsh-af-map-link[data-state='done'] { stroke: var(--dsw-alias-state-success-primary); stroke-opacity: 0.4; }
.dsh-af-map-link[data-state='running'] { stroke: var(--dsw-alias-brand-primary); stroke-opacity: 0.32; }
.dsh-af-map-flow { fill: none; stroke: var(--dsw-alias-brand-primary); stroke-width: 1.5; stroke-linecap: round; stroke-dasharray: 1.5 8; filter: drop-shadow(0 0 2px color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, transparent)); animation: dsh-af-flow 1.1s linear infinite; }
@keyframes dsh-af-flow { from { stroke-dashoffset: 0; } to { stroke-dashoffset: -19; } }
.dsh-af-map-children { display: flex; flex-direction: column; gap: 6px; margin-left: 18px; }
.dsh-af-map-tree { margin-top: 14px; }
.dsh-af-map-node { position: relative; z-index: 1; }
.dsh-af-map-card { position: relative; box-sizing: border-box; display: flex; flex-direction: column; gap: 5px; padding: 9px 11px 9px 13px; overflow: hidden; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-md); background: linear-gradient(180deg, color-mix(in srgb, var(--dsw-alias-bg-layer-1) 90%, transparent), var(--dsw-alias-bg-layer-1)); box-shadow: 0 1px 1px color-mix(in srgb, var(--dsw-alias-label-primary) 4%, transparent); transition: border-color 180ms ease, box-shadow 180ms ease; animation: dsh-af-rise 360ms cubic-bezier(0.2, 0.7, 0.2, 1) both; animation-delay: var(--af-rise, 0ms); }
.dsh-af-map-card::before { content: ''; position: absolute; left: 0; top: 9px; bottom: 9px; width: 2px; border-radius: 2px; background: var(--dsw-alias-border-l2); }
.dsh-af-map-card[data-state='running'] { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 38%, var(--dsw-alias-border-l1)); box-shadow: 0 0 0 0.5px color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, transparent), 0 10px 24px -16px color-mix(in srgb, var(--dsw-alias-brand-primary) 75%, transparent); }
.dsh-af-map-card[data-state='running']::before { background: linear-gradient(180deg, var(--dsw-alias-brand-primary), color-mix(in srgb, var(--dsw-alias-brand-primary) 15%, transparent)); }
.dsh-af-map-card[data-state='done']::before { background: var(--dsw-alias-state-success-primary); opacity: 0.55; }
.dsh-af-map-card[data-state='running']::after { content: ''; position: absolute; top: 0; left: -45%; width: 45%; height: 1px; background: linear-gradient(90deg, transparent, var(--dsw-alias-brand-primary), transparent); animation: dsh-af-sheen 2.4s ease-in-out infinite; }
.dsh-af-map-card[data-selected='true'] { border-color: var(--dsw-alias-state-business-primary); background: linear-gradient(180deg, color-mix(in srgb, var(--dsw-alias-state-business-primary) 7%, var(--dsw-alias-bg-layer-1)), var(--dsw-alias-bg-layer-1)); box-shadow: 0 0 0 1px color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, transparent), 0 12px 26px -18px color-mix(in srgb, var(--dsw-alias-state-business-primary) 70%, transparent); }
.dsh-af-rootcard[data-selected='true'] { border-color: var(--dsw-alias-state-business-primary); box-shadow: 0 0 0 1px color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, transparent); }
@media (hover: hover) { .dsh-af-map-card:hover { border-color: color-mix(in srgb, var(--dsw-alias-label-tertiary) 32%, var(--dsw-alias-border-l1)); box-shadow: 0 6px 18px -14px color-mix(in srgb, var(--dsw-alias-label-primary) 55%, transparent); } .dsh-af-map-card[data-selected='true']:hover { border-color: var(--dsw-alias-state-business-primary); } }
@keyframes dsh-af-rise { from { opacity: 0; transform: translateY(6px) scale(0.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes dsh-af-sheen { 0% { transform: translateX(0); opacity: 0; } 14% { opacity: 1; } 78% { opacity: 1; } 100% { transform: translateX(330%); opacity: 0; } }
.dsh-af-map-root { position: relative; z-index: 1; border-radius: var(--dsw-radius-md); background: linear-gradient(140deg, color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, var(--dsw-alias-bg-layer-1)), var(--dsw-alias-bg-layer-1) 62%); box-shadow: 0 1px 1px color-mix(in srgb, var(--dsw-alias-label-primary) 4%, transparent); animation: dsh-af-rise 360ms cubic-bezier(0.2, 0.7, 0.2, 1) both; }
.dsh-af-map-root[data-state='running'] { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 32%, var(--dsw-alias-border-l1)); }
.dsh-af-map-root[data-selected='true'] { border-color: var(--dsw-alias-state-business-primary); box-shadow: 0 0 0 1px color-mix(in srgb, var(--dsw-alias-state-business-primary) 45%, transparent); }
.dsh-af-map-root .dsh-af-cap { color: var(--dsw-alias-label-secondary); }
.dsh-af-map-root .dsh-af-roottask { font-size: 15px; line-height: 22px; }
.dsh-af-map-select { display: flex; flex-direction: column; gap: 5px; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; border-radius: 8px; }
.dsh-af-map-toprow { display: flex; align-items: center; gap: 6px; min-width: 0; }
.dsh-af-map-toprow .dsh-af-name { flex: 1 1 auto; max-width: none; }
.dsh-af-orb { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 7px; background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-secondary); }
.dsh-af-orb[data-state='running'] { border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 38%, transparent); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 14%, transparent); color: var(--dsw-alias-state-business-primary); }
.dsh-af-orb[data-state='done'] { border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 32%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); color: var(--dsw-alias-state-success-primary); }
.dsh-af-pill { flex: none; display: inline-flex; align-items: center; gap: 5px; margin-left: auto; padding: 1px 7px 1px 6px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 999px; color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 15px; white-space: nowrap; }
.dsh-af-pill-dot { flex: none; width: 5px; height: 5px; border-radius: 50%; background: var(--dsw-alias-state-idle-primary); }
.dsh-af-pill[data-state='running'] .dsh-af-pill-dot { background: var(--dsw-alias-brand-primary); animation: dsh-af-pulse 1.6s ease-in-out infinite; }
.dsh-af-pill[data-state='done'] .dsh-af-pill-dot { background: var(--dsw-alias-state-success-primary); }
.dsh-af-pill[data-state='external'] .dsh-af-pill-dot { background: var(--dsw-alias-label-tertiary); }
.dsh-af-map-task { overflow-wrap: anywhere; font-size: 13px; font-weight: 500; line-height: 19px; color: var(--dsw-alias-label-primary); }
.dsh-af-map-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 7px; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; }
.dsh-af-map-foot .dsh-af-name { max-width: 100%; }
.dsh-af-map-count { margin-left: auto; font-size: 10px; line-height: 15px; }
.dsh-af-map-actions { display: flex; gap: 6px; margin-top: 2px; padding-left: 26px; }
.dsh-af-map-action { display: inline-flex; align-items: center; gap: 2px; height: 24px; padding: 0 6px 0 9px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 999px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 11px; line-height: 16px; cursor: pointer; transition: background 150ms ease, color 150ms ease, border-color 150ms ease; }
@media (hover: hover) { .dsh-af-map-action:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l3); } }
@media (prefers-reduced-motion: reduce) { .dsh-af-map-card, .dsh-af-map-root { animation: none; } .dsh-af-map-card[data-state='running']::after { animation: none; opacity: 0.4; transform: none; } .dsh-af-map-flow { animation: none; stroke-dasharray: none; stroke-opacity: 0.65; } .dsh-af-pill[data-state='running'] .dsh-af-pill-dot { animation: none; } }
.dsh-af-digest { display: flex; flex-direction: column; gap: 4px; margin-top: 4px; padding: 7px 9px; border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 8px; background: color-mix(in srgb, var(--dsw-alias-bg-base) 45%, transparent); }
.dsh-af-rootcard .dsh-af-digest { margin-top: 8px; }
.dsh-af-digest-row { display: grid; grid-template-columns: 52px minmax(0, 1fr); gap: 8px; align-items: start; font-size: 11px; line-height: 16px; }
.dsh-af-digest-label { padding-top: 1px; color: var(--dsw-alias-label-tertiary); font-size: 10px; line-height: 15px; letter-spacing: 0.03em; text-transform: uppercase; }
.dsh-af-digest-value { min-width: 0; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.dsh-af-digest-text { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; white-space: pre-wrap; }
.dsh-af-digest-output .dsh-af-digest-text { -webkit-line-clamp: 4; }
.dsh-af-digest-quality { color: var(--dsw-alias-label-primary); }
.dsh-af-digest-tools { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-af-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.dsh-af-legend { display: inline-flex; align-items: center; gap: 6px; margin: -4px 2px 10px; color: var(--dsw-alias-label-tertiary); font-size: 10px; line-height: 14px; cursor: default; }
.dsh-af-legend-swatches { display: inline-flex; gap: 2px; }
.dsh-af-legend-swatch { width: 10px; height: 6px; border-radius: 2px; }
.dsh-af-legend-swatch[data-heat='0'] { background: var(--dsw-alias-state-success-primary); }
.dsh-af-legend-swatch[data-heat='1'] { background: var(--dsw-alias-state-warn-primary); }
.dsh-af-legend-swatch[data-heat='2'] { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, var(--dsw-alias-state-error-primary)); }
.dsh-af-legend-swatch[data-heat='3'] { background: var(--dsw-alias-state-error-primary); }
.dsh-af-digest-checks { display: flex; flex-wrap: wrap; gap: 3px 10px; }
.dsh-af-check { display: inline-flex; align-items: baseline; gap: 4px; min-width: 0; max-width: 100%; font-size: 11px; line-height: 16px; }
.dsh-af-check-mark { flex: none; font-size: 10px; font-weight: 700; color: var(--dsw-alias-label-tertiary); }
.dsh-af-check-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-secondary); }
.dsh-af-check[data-state='passed'] .dsh-af-check-mark { color: var(--dsw-alias-state-success-primary); }
.dsh-af-check[data-state='failed'] .dsh-af-check-mark, .dsh-af-check[data-state='failed'] .dsh-af-check-text { color: var(--dsw-alias-state-error-primary); }
.dsh-af-map-root { overflow: hidden; }
.dsh-af-map-root::before { content: ''; position: absolute; left: 0; top: 9px; bottom: 9px; width: 2px; border-radius: 2px; background: var(--dsw-alias-border-l2); }
.dsh-af-map-card[data-heat='0']::before, .dsh-af-map-root[data-heat='0']::before { background: var(--dsw-alias-state-success-primary); opacity: 0.55; }
.dsh-af-map-card[data-heat='1']::before, .dsh-af-map-root[data-heat='1']::before { background: var(--dsw-alias-state-warn-primary); opacity: 1; }
.dsh-af-map-card[data-heat='2']::before, .dsh-af-map-root[data-heat='2']::before { background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 45%, var(--dsw-alias-state-error-primary)); opacity: 1; }
.dsh-af-map-card[data-heat='3']::before, .dsh-af-map-root[data-heat='3']::before { background: var(--dsw-alias-state-error-primary); opacity: 1; }
.dsh-af-orb[data-heat='0'] { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 30%, transparent); }
.dsh-af-orb[data-heat='1'] { color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 14%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 32%, transparent); }
.dsh-af-orb[data-heat='2'] { color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 40%, var(--dsw-alias-state-error-primary)); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 28%, transparent); }
.dsh-af-orb[data-heat='3'] { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 13%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 34%, transparent); }
.dsh-af-map-card[data-heat='1'] .dsh-af-map-foot .dsh-af-metrics, .dsh-af-row[data-heat='1'] .dsh-af-metrics { color: var(--dsw-alias-state-warn-primary); }
.dsh-af-map-card[data-heat='2'] .dsh-af-map-foot .dsh-af-metrics, .dsh-af-row[data-heat='2'] .dsh-af-metrics { color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 40%, var(--dsw-alias-state-error-primary)); }
.dsh-af-map-card[data-heat='3'] .dsh-af-map-foot .dsh-af-metrics, .dsh-af-row[data-heat='3'] .dsh-af-metrics { color: var(--dsw-alias-state-error-primary); }
.dsh-af-frame { min-width: 0; }
.dsh-af-root[data-fullscreen='true'] { padding: 28px 32px 56px; }
.dsh-af-root[data-fullscreen='true'] .dsh-af-frame { max-width: 1080px; margin: 0 auto; }
@container (min-width: 820px) {
  .dsh-af-map-head { gap: 10px; padding-bottom: 16px; }
  .dsh-af-back { height: 32px; font-size: 13px; }
  .dsh-af-icon-button { width: 32px; height: 32px; }
  .dsh-af-map-title { font-size: 16px; line-height: 24px; }
  .dsh-af-count { font-size: 13px; line-height: 20px; }
  .dsh-af-legend { margin-bottom: 14px; font-size: 11px; line-height: 16px; }
  .dsh-af-legend-swatch { width: 14px; height: 8px; }
  .dsh-af-rootcard { padding: 14px 16px; border-radius: 12px; }
  .dsh-af-cap { font-size: 11px; line-height: 16px; }
  .dsh-af-rootcard .dsh-af-roottask { font-size: 16px; line-height: 24px; }
  .dsh-af-map-root .dsh-af-roottask { font-size: 18px; line-height: 26px; }
  .dsh-af-rootcard .dsh-af-metrics { font-size: 12px; line-height: 18px; }
  .dsh-af-row { gap: 4px; padding: 9px 11px; }
  .dsh-af-rowhead { gap: 9px; }
  .dsh-af-dot { width: 8px; height: 8px; margin-top: 6px; }
  .dsh-af-task { font-size: 14px; line-height: 21px; }
  .dsh-af-status { font-size: 12px; line-height: 18px; }
  .dsh-af-meta { gap: 3px 8px; font-size: 12px; line-height: 18px; }
  .dsh-af-name { font-size: 13px; line-height: 18px; }
  .dsh-af-mode { font-size: 11px; line-height: 17px; }
  .dsh-af-map-card { gap: 6px; padding: 12px 16px 12px 18px; }
  .dsh-af-map-select { gap: 6px; }
  .dsh-af-map-toprow { gap: 8px; }
  .dsh-af-map-toprow .dsh-af-name { font-size: 14px; line-height: 20px; }
  .dsh-af-map-task { font-size: 14px; line-height: 21px; }
  .dsh-af-map-foot { gap: 4px 9px; font-size: 12px; line-height: 18px; }
  .dsh-af-map-count { font-size: 11px; line-height: 16px; }
  .dsh-af-map-actions { margin-top: 4px; padding-left: 32px; }
  .dsh-af-map-action { height: 28px; padding: 0 8px 0 11px; font-size: 12px; line-height: 18px; }
  .dsh-af-pill { padding: 2px 9px 2px 8px; font-size: 11px; line-height: 17px; }
  .dsh-af-orb { width: 24px; height: 24px; border-radius: 8px; }
  .dsh-af-digest { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 28px; margin-top: 8px; padding: 10px 12px; border-radius: 10px; }
  .dsh-af-rootcard .dsh-af-digest { margin-top: 10px; }
  .dsh-af-digest-row { grid-template-columns: 64px minmax(0, 1fr); gap: 10px; font-size: 12px; line-height: 18px; }
  .dsh-af-digest-label { font-size: 11px; line-height: 16px; }
  .dsh-af-digest-text { -webkit-line-clamp: 4; }
  .dsh-af-digest-output .dsh-af-digest-text { -webkit-line-clamp: 5; }
  .dsh-af-digest-tools-row { grid-column: 1 / -1; }
  .dsh-af-check { font-size: 12px; line-height: 18px; }
  .dsh-af-check-mark { font-size: 11px; }
  .dsh-af-empty { padding: 24px 8px; font-size: 14px; line-height: 22px; }
  .dsh-af-empty-body { font-size: 13px; line-height: 20px; }
}
`

    const buttonStyles = `
.dsh-af-open { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 28px; background: transparent; color: var(--dsw-alias-label-tertiary); cursor: pointer; }
@media (hover: hover) { .dsh-af-open:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-secondary); } }
.dsh-af-open:focus-visible { color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-interactive-bg-hover); outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
`

    const MODE_KEY = { 'one-shot': 'oneShot', continuable: 'continuable', external: 'external', unknown: 'unknown' }

    /** Runtime and token thresholds for the low-to-high heat scale. */
    const HEAT_TIME = [30000, 120000, 600000]
    const HEAT_TOKENS = [5000, 30000, 100000]

    /** Level 0–3 from runtime and token usage; the higher of the two scales wins. */
    function heatLevel(durationMs, tokens) {
      const classify = (value, thresholds) => {
        if (typeof value !== 'number' || !Number.isFinite(value)) return 0
        if (value >= thresholds[2]) return 3
        if (value >= thresholds[1]) return 2
        if (value >= thresholds[0]) return 1
        return 0
      }
      return Math.max(classify(durationMs, HEAT_TIME), classify(tokens, HEAT_TOKENS))
    }

    /** One node's measured duration, when it has a Session timing. */
    function durationMsOf(node, now) {
      return node.external ? undefined : durationOf(node.timing, node.running, now)
    }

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

    /** Every local descendant id in the tree, in traversal order; external tasks have no Session. */
    function collectIds(nodes) {
      const ids = []
      const walk = (list) => {
        for (const node of list) {
          if (node.external) continue
          ids.push(node.id)
          walk(node.children)
        }
      }
      walk(nodes)
      return ids
    }

    /** Whether the tab is displayed in the right sidebar's fullscreen presentation. */
    function fullscreenOf(tabInfo) {
      return tabInfo !== null && tabInfo !== undefined
        && tabInfo.sidebar !== null && tabInfo.sidebar !== undefined
        && tabInfo.sidebar.fullscreen === true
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

    /** One curved connector from a parent card's lower-left corner to a child's upper-left corner. */
    function linkPath(link) {
      const travel = link.y2 - link.y1
      const rail = Math.round((link.x2 - 10) * 10) / 10
      const corner = Math.round(Math.min(10, Math.max(4, travel / 3)) * 10) / 10
      if (travel <= corner * 2 + 1) {
        return 'M ' + link.x1 + ' ' + link.y1 + ' L ' + link.x2 + ' ' + link.y2
      }
      return 'M ' + link.x1 + ' ' + link.y1
        + ' Q ' + rail + ' ' + link.y1 + ' ' + rail + ' ' + (link.y1 + corner)
        + ' L ' + rail + ' ' + (link.y2 - corner)
        + ' Q ' + rail + ' ' + link.y2 + ' ' + link.x2 + ' ' + link.y2
    }

    /**
     * Measure the rendered map cards and keep one connector per card. Links are
     * derived from live layout, so they follow wrapping tasks, fonts, and resizes.
     * @param canvasRef - the positioned map canvas whose children carry the node attributes.
     * @returns connector geometry in canvas coordinates, or an empty list before layout.
     */
    function useMapLinks(canvasRef) {
      const [links, setLinks] = React.useState([])
      const lastKey = React.useRef('')
      const measure = React.useCallback(() => {
        const canvas = canvasRef.current
        if (canvas === null) return
        const box = canvas.getBoundingClientRect()
        const nodes = Array.from(canvas.querySelectorAll('[data-af-node]'))
        const byId = new Map()
        for (const element of nodes) {
          const nodeId = element.getAttribute('data-af-node')
          if (nodeId !== null) byId.set(nodeId, element)
        }
        const next = []
        for (const element of nodes) {
          const nodeId = element.getAttribute('data-af-node')
          const parentId = element.getAttribute('data-af-parent')
          if (nodeId === null || parentId === null || parentId === '') continue
          const parentElement = byId.get(parentId)
          if (parentElement === undefined) continue
          const from = parentElement.getBoundingClientRect()
          const to = element.getBoundingClientRect()
          if (from.width === 0 && to.width === 0) continue
          const x1 = Math.round((from.left - box.left + 2) * 10) / 10
          const y1 = Math.round((from.bottom - box.top) * 10) / 10
          const x2 = Math.round((to.left - box.left) * 10) / 10
          const y2 = Math.round((to.top - box.top + 24) * 10) / 10
          if (!Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(x2) || !Number.isFinite(y2)) continue
          const state = element.getAttribute('data-af-state')
          next.push({
            id: nodeId,
            x1,
            y1,
            x2,
            y2,
            state: state === 'running' || state === 'done' ? state : 'idle',
          })
        }
        const key = next.map(link => [link.id, link.x1, link.y1, link.x2, link.y2, link.state].join(':')).join('|')
        if (key === lastKey.current) return
        lastKey.current = key
        setLinks(next)
      }, [canvasRef])
      React.useLayoutEffect(() => { measure() })
      React.useEffect(() => {
        const canvas = canvasRef.current
        if (canvas === null) return undefined
        const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { measure() }) : undefined
        if (observer !== undefined) observer.observe(canvas)
        const onAnimationEnd = (event) => {
          if (event.animationName === 'dsh-af-rise') measure()
        }
        canvas.addEventListener('animationend', onAnimationEnd)
        return () => {
          if (observer !== undefined) observer.disconnect()
          canvas.removeEventListener('animationend', onAnimationEnd)
        }
      }, [canvasRef, measure])
      return links
    }

    /** Outcome kinds the digest can report, mapped to their copy keys. */
    const OUTCOME_KEY = {
      completed: 'outcome.completed',
      error: 'outcome.error',
      aborted: 'outcome.aborted',
      blocked: 'outcome.blocked',
      'max-tokens': 'outcome.maxTokens',
      interrupted: 'outcome.interrupted',
      forked: 'outcome.forked',
      running: 'outcome.running',
    }

    /** Localized label for one turn outcome; unknown plugin kinds stay verbatim. */
    function outcomeText(kind, t) {
      if (typeof kind !== 'string' || kind === '') return t('outcome.unknown')
      const key = OUTCOME_KEY[kind]
      return key === undefined ? kind : t(key)
    }

    /**
     * Load the flow both tab bodies render: session data, each agent's compact
     * digest, and a reload for both. Digests are read again when an agent stops
     * running, so a finished agent's final output replaces its partial one.
     */
    function useFlowData(props) {
      const state = props.useSessions(value => value)
      const statuses = props.useSessionStatus(value => value)
      const actions = props.actions
      const flow = React.useMemo(() => buildFlow(state, props.sessionId, actions.parentOf, statuses), [state, statuses, props.sessionId, actions])
      const ids = React.useMemo(() => [flow.rootId].concat(collectIds(flow.children)), [flow])
      const idsKey = ids.join('|')
      const idsRef = React.useRef(ids)
      idsRef.current = ids
      const prepared = React.useRef(null)
      if (prepared.current === null) prepared.current = new Set()
      React.useEffect(() => {
        const fresh = ids.filter(id => !prepared.current.has(id))
        for (const id of fresh) prepared.current.add(id)
        if (fresh.length > 0) actions.refresh(fresh)
      }, [ids, actions])
      const [digestRevision, setDigestRevision] = React.useState(0)
      const [digests, setDigests] = React.useState({})
      const wasRunning = React.useRef(null)
      if (wasRunning.current === null) wasRunning.current = new Map()
      React.useEffect(() => {
        let stopped = false
        const remember = (id, running) => {
          const previous = wasRunning.current.get(id)
          if (previous === true && running === false) stopped = true
          wasRunning.current.set(id, running)
        }
        remember(flow.rootId, flow.rootRunning)
        const walk = (nodes) => {
          for (const node of nodes) {
            remember(node.id, node.running)
            walk(node.children)
          }
        }
        walk(flow.children)
        if (stopped) setDigestRevision(value => value + 1)
      }, [flow])
      React.useEffect(() => {
        const controller = new AbortController()
        let alive = true
        Promise.resolve(actions.readDigests(ids, controller.signal)).then((result) => {
          if (!alive || result === null || typeof result !== 'object') return
          setDigests(previous => Object.assign({}, previous, result))
        }, () => {})
        return () => {
          alive = false
          controller.abort()
        }
      }, [idsKey, digestRevision, actions])
      const reload = React.useCallback(() => {
        actions.refresh(idsRef.current)
        setDigestRevision(value => value + 1)
      }, [actions])
      return { state, flow, digests, reload }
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

    /** Compact per-agent digest: input, output, quality, and tools. */
    function renderDigest(digest, running, t) {
      if (digest === null || digest === undefined || typeof digest !== 'object') return null
      const inputText = typeof digest.input === 'string' && digest.input !== '' ? digest.input : t('digest.noInput')
      const outputText = typeof digest.output === 'string' && digest.output !== '' ? digest.output : t('digest.noOutput')
      const parts = [outcomeText(running ? 'running' : digest.outcome, t)]
      if (typeof digest.turns === 'number' && digest.turns > 0) {
        parts.push(digest.turns === 1 ? t('digest.turnOne', { count: 1 }) : t('digest.turns', { count: digest.turns }))
      }
      if (typeof digest.toolCalls === 'number' && digest.toolCalls > 0) {
        parts.push(digest.toolCalls === 1 ? t('digest.toolCallOne', { count: 1 }) : t('digest.toolCalls', { count: digest.toolCalls }))
      }
      if (typeof digest.toolErrors === 'number' && digest.toolErrors > 0) {
        parts.push(t('digest.toolErrors', { count: digest.toolErrors }))
      }
      const tools = Array.isArray(digest.tools) ? digest.tools : []
      const toolsText = tools.length > 0
        ? tools.map(row => String(row.name) + ' × ' + String(row.count)).join(' · ')
        : t('digest.noTools')
      const qualityTitle = typeof digest.error === 'string' && digest.error !== '' ? parts.join(' · ') + ' — ' + digest.error : undefined
      const checks = Array.isArray(digest.checks)
        ? digest.checks.filter(check => check !== null && typeof check === 'object' && typeof check.command === 'string')
        : []
      return h('div', { className: 'dsh-af-digest' },
        h('div', { className: 'dsh-af-digest-row' },
          h('span', { className: 'dsh-af-digest-label' }, t('digest.input')),
          h('div', { className: 'dsh-af-digest-value' },
            h('span', { className: 'dsh-af-digest-text', title: inputText }, inputText)),
        ),
        h('div', { className: 'dsh-af-digest-row' },
          h('span', { className: 'dsh-af-digest-label' }, t('digest.output')),
          h('div', { className: 'dsh-af-digest-value dsh-af-digest-output' },
            h('span', { className: 'dsh-af-digest-text', title: outputText }, outputText)),
        ),
        h('div', { className: 'dsh-af-digest-row' },
          h('span', { className: 'dsh-af-digest-label' }, t('digest.quality')),
          h('div', { className: 'dsh-af-digest-value dsh-af-digest-quality', title: qualityTitle }, parts.join(' · ')),
        ),
        h('div', { className: 'dsh-af-digest-row' },
          h('span', { className: 'dsh-af-digest-label' }, t('digest.checks')),
          h('div', { className: 'dsh-af-digest-value dsh-af-digest-checks' },
            checks.length === 0
              ? t('digest.noChecks')
              : checks.map((check, index) => {
                  const status = check.status === 'passed' ? 'passed' : check.status === 'failed' ? 'failed' : 'pending'
                  const statusText = status === 'passed' ? t('digest.passed') : status === 'failed' ? t('digest.failed') : t('digest.pending')
                  const mark = status === 'passed' ? '✓' : status === 'failed' ? '✗' : '…'
                  return h('span', {
                    key: index,
                    className: 'dsh-af-check',
                    'data-state': status,
                    title: check.command + ' — ' + statusText,
                  },
                    h('span', { className: 'dsh-af-check-mark', 'aria-hidden': true }, mark),
                    h('span', { className: 'dsh-af-check-text' }, check.command),
                    h('span', { className: 'dsh-af-sr' }, ' — ' + statusText),
                  )
                })
          ),
        ),
        h('div', { className: 'dsh-af-digest-row dsh-af-digest-tools-row' },
          h('span', { className: 'dsh-af-digest-label' }, t('digest.tools')),
          h('div', { className: 'dsh-af-digest-value dsh-af-digest-tools', title: toolsText }, toolsText),
        ),
      )
    }

    /** The main-agent card shared by both tabs. */
    function rootCard(flow, t, className, selected, extra, digest) {
      const rootTask = (flow.rootRow !== undefined && (flow.rootRow.title || flow.rootRow.displayTitle)) || t('root.untitled')
      const rootMetrics = [
        flow.rootRunning ? t('status.running') : t('status.inactive'),
        flow.rootTokens === undefined ? undefined : t('metrics.tokens', { value: formatTokens(flow.rootTokens) }),
      ].filter(value => value !== undefined).join(' · ')
      const props = Object.assign({
        className: 'dsh-af-rootcard' + (className === undefined ? '' : ' ' + className),
        'data-selected': selected ? 'true' : undefined,
        'data-state': flow.rootRunning ? 'running' : 'idle',
      }, extra)
      return h('div', props,
        h('div', { className: 'dsh-af-cap' }, t('root.label')),
        h('div', { className: 'dsh-af-roottask', title: rootTask }, rootTask),
        h('div', { className: 'dsh-af-metrics' }, rootMetrics),
        digest === null || digest === undefined ? null : renderDigest(digest, flow.rootRunning, t),
      )
    }

    /** One overview tree row and its nested descendants. */
    function renderCompactNode(node, t, now, actions, openMap, level) {
      const metrics = metricsOf(node, t, now)
      const statusText = statusTextOf(node, t)
      const modeText = t('mode.' + (MODE_KEY[node.mode] || 'unknown'))
      const clickable = !node.external
      const heat = heatLevel(durationMsOf(node, now), node.tokens)
      const spoken = [node.task, node.name, modeText, statusText].concat(metrics).join(' · ')
      const rowProps = {
        role: 'treeitem',
        'aria-level': level,
        'data-heat': node.external ? undefined : String(heat),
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
      const { state, flow, reload } = useFlowData(props)
      const tabInfo = props.useTabInfo()
      const fullscreen = fullscreenOf(tabInfo)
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
        h('section', { className: 'dsh-af-root', 'aria-label': t('panel.aria'), 'data-fullscreen': fullscreen ? 'true' : undefined },
          h('div', { className: 'dsh-af-frame' },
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
              onClick: reload,
            }, h(RefreshIcon, { size: 14 })),
          ),
          rootCard(flow, t),
          flow.children.length > 0
            ? h('div', { className: 'dsh-af-children dsh-af-top', role: 'tree', 'aria-label': t('panel.aria') },
              flow.children.map(node => renderCompactNode(node, t, now, actions, openMap, 1)))
            : renderEmpty(t, state, flow.rootId, reload),
          ),
        ),
      )
    }

    /** One map card and its nested descendants. */
    function renderMapNode(node, t, now, actions, selectedId, onSelect, selectedRef, order, digests) {
      const metrics = metricsOf(node, t, now)
      const statusText = statusTextOf(node, t)
      const modeText = t('mode.' + (MODE_KEY[node.mode] || 'unknown'))
      const stateKey = node.running ? 'running' : node.completed ? 'done' : node.external ? 'external' : 'idle'
      const heat = heatLevel(durationMsOf(node, now), node.tokens)
      const stagger = Math.min(order.n, 12) * 36
      order.n += 1
      const foot = []
      if (!node.external) foot.push(h('span', { key: 'mode', className: 'dsh-af-mode' }, modeText))
      if (metrics.length > 0) foot.push(h('span', { key: 'metrics', className: 'dsh-af-metrics' }, metrics.join(' · ')))
      if (node.children.length > 0) {
        foot.push(h('span', { key: 'children', className: 'dsh-af-map-count' }, node.children.length === 1
          ? t('count.subagentOne', { count: node.children.length })
          : t('count.subagents', { count: node.children.length })))
      }
      const isSelected = node.id === selectedId
      const select = () => { onSelect(node.id) }
      const childrenBlock = node.children.length > 0
        ? h('div', { className: 'dsh-af-map-children' },
          node.children.map(child => renderMapNode(child, t, now, actions, selectedId, onSelect, selectedRef, order, digests)))
        : null
      return h('div', {
        key: node.id,
        className: 'dsh-af-map-node',
        ref: isSelected ? selectedRef : undefined,
      },
      h('div', {
        className: 'dsh-af-map-card',
        'data-af-node': node.id,
        'data-af-parent': node.parentId,
        'data-af-state': stateKey,
        'data-af-heat': node.external ? undefined : String(heat),
        'data-selected': isSelected ? 'true' : undefined,
        'data-state': stateKey,
        'data-heat': node.external ? undefined : String(heat),
        style: { '--af-rise': stagger + 'ms' },
      },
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
        h('div', { className: 'dsh-af-map-toprow' },
          h('span', { className: 'dsh-af-orb', 'data-state': stateKey, 'data-heat': node.external ? undefined : String(heat), 'aria-hidden': true }, h(AgentFlowIcon, { size: 11 })),
          h('span', { className: 'dsh-af-name' }, node.name),
          node.isCurrent ? h('span', { className: 'dsh-af-current' }, t('status.current')) : null,
          h('span', { className: 'dsh-af-pill', 'data-state': stateKey },
            h('span', { className: 'dsh-af-pill-dot', 'aria-hidden': true }),
            statusText),
        ),
        h('div', { className: 'dsh-af-map-task' }, node.task),
        foot.length > 0 ? h('div', { className: 'dsh-af-map-foot' }, foot) : null,
        node.external ? null : renderDigest(digests === undefined ? undefined : digests[node.id], node.running, t),
        ),
        node.external ? null : h('div', { className: 'dsh-af-map-actions' },
          h('button', {
            type: 'button',
            className: 'dsh-af-map-action',
            title: t('action.openAside') + ' — ' + node.task,
            onClick: () => { actions.openNode(node) },
          }, t('action.openConversation'), h(ChevronRightIcon, { size: 11 })),
        ),
      ),
      childrenBlock,
      )
    }

    /** The detailed flow-map tab body. */
    function AgentFlowMapPanel(props) {
      const t = props.t
      const actions = props.actions
      const { state, flow, digests, reload } = useFlowData(props)
      const tabInfo = props.useTabInfo()
      const fullscreen = fullscreenOf(tabInfo)
      const navigation = tabInfo.tab.navigation
      const focus = readFocus(navigation.params)
      const [selectedId, setSelectedId] = React.useState(focus)
      React.useEffect(() => {
        if (focus !== undefined) setSelectedId(focus)
      }, [focus, navigation.revision])
      const selectedRef = React.useRef(null)
      const canvasRef = React.useRef(null)
      const links = useMapLinks(canvasRef)
      const scrolledFor = React.useRef(undefined)
      React.useEffect(() => {
        if (scrolledFor.current === selectedId) return
        const element = selectedRef.current
        if (element === null) return
        scrolledFor.current = selectedId
        if (typeof element.scrollIntoView === 'function') element.scrollIntoView({ block: 'nearest' })
      }, [selectedId, flow])
      const now = useNow(flow.rootRunning || flow.runningCount > 0)
      const rootHeat = heatLevel(undefined, flow.rootTokens)
      const order = { n: 0 }
      const rootPhase = state.projectionsBySession[flow.rootId] !== undefined ? state.projectionsBySession[flow.rootId].state : 'idle'
      const countText = flow.count > 0
        ? [
          flow.count === 1 ? t('count.subagentOne', { count: flow.count }) : t('count.subagents', { count: flow.count }),
          flow.runningCount > 0 ? t('count.running', { count: flow.runningCount }) : undefined,
        ].filter(value => value !== undefined).join(' · ')
        : rootPhase === 'ready' ? t('count.none') : ''
      return h(React.Fragment, null,
        h('style', { key: 'agent-flow-styles' }, panelStyles),
        h('section', { className: 'dsh-af-root', 'aria-label': t('map.aria'), 'data-fullscreen': fullscreen ? 'true' : undefined },
          h('div', { className: 'dsh-af-frame' },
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
              onClick: reload,
            }, h(RefreshIcon, { size: 14 })),
          ),
          h('div', { className: 'dsh-af-count', style: { padding: '0 2px 10px' } }, countText),
          h('div', { className: 'dsh-af-legend', title: t('legend.usageTitle') },
            h('span', { className: 'dsh-af-legend-label' }, t('legend.usage')),
            h('span', { className: 'dsh-af-legend-swatches', 'aria-hidden': true },
              [0, 1, 2, 3].map(level => h('span', { key: level, className: 'dsh-af-legend-swatch', 'data-heat': String(level) })),
            ),
          ),
          h('div', { className: 'dsh-af-map-canvas', ref: canvasRef },
            links.length > 0 ? h('svg', { className: 'dsh-af-map-links', 'aria-hidden': true, focusable: 'false' },
              links.map((link) => {
                const d = linkPath(link)
                return h('g', { key: link.id },
                  h('path', { className: 'dsh-af-map-link', 'data-state': link.state, d }),
                  link.state === 'running' ? h('path', { className: 'dsh-af-map-flow', d }) : null,
                )
              }),
            ) : null,
            rootCard(flow, t, 'dsh-af-map-root', selectedId === flow.rootId, {
              'data-af-node': flow.rootId,
              'data-af-parent': '',
              'data-af-state': flow.rootRunning ? 'running' : 'idle',
              'data-heat': flow.rootTokens === undefined ? undefined : String(rootHeat),
            }, digests[flow.rootId]),
            flow.children.length > 0
              ? h('div', { className: 'dsh-af-map-children dsh-af-map-tree' },
                flow.children.map(node => renderMapNode(node, t, now, actions, selectedId, setSelectedId, selectedRef, order, digests)))
              : renderEmpty(t, state, flow.rootId, reload),
          ),
          ),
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
      inject: ['slots', 'locale', 'sessions', 'sidebarRight', 'sidebarRightTabs', 'uiSession', 'uiSession.sessionStatus', 'uiWorkspace', 'remote', 'remote.session'],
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
          readDigests: async (ids, signal) => {
            const found = {}
            await Promise.all(ids.map(async (id) => {
              try {
                const result = await ctx.remote.session.projections({ sessionId: id }, signal)
                if (result === null || result === undefined || result.ok !== true) return
                const value = result.value
                if (value === null || value === undefined || value.kind !== 'sequenced' || value.values === null || typeof value.values !== 'object') return
                const digest = value.values.agentFlowDigest
                if (digest !== null && typeof digest === 'object') found[id] = digest
              } catch (error) {
                // A cancelled or unavailable read leaves the row without a digest.
              }
            }))
            return found
          },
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
