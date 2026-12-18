// @region app:pretty -- DEMO OUTPUT HELPERS
// Terminal output helpers for live demos. No dependencies.
import { inspect } from 'node:util'
import readline from 'node:readline'
import { content, marks, MAX_CONTENT_WIDTH } from './theme.js'

const inPane = process.env.PBU_PANE === '1'
const color = process.stdout.isTTY || process.env.FORCE_COLOR === '1'
const interactive = process.stdin.isTTY || inPane

const width = () => {
  const framed = Number(process.env.DEMO_WIDTH)
  const cols = framed > 0 ? framed : process.stdout.columns || 80
  return Math.min(cols, MAX_CONTENT_WIDTH)
}

// Colors fall away when the output is piped somewhere without a terminal.
const c = (fn) => (s) => (color ? fn(s) : String(s))

export const bold = c(content.bold)
export const dim = c(content.aside)
export const red = c(content.fail)
export const green = c(content.ok)
export const yellow = c(content.warn)
export const blue = c((s) => `\x1b[34m${s}\x1b[0m`)
export const magenta = c(content.step)
export const cyan = c(content.title)

const label = c(content.label)
const indent = (s) => s.split('\n').map((l) => '  ' + l).join('\n')

const pauseMark = () => c(content.pause)(marks.pause)

const ANSI = /\x1b\[[0-9;]*m/g
const plainLen = (s) => s.replace(ANSI, '').length

// Breaks text into lines that fit the pane, less room for a marker.
const wrap = (text, indent = 0) => {
  const max = Math.max(20, width() - indent)
  const lines = []
  let line = ''
  for (const word of String(text).split(/\s+/).filter(Boolean)) {
    if (line && plainLen(line) + 1 + plainLen(word) > max) {
      lines.push(line)
      line = word
    } else line = line ? line + ' ' + word : word
  }
  if (line) lines.push(line)
  return lines.length ? lines : ['']
}

// A marked line that wraps, with later lines sitting under the first word.
// `paint` colors the marker, `tint` the text.
const marked = (mark, paint, text, tint = (s) => s) => {
  const pad = ' '.repeat(plainLen(mark))
  wrap(text, plainLen(mark)).forEach((line, i) =>
    console.log((i ? pad : paint(mark)) + tint(line)),
  )
}

export function title(text) {
  const bar = marks.titleRule.repeat(width())
  console.log(cyan(bar))
  console.log(bold(cyan(text)) + dim('  ' + new Date().toLocaleDateString()))
  console.log(cyan(bar))
}

export function step(text) {
  console.log('')
  const pad = ' '.repeat(plainLen(marks.step))
  wrap(text, plainLen(marks.step)).forEach((line, i) =>
    console.log(i ? pad + bold(line) : magenta(marks.step) + bold(line)),
  )
}

export function rule() {
  console.log(dim(marks.dividerRule.repeat(width())))
}

// Prints `label = value` with full depth and color.
export function show(name, value) {
  const printed = inspect(value, { colors: color, depth: null, numericSeparator: true })
  const tag = label(name + ' =')
  console.log(printed.includes('\n') ? `${tag}\n${indent(printed)}` : `${tag} ${printed}`)
}

// Node strips types by overwriting them with spaces, so the source comes back
// full of gaps. Close them, then tidy what that leaves against a bracket.
const tidy = (line) =>
  line.replace(/^( *)(.*)$/, (_, lead, rest) =>
    lead + rest.replace(/ {2,}/g, ' ').replace(/ ([),;])/g, '$1'))

// Arrow functions stringify without their name, so put the binding back.
const named = (fn) => {
  const src = fn.toString()
  if (!fn.name || /^(async )?(function|class)\b/.test(src) || src.startsWith(fn.name)) return src
  return `const ${fn.name} = ${src}`
}

// Prints a function's own source, or any string, in a gutter.
export function code(value) {
  const src = typeof value === 'function' ? named(value) : String(value)
  const lines = src.split('\n').map((l) => l.replace(/\s+$/, ''))
  const indents = lines.slice(1).filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length)
  const pad = indents.length ? Math.min(...indents) : 0
  lines
    .map((l, i) => (i ? l.slice(pad) : l))
    .forEach((l) => console.log(dim(marks.codeBar) + c(content.code)(tidy(l))))
}

// A paragraph of plain text, wrapped to the pane. A blank line starts a new one.
export function tx(text) {
  String(text).split(/\n\s*\n/).forEach((para, i) => {
    if (i) console.log('')
    wrap(para).forEach((line) => console.log(line))
  })
}

export const br = (n = 1) => {
  for (let i = 0; i < n; i++) {
    console.log("")
  }
}

export const ok = (t) => marked(marks.ok, green, t)
export const warn = (t) => marked(marks.warn, yellow, t)
export const fail = (t) => marked(marks.fail, red, t)
export const note = (t) => marked(marks.note, dim, t, dim)
export const table = (rows) => console.table(rows)

export async function time(name, fn) {
  const t0 = performance.now()
  const result = await fn()
  console.log(dim(name + ' took ') + c(content.timing)((performance.now() - t0).toFixed(1) + 'ms'))
  return result
}

// Set once stdin ends, so later pauses skip instead of waiting forever.
let stdinSpent = false

// Waits for Enter. Works in the pane, where the runner forwards the keystroke.
export function pause(text = 'press enter') {
  if (!interactive || stdinSpent || process.stdin.readableEnded) {
    console.log(pauseMark() + dim(text + ' (skipped)'))
    return Promise.resolve()
  }
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
    let answered = false
    rl.on('close', () => {
      stdinSpent = !answered
      resolve()
    })
    rl.question('\n' + pauseMark() + dim(text + ' '), () => {
      answered = true
      rl.close()
    })
  })
}

// Wipes the screen. In the pane the runner drops everything printed above.
export function clear() {
  if (!color && !inPane) return rule()
  process.stdout.write('\x1b[2J\x1b[3J\x1b[H')
}

// Waits, then starts a clean screen: one page of the walkthrough at a time.
export async function nextPage(text = 'press enter') {
  await pause(text)
  clear()
}

function report(kind, err) {
  const frames = String(err?.stack || err)
    .split('\n')
    .filter((l) => !l.includes('node:internal'))
    .slice(1, 4)
  console.log('')
  console.log(red(bold(kind + ': ')) + red(err?.message ?? String(err)))
  frames.forEach((f) => console.log(dim(f.trim())))
}

process.on('uncaughtException', (e) => {
  report('Error', e)
  process.exit(1)
})
process.on('unhandledRejection', (e) => {
  report('Rejected', e)
  process.exit(1)
})
