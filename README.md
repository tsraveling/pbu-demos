# pbu-demos

Live JavaScript demonstrations for screenshare teaching. Neovim on the left, this output on the right. Save the file and the right pane reruns.

## Run

```
cd ~/repos/pbu-demos
nvm use
npm start
```

A bordered pane lists every demo in `demos/`. Pick one and it runs. Edit the file in your other pane, save, and the output reloads.

Jump straight to one demo and skip the list:

```
npm start 02
npm start closures
```

The argument matches a filename, a filename prefix, or any part of the display name.

## Keys

In the list.

| Key | Action |
|---|---|
| `j` `k` or `↑` `↓` | Move |
| `g` `G` | First or last demo |
| `enter` | Run |
| `q` | Quit |

In a running demo.

| Key | Action |
|---|---|
| `j` `k` or `↑` `↓` | Scroll the output |
| `g` | Top. Stops the follow |
| `G` | Bottom. Starts the follow |
| `enter` | Release a `pause()` or a `nextPage()` |
| `r` | Rerun |
| `q` | Back to the list |
| `ctrl-c` | Quit |

The view follows the last line as the demo prints, so you always see the newest output. Scroll up and the follow stops, which lets you read back while the demo keeps running. Scroll to the bottom again, or press `G`, and the follow starts again. The footer shows `· G follow` only while the follow is off.

When output is taller than the pane the bottom border shows your position, such as `3-22/23`. A `clear()` or `nextPage()` in the demo drops everything above it, so the pane starts over on a fresh page. The pane redraws on terminal resize, so you can change font size mid-session.

## Add a demo

Drop a file into `demos/`. It appears in the list right away. A leading number sets the order and does not show in the title, so `05-promises.js` lists as "promises".

```js
import { title, step, show, ok } from '../pretty.mjs'

title('My concept')
step('First idea')
show('result', 2 + 2)
ok('that worked')
```

TypeScript works too. Node 22.18 and later strip the annotations with no build step and no flag. Use erasable syntax only: type aliases, interfaces, annotations, generics and `as`. Enums, namespaces and parameter properties do not run. See `demos/04-types.ts`.

## pretty.mjs

Structure.

| Call | Output |
|---|---|
| `title(text)` | Cyan rule, bold heading, and the time of the run so the audience sees it reload |
| `step(text)` | Magenta `▶` section marker. Wraps to the pane, with later lines under the first word |
| `rule()` | Divider across the pane |

Values.

| Call | Output |
|---|---|
| `show(label, value)` | `label = value`, full depth, color, and `1_000_000` digit separators. Multi-line values indent under the label |
| `table(rows)` | Box-drawn table. Takes an array of objects |
| `code(fn)` | Prints the function's own source in a `┃` gutter, dedented. Takes a string too, for a hand-written snippet. Type annotations are gone by then, because Node strips them before the file runs, so the listing shows plain JavaScript |

Prose.

| Call | Output |
|---|---|
| `tx(text)` | A paragraph in plain text, wrapped to the pane width and flush with the left edge. A blank line in the string starts a new paragraph. Color helpers inside the string do not break the wrap |

Status lines.

| Call | Output |
|---|---|
| `ok(text)` | Green `✓` |
| `warn(text)` | Yellow `!` |
| `fail(text)` | Red `✗` |
| `note(text)` | Dim `✎` aside |

Every status line wraps to the pane width, and later lines sit under the first word rather than under the marker.


Pacing.

| Call | Output |
|---|---|
| `time(label, fn)` | Runs `fn`, prints the duration, and returns the result. Works with async functions |
| `pause(text)` | Yellow `▌▌` prompt that waits for Enter. Works in the pane, because the runner forwards the keystroke to the demo. Prints `(skipped)` and carries on when nothing can send one, such as a piped run |
| `clear()` | Wipes the screen and starts the page over. A piped run gets a divider rule instead, so the log keeps its content |
| `nextPage(text)` | `pause()` then `clear()`. One page of the walkthrough at a time |

Step through a long demo one screen at a time.

```js
step('Page one')
tx('The problem, in a paragraph.')
table(rows)

await nextPage('enter for the fix')

step('Page two')
ok('and here it is')
```

Colors, for your own strings: `bold` `dim` `red` `green` `yellow` `blue` `magenta` `cyan`. Each takes a string and returns it wrapped.

Uncaught errors and rejections print as one red line plus three stack frames. Node internals are stripped, so a thrown error points at your demo file and nothing else.

## Theme

Every color, border character and marker lives in `theme.js`, under the region tag `app:theme`. High contrast is the default: a yellow border and plain white labels, which survive a projector and a compressed video call. For the muted look:

```
PBU_CONTRAST=low npm start
```

Chrome and content use separate palettes on purpose. The frame is yellow, the demo content keeps cyan titles and magenta steps, so the eye separates the furniture from the lesson.

Demo content caps at 100 columns inside the border, however wide the pane, because full-width rules are harder to read on a shared screen.

## Direct mode

To skip the picker and the border, and watch one file with the whole terminal:

```
node --watch --no-warnings demos/01-grouping.js
```

`--no-warnings` hides Node's experimental watch-mode banner. Watch mode clears the screen on each rerun. Add `--watch-preserve-output` to keep the history.

## Neovim autosave

Reruns the demo as you type, with no `:w`.

```lua
vim.api.nvim_create_autocmd({ 'TextChanged', 'InsertLeave' }, {
  pattern = { '*.js', '*.mjs', '*.ts' },
  command = 'silent! write',
})
```

A half-written line throws a syntax error on screen while you type. Leave autosave off and press `:w` on purpose if that looks sloppy to an audience.

## Files

```
pbu-demos/
  .nvmrc          v22.23.3
  package.json    npm start, npm run check
  run.mjs         picker, watcher, border
  pretty.mjs      output helpers
  theme.js        colors, border, markers
  README.md
  demos/          one file per concept
```

`npm run check` renders one frame to stdout without taking over the terminal. It takes the same demo argument as `npm start`. Use it after editing `run.mjs` or `theme.js`.

Node 22.23.3 or later is required, for TypeScript demos and for `Object.groupBy`, `Array.fromAsync` and `Promise.withResolvers`.
