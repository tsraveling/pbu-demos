// @region app:theme -- COLORS AND BORDER STYLE
// High contrast is the default, for projectors and compressed video calls.
// Set PBU_CONTRAST=low for the muted look.

const high = process.env.PBU_CONTRAST !== 'low'

const paint = (code) => (s) => `\x1b[${code}m${s}\x1b[0m`

const FG = {
  reset: 0,
  bold: 1,
  faint: 2,
  red: 31,
  green: 32,
  yellow: 33,
  blue: 34,
  magenta: 35,
  cyan: 36,
  white: 97,
  gray: 90,
}

// Chrome: the frame around the demo. One accent color, so it reads as furniture.
export const chrome = {
  border: paint(high ? FG.yellow : FG.faint),
  heading: paint(high ? FG.bold : FG.bold),
  hint: paint(high ? FG.white : FG.faint),
  cursor: paint(high ? FG.yellow : FG.cyan),
  selected: paint(FG.bold),
  idle: paint(high ? FG.white : FG.faint),
  overflow: paint(high ? FG.yellow : FG.faint),
}

// Content: what a demo prints. Different colors, so the eye separates it from chrome.
export const content = {
  title: paint(FG.cyan),
  step: paint(FG.magenta),
  label: paint(high ? FG.white : FG.faint),
  aside: paint(high ? FG.white : FG.faint),
  ok: paint(FG.green),
  warn: paint(FG.yellow),
  fail: paint(FG.red),
  timing: paint(FG.yellow),
  pause: paint(FG.yellow),
  bold: paint(FG.bold),
  code: paint(high ? FG.cyan : FG.faint),
}

export const status = {
  running: paint(high ? FG.yellow : FG.faint),
  ok: paint(FG.green),
  error: paint(FG.red),
}

export const box = {
  topLeft: '┌',
  topRight: '┐',
  bottomLeft: '└',
  bottomRight: '┘',
  horizontal: '─',
  vertical: '│',
}

export const marks = {
  step: '▶ ',
  cursor: '❯ ',
  ok: '✓ ',
  warn: '! ',
  fail: '✗ ',
  note: '✎ ',
  pause: '▌▌ ',
  codeBar: '┃ ',
  titleRule: '━',
  dividerRule: '─',
  ellipsis: '…',
}

// Demo content never stretches past this, however wide the pane.
export const MAX_CONTENT_WIDTH = 100

export const contrast = high ? 'high' : 'low'
