// @region app:runner -- PICKER, WATCHER AND FRAME
// Demo picker and live runner. Draws every frame inside a padded border.
import { spawn } from 'node:child_process'
import { readdirSync, watch } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chrome, content, status, box, marks, MAX_CONTENT_WIDTH } from './theme.js'

const root = dirname(fileURLToPath(import.meta.url))
const demoDir = join(root, 'demos')
const out = process.stdout

const ESC = {
  clear: '\x1b[2J\x1b[3J\x1b[H',
  hideCursor: '\x1b[?25l',
  showCursor: '\x1b[?25h',
  enterAlt: '\x1b[?1049h',
  exitAlt: '\x1b[?1049l',
}

const ANSI = /\x1b\[[0-9;]*m/g
const visible = (s) => s.replace(ANSI, '').length

// Cuts a string to `max` visible characters, keeping color codes intact.
function clip(s, max) {
  if (visible(s) <= max) return s
  let kept = ''
  let count = 0
  let i = 0
  while (i < s.length && count < max) {
    const code = s.slice(i).match(/^\x1b\[[0-9;]*m/)
    if (code) {
      kept += code[0]
      i += code[0].length
      continue
    }
    kept += s[i]
    count++
    i++
  }
  return kept + '\x1b[0m' + chrome.overflow(marks.ellipsis)
}

const size = () => ({
  cols: Math.max(48, out.columns || 80),
  rows: Math.max(12, out.rows || 24),
})

const demoWidth = () => Math.min(size().cols - 4, MAX_CONTENT_WIDTH)

// Renders body lines inside a border with one space of padding on every side.
function frame(body, { heading = '', keys = '', offset = 0 } = {}) {
  const { cols, rows } = size()
  const inner = cols - 4
  const capacity = rows - 4
  const start = Math.max(0, Math.min(offset, Math.max(0, body.length - capacity)))
  const shown = body.slice(start, start + capacity)

  const edge = (left, right, label) => {
    const text = label ? ` ${label} ` : ''
    const fill = cols - 2 - visible(text) - 1
    const bar = box.horizontal.repeat(Math.max(0, fill))
    return chrome.border(left + box.horizontal) + text + chrome.border(bar + right)
  }

  const blank = chrome.border(box.vertical) + ' '.repeat(cols - 2) + chrome.border(box.vertical)
  const scrolled = body.length > capacity
    ? chrome.overflow(` ${start + 1}-${start + shown.length}/${body.length}`)
    : ''

  const rendered = [edge(box.topLeft, box.topRight, heading), blank]
  for (let i = 0; i < capacity; i++) {
    const line = clip(shown[i] ?? '', inner)
    const pad = ' '.repeat(Math.max(0, inner - visible(line)))
    rendered.push(chrome.border(box.vertical) + ' ' + line + pad + ' ' + chrome.border(box.vertical))
  }
  rendered.push(blank, edge(box.bottomLeft, box.bottomRight, keys + scrolled))
  return rendered.join('\n')
}

const prettyName = (file) =>
  file.replace(/\.(m?js|ts)$/, '').replace(/^\d+[-_]/, '').replace(/[-_]/g, ' ')

function listDemos() {
  try {
    return readdirSync(demoDir).filter((f) => /\.(m?js|ts)$/.test(f)).sort()
  } catch {
    return []
  }
}

// Matches a command line argument against a filename or its display name.
function findDemo(demos, query) {
  if (!query) return null
  const q = String(query).toLowerCase()
  return (
    demos.find((f) => f.toLowerCase() === q) ??
    demos.find((f) => f.toLowerCase().startsWith(q)) ??
    demos.find((f) => prettyName(f).toLowerCase().includes(q)) ??
    null
  )
}

// @region app:picker -- DEMO LIST
function drawPicker(demos, cursor) {
  const body = ['']
  if (demos.length === 0) {
    body.push(status.error('  no demos found in demos/'))
    body.push('')
    body.push(chrome.idle('  add a .js or .ts file there and it appears here'))
  }
  demos.forEach((file, i) => {
    const label = prettyName(file)
    body.push(
      i === cursor
        ? chrome.cursor('  ' + marks.cursor) + chrome.selected(label)
        : '    ' + chrome.idle(label),
    )
  })
  out.write(ESC.clear + frame(body, {
    heading: chrome.heading('PBU demos'),
    keys: chrome.hint('j/k or ↑/↓ move · enter run · q quit'),
  }))
}

// @region app:child -- SPAWN AND WATCH
function drawRun(file, lines, state, offset, follow) {
  const keys = 'j/k scroll · enter continue · r rerun · q list'
  out.write(ESC.clear + frame(lines, {
    heading: chrome.heading(prettyName(file)) + '  ' + state,
    keys: chrome.hint(keys) + (follow ? '' : chrome.overflow(' · G follow')),
    offset,
  }))
}

function runDemo(file, onFrame) {
  const child = spawn(process.execPath, ['--no-warnings', join(demoDir, file)], {
    env: { ...process.env, FORCE_COLOR: '1', DEMO_WIDTH: String(demoWidth()), PBU_PANE: '1' },
    stdio: ['pipe', 'pipe', 'pipe'],
  })
  let buffer = ''
  // A demo that clears the screen starts the pane over, so only the new page shows.
  const SCREEN_CLEAR = /[\s\S]*\x1b\[2J(?:\x1b\[[0-9;]*[HJ])*/
  const push = (chunk) => {
    buffer = (buffer + chunk).replace(SCREEN_CLEAR, '')
    onFrame(buffer.split('\n'), status.running('running'))
  }
  child.stdout.on('data', (d) => push(d.toString()))
  child.stderr.on('data', (d) => push(d.toString()))
  child.on('exit', (code) => {
    onFrame(buffer.split('\n'), code === 0 ? status.ok('ok') : status.error('exit ' + code))
  })
  child.on('error', (err) => {
    buffer += '\n' + err.message
    onFrame(buffer.split('\n'), status.error('failed'))
  })
  return child
}

// Splits one stdin chunk into separate keys, so held keys do not merge.
function parseKeys(chunk) {
  const keys = []
  let i = 0
  while (i < chunk.length) {
    if (chunk[i] === '\x1b' && chunk[i + 1] === '[') {
      keys.push(chunk.slice(i, i + 3))
      i += 3
    } else {
      keys.push(chunk[i])
      i += 1
    }
  }
  return keys
}

// @region app:main -- STATE AND KEYS
function main() {
  if (!process.stdin.isTTY) {
    console.error('pbu: npm start needs a terminal. Use `npm run check` for a one-shot render.')
    process.exit(1)
  }
  let demos = listDemos()
  let cursor = 0
  let selected = findDemo(demos, process.argv[2])
  let child = null
  let lines = []
  let state = ''
  let offset = 0
  let follow = true
  let timer = null

  // Lines visible inside the frame, and the offset that shows the last of them.
  const page = () => Math.max(1, size().rows - 4)
  const maxOffset = () => Math.max(0, lines.length - page())

  const render = () => {
    if (selected) {
      if (follow) offset = maxOffset()
      drawRun(selected, lines, state, offset, follow)
    } else drawPicker(demos, cursor)
  }

  const start = () => {
    if (child) child.kill()
    lines = []
    offset = 0
    follow = true
    state = status.running('starting')
    child = runDemo(selected, (l, s) => {
      lines = l
      state = s
      render()
    })
  }

  const schedule = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      demos = listDemos()
      cursor = Math.min(cursor, Math.max(0, demos.length - 1))
      if (selected) start()
      else render()
    }, 120)
  }

  const quit = () => {
    if (child) child.kill()
    out.write(ESC.showCursor + ESC.exitAlt)
    if (process.stdin.isTTY) process.stdin.setRawMode(false)
    process.exit(0)
  }

  const toList = () => {
    if (child) child.kill()
    child = null
    selected = null
    offset = 0
    follow = true
    render()
  }

  out.write(ESC.enterAlt + ESC.hideCursor)
  if (selected) start()
  else render()

  watch(demoDir, schedule)
  watch(join(root, 'pretty.mjs'), schedule)
  watch(join(root, 'theme.js'), schedule)
  out.on('resize', render)

  process.stdin.setRawMode(true)
  process.stdin.resume()
  process.stdin.on('data', (data) => {
    for (const key of parseKeys(data.toString())) {
      if (handleKey(key) === 'handled') return
    }
    render()
  })

  // Returns 'handled' when the key already redrew or left this screen.
  function handleKey(key) {
    if (key === '\x03') return quit()

    if (selected) {
      // Scrolling away from the last line stops the follow; reaching it again starts it.
      if (key === 'j' || key === '\x1b[B') {
        offset = Math.min(offset + 1, maxOffset())
        follow = offset >= maxOffset()
      } else if (key === 'k' || key === '\x1b[A') {
        offset = Math.max(0, offset - 1)
        follow = false
      } else if (key === 'G') { offset = maxOffset(); follow = true }
      else if (key === 'g') { offset = 0; follow = false }
      else if (key === 'r') { start(); return 'handled' }
      else if (key === 'q' || key === '\x1b') { toList(); return 'handled' }
      else if ((key === '\r' || key === '\n') && child?.stdin?.writable) child.stdin.write('\n')
      return
    }

    if (key === 'q') return quit()
    if (key === 'j' || key === '\x1b[B') cursor = Math.min(cursor + 1, demos.length - 1)
    if (key === 'k' || key === '\x1b[A') cursor = Math.max(cursor - 1, 0)
    if (key === 'g') cursor = 0
    if (key === 'G') cursor = demos.length - 1
    if ((key === '\r' || key === '\n') && demos.length) {
      selected = demos[cursor]
      start()
      return 'handled'
    }
  }
}

// Renders one frame to stdout without raw mode, to check the layout.
function selftest() {
  const demos = listDemos()
  const list = demos.map((f, i) =>
    i === 0
      ? chrome.cursor('  ' + marks.cursor) + chrome.selected(prettyName(f))
      : '    ' + chrome.idle(prettyName(f)),
  )
  console.log(frame(['', ...list], {
    heading: chrome.heading('PBU demos'),
    keys: chrome.hint('j/k or ↑/↓ move · enter run · q quit'),
  }))
  const target = findDemo(demos, process.argv[3]) ?? demos[0]
  if (!target) return
  let last = null
  const child = runDemo(target, (lines, state) => {
    last = frame(lines, {
      heading: chrome.heading(prettyName(target)) + '  ' + state,
      keys: chrome.hint('j/k scroll · enter continue · r rerun · q list'),
      offset: lines.length,
    })
  })
  child.stdin.end()
  child.on('exit', () => {
    console.log(last)
    process.exit(0)
  })
}

if (process.argv.includes('--selftest')) selftest()
else main()
