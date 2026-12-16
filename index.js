/**
 * Host half of the agent-flow bundle.
 *
 * Registers one Client-visible session projection, `agentFlowDigest`, that
 * folds each Session's own events (after any fork-inherited prefix) into a
 * compact per-agent summary: the task input, the last text output, turn
 * outcome, tool use, and the verification commands with their results. The
 * flow map reads it on demand; no Session event and no model input is added.
 */

const KEY = 'agentFlowDigest'
const STATE_VERSION = 1
const MAX_INPUT = 700
const MAX_OUTPUT = 900
const MAX_ERROR = 300
const MAX_TOOL_NAMES = 16
const MAX_TOOL_ROWS = 8
const MAX_CHECKS = 6
const MAX_CHECK_COMMAND = 160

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

/** Shell tools whose command can be classified as a check. */
const SHELL_TOOLS = new Set(['bash', 'pwsh', 'shell', 'sh', 'zsh', 'fish', 'terminal'])

/** Tools that are themselves verification tools (test, lint, check, …). */
const TEST_TOOL_NAME = /(?:^|[_\-/.])(?:test|tests|check|lint|typecheck|verify|validate)(?:$|[_\-/.])/i

/** Commands that run tests, lint, typecheck, or a build (kept conservative to avoid noise). */
const TEST_COMMAND = new RegExp([
  '\\b(?:npm|pnpm|yarn|bun|deno)\\s+(?:run\\s+)?(?:test|tests|check|lint|typecheck|type-check|build)\\b',
  '\\b(?:npx|pnpm\\s+exec|yarn)\\s+(?:vitest|jest|tsc|eslint|playwright|mocha|ava|tap)\\b',
  '\\b(?:pytest|py\\.test|vitest|jest|mocha|ava|tape|rspec|phpunit|ctest|tox|nox|playwright\\s+test|node\\s+--test)\\b',
  '\\b(?:cargo|go|dotnet|mvn|gradle|gradlew|swift|zig|mix|rebar3)\\s+(?:test|tests|check|build|vet|lint|verify)\\b',
  '\\b(?:tsc|eslint|ruff|mypy|pyright|stylelint|flake8|shellcheck|hadolint|biome)\\b',
  '\\bprettier\\s+--check\\b',
  '\\bmake\\s+(?:test|tests|check|lint|typecheck)\\b',
  '\\b(?:run[\\s_-]?tests?|test[\\s_-]?all)\\b',
  '\\b(?:node|tsx|ts-node|bun|deno\\s+run)\\s+(?:--test\\s+)?(?:\\S*/)?\\S*(?:test|spec)\\S*\\.(?:js|mjs|cjs|ts|tsx)\\b',
  '\\b(?:bash|sh|zsh)\\s+(?:\\S*/)?\\S*(?:test|spec)\\S*\\.sh\\b',
  '\\b(?:python3?(?:\\.\\d+)?)\\s+(?:-m\\s+(?:pytest|unittest)|(?:\\S*/)?\\S*test\\S*\\.py)\\b',
  '\\bgit\\s+diff\\s+--check\\b',
].join('|'), 'i')

/**
 * The check label for one tool call: a matching shell command, or the name of
 * a verification tool. Returns null when the call is not a check.
 */
function testLabelFor(name, rawArguments) {
  if (SHELL_TOOLS.has(name)) {
    let command = null
    try {
      const parsed = JSON.parse(rawArguments)
      if (parsed !== null && typeof parsed === 'object' && typeof parsed.command === 'string') command = parsed.command
    } catch (error) {
      command = null
    }
    if (command === null || command.trim() === '') return null
    if (!TEST_COMMAND.test(command)) return null
    return clip(command.replace(/\s+/g, ' '), MAX_CHECK_COMMAND)
  }
  if (TEST_TOOL_NAME.test(name)) return clip(name, MAX_CHECK_COMMAND)
  return null
}

/** Whether a tool result reports a failure: an error flag, a nonzero exit code, or a kill/timeout marker. */
function resultFailed(data) {
  const message = data.message
  if (data.error !== undefined && data.error !== null) return true
  if (message !== null && typeof message === 'object' && message.isError === true) return true
  const text = textOf(message !== null && typeof message === 'object' ? message.content : undefined)
  if (/\[timed out after \d+ms\]/.test(text)) return true
  if (/\[killed by signal:/.test(text)) return true
  if (/\[stopped:/.test(text)) return true
  const codes = Array.from(text.matchAll(/\[exit code: (-?\d+)\]/g))
  if (codes.length > 0) {
    const last = Number(codes[codes.length - 1][1])
    if (last !== 0) return true
  }
  return false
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
    checks: [],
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

/** Keep the stored verification checks bounded and well formed. */
function normalizeChecks(value) {
  if (!Array.isArray(value)) return []
  const checks = []
  for (const item of value) {
    if (item === null || typeof item !== 'object') continue
    if (typeof item.callId !== 'string' || item.callId === '' || typeof item.command !== 'string' || item.command === '') continue
    if (item.status !== 'pending' && item.status !== 'passed' && item.status !== 'failed') continue
    checks.push({ callId: item.callId, command: item.command, status: item.status })
  }
  return checks.slice(-MAX_CHECKS)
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
  state.checks = normalizeChecks(source.checks)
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

/** Verification checks for the wire view. */
function checkRows(checks) {
  return checks.map(check => ({ command: check.command, status: check.status }))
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
    checks: checkRows(Array.isArray(state.checks) ? state.checks : []),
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
      checks: Array.isArray(source.checks)
        ? source.checks
          .filter(row => row !== null && typeof row === 'object' && typeof row.command === 'string' && (row.status === 'pending' || row.status === 'passed' || row.status === 'failed'))
          .slice(-MAX_CHECKS)
          .map(row => ({ command: row.command, status: row.status }))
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
        const data = event.data !== null && typeof event.data === 'object' ? event.data : {}
        const name = typeof data.name === 'string' ? data.name : ''
        if (name === '') return state
        const tools = { ...state.tools }
        if (Object.prototype.hasOwnProperty.call(tools, name)) tools[name] += 1
        else if (Object.keys(tools).length < MAX_TOOL_NAMES) tools[name] = 1
        else tools.__other = (tools.__other || 0) + 1
        let checks = state.checks
        const label = testLabelFor(name, typeof data.arguments === 'string' ? data.arguments : '')
        const callId = typeof data.callId === 'string' ? data.callId : ''
        if (label !== null && callId !== '') {
          checks = state.checks.concat([{ callId, command: label, status: 'pending' }]).slice(-MAX_CHECKS)
        }
        return { ...state, toolCalls: state.toolCalls + 1, tools, checks }
      }
      case 'tool/result': {
        const data = event.data
        if (data === null || typeof data !== 'object') return state
        const message = data.message
        const failed = resultFailed(data)
        const callId = message !== null && typeof message === 'object' && typeof message.toolCallId === 'string' ? message.toolCallId : null
        let checks = state.checks
        if (callId !== null) {
          const index = checks.findIndex(check => check.callId === callId)
          if (index !== -1) {
            const status = failed ? 'failed' : 'passed'
            if (checks[index].status !== status) {
              checks = checks.slice()
              checks[index] = { ...checks[index], status }
            }
          }
        }
        if (!failed && checks === state.checks) return state
        return { ...state, toolErrors: failed ? state.toolErrors + 1 : state.toolErrors, checks }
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