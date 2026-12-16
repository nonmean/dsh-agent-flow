/**
 * Host half of the agent-flow bundle.
 *
 * Registers one Client-visible session projection, `agentFlowDigest`, that
 * folds each Session's own events (after any fork-inherited prefix) into a
 * compact per-agent summary: the task input, the last text output, turn
 * outcome, tool use, and the latest turn error. The flow map reads it on
 * demand; no Session event and no model input is added.
 */

const KEY = 'agentFlowDigest'
const STATE_VERSION = 1
const MAX_INPUT = 700
const MAX_OUTPUT = 900
const MAX_ERROR = 300
const MAX_TOOL_NAMES = 16
const MAX_TOOL_ROWS = 8

export const inject = ['sessionProjections']

/** Trim, collapse empty text to null, and bound a value for the projection. */
function clip(value, max) {
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (text === '') return null
  return text.length > max ? text.slice(0, max - 1).trimEnd() + '…' : text
}

/** Text blocks of a message content array. */
function textOf(content) {
  if (typeof content === 'string') return content
  if (!Array.isArray(content)) return ''
  const parts = []
  for (const part of content) {
    if (part !== null && typeof part === 'object' && part.type === 'text' && typeof part.text === 'string') parts.push(part.text)
  }
  return parts.join('\n')
}

/** The producer kind declared on a user-role message. */
function sourceKind(data) {
  if (data === null || typeof data !== 'object') return ''
  const source = data.source
  if (source === null || typeof source !== 'object' || typeof source.kind !== 'string') return ''
  return source.kind
}

/** Drop the relay heading another agent's message carries. */
function stripRelay(text) {
  return text.replace(/^Agent [^\n]*? sent a message: /, '')
}

/** Direct human or agent tasks, excluding injected context and runtime notices. */
function isTaskSource(kind) {
  return kind === 'user' || kind === 'agent-message'
}

/** The state of a Session whose own log is still empty. */
function emptyState(inherited) {
  return {
    inherited,
    input: null,
    output: null,
    turns: 0,
    toolCalls: 0,
    toolErrors: 0,
    tools: {},
    outcome: null,
    error: null,
  }
}

/** Keep the stored tool-name counts bounded and numeric. */
function normalizeTools(value) {
  const tools = {}
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return tools
  let names = 0
  for (const [name, count] of Object.entries(value)) {
    if (typeof count !== 'number' || !Number.isFinite(count) || count <= 0) continue
    if (names >= MAX_TOOL_NAMES) break
    tools[name] = Math.floor(count)
    names += 1
  }
  return tools
}

/** Validate persisted state before it seeds a fold. */
function normalizeState(value) {
  const source = value !== null && typeof value === 'object' ? value : {}
  const state = emptyState(typeof source.inherited === 'number' && source.inherited >= 0 ? Math.floor(source.inherited) : 0)
  state.input = typeof source.input === 'string' ? source.input : null
  state.output = typeof source.output === 'string' ? source.output : null
  state.turns = typeof source.turns === 'number' && source.turns >= 0 ? Math.floor(source.turns) : 0
  state.toolCalls = typeof source.toolCalls === 'number' && source.toolCalls >= 0 ? Math.floor(source.toolCalls) : 0
  state.toolErrors = typeof source.toolErrors === 'number' && source.toolErrors >= 0 ? Math.floor(source.toolErrors) : 0
  state.tools = normalizeTools(source.tools)
  state.outcome = typeof source.outcome === 'string' ? source.outcome : null
  state.error = typeof source.error === 'string' ? source.error : null
  return state
}

/** Tool rows for the wire view, most used first. */
function toolRows(tools) {
  return Object.entries(tools)
    .map(([name, count]) => ({ name: name === '__other' ? 'other' : name, count }))
    .sort((left, right) => right.count - left.count || left.name.localeCompare(right.name))
    .slice(0, MAX_TOOL_ROWS)
}

/** Stable view objects keyed by their JSON signature, so equal views reuse one reference. */
const viewCache = new Map()

/** Fold internal state into the Client-facing digest. */
function viewOf(state) {
  const payload = {
    input: state.input,
    output: state.output,
    turns: state.turns,
    toolCalls: state.toolCalls,
    toolErrors: state.toolErrors,
    tools: toolRows(state.tools || {}),
    outcome: state.outcome,
    error: state.error,
  }
  const signature = JSON.stringify(payload)
  const cached = viewCache.get(signature)
  if (cached !== undefined) return cached
  if (viewCache.size > 256) viewCache.clear()
  viewCache.set(signature, payload)
  return payload
}

const stateSchema = { parse: normalizeState }

const viewSchema = {
  parse(value) {
    const source = value !== null && typeof value === 'object' ? value : {}
    return {
      input: typeof source.input === 'string' ? source.input : null,
      output: typeof source.output === 'string' ? source.output : null,
      turns: typeof source.turns === 'number' ? source.turns : 0,
      toolCalls: typeof source.toolCalls === 'number' ? source.toolCalls : 0,
      toolErrors: typeof source.toolErrors === 'number' ? source.toolErrors : 0,
      tools: Array.isArray(source.tools)
        ? source.tools
          .filter(row => row !== null && typeof row === 'object' && typeof row.name === 'string' && typeof row.count === 'number')
          .slice(0, MAX_TOOL_ROWS)
          .map(row => ({ name: row.name, count: row.count }))
        : [],
      outcome: typeof source.outcome === 'string' ? source.outcome : null,
      error: typeof source.error === 'string' ? source.error : null,
    }
  },
}

const definition = {
  key: KEY,
  stateVersion: STATE_VERSION,
  stateSchema,
  init(_header, inheritedEventCount) {
    const inherited = typeof inheritedEventCount === 'number' && inheritedEventCount > 0 ? Math.floor(inheritedEventCount) : 0
    return emptyState(inherited)
  },
  apply(state, event) {
    if (state === null || typeof state !== 'object') return state
    if (typeof event.seq === 'number' && event.seq < state.inherited) return state
    switch (event.type) {
      case 'user/message': {
        if (state.input !== null) return state
        const data = event.data
        if (!isTaskSource(sourceKind(data))) return state
        const text = clip(stripRelay(textOf(data !== null && typeof data === 'object' ? data.content : undefined)), MAX_INPUT)
        if (text === null) return state
        return { ...state, input: text }
      }
      case 'assistant/message': {
        const data = event.data
        const message = data !== null && typeof data === 'object' ? data.message : undefined
        const text = clip(textOf(message !== null && typeof message === 'object' ? message.content : undefined), MAX_OUTPUT)
        if (text === null || text === state.output) return state
        return { ...state, output: text }
      }
      case 'tool/call': {
        const name = event.data !== null && typeof event.data === 'object' && typeof event.data.name === 'string' ? event.data.name : ''
        if (name === '') return state
        const tools = { ...state.tools }
        if (Object.prototype.hasOwnProperty.call(tools, name)) tools[name] += 1
        else if (Object.keys(tools).length < MAX_TOOL_NAMES) tools[name] = 1
        else tools.__other = (tools.__other || 0) + 1
        return { ...state, toolCalls: state.toolCalls + 1, tools }
      }
      case 'tool/result': {
        const data = event.data
        if (data === null || typeof data !== 'object') return state
        const message = data.message
        const failed = (data.error !== undefined && data.error !== null)
          || (message !== null && typeof message === 'object' && message.isError === true)
        if (!failed) return state
        return { ...state, toolErrors: state.toolErrors + 1 }
      }
      case 'turn/start': {
        if (state.outcome === 'running') return state
        return { ...state, outcome: 'running' }
      }
      case 'turn/end': {
        const reason = event.data !== null && typeof event.data === 'object' ? event.data.reason : undefined
        const kind = reason !== null && typeof reason === 'object' && typeof reason.kind === 'string' ? reason.kind : 'unknown'
        let error = null
        if (kind === 'error' && reason.error !== null && typeof reason.error === 'object') {
          const detail = typeof reason.error.message === 'string' ? reason.error.message : (typeof reason.error.code === 'string' ? reason.error.code : '')
          error = clip(detail, MAX_ERROR)
        }
        return { ...state, turns: state.turns + 1, outcome: kind, error }
      }
      default:
        return state
    }
  },
  wire: {
    summary: false,
    viewSchema,
    view: viewOf,
  },
}

export async function apply(ctx) {
  await ctx.sessionProjections.register(definition)
}