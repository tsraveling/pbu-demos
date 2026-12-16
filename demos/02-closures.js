import { title, step, show, ok, warn, note } from '../pretty.mjs'

title('Closures hold a reference, not a copy')

step('A counter keeps its own state')
function makeCounter() {
  let count = 0
  return () => ++count
}
const tally = makeCounter()
const other = makeCounter()
show('tally()', [tally(), tally(), tally()])
show('other()', other())
ok('each call to makeCounter makes a fresh count')

step('var in a loop shares one binding')
const withVar = []
for (var i = 0; i < 3; i++) withVar.push(() => i)
show('withVar', withVar.map((f) => f()))
warn('all three see the final i')

step('let makes a binding per turn')
const withLet = []
for (let j = 0; j < 3; j++) withLet.push(() => j)
show('withLet', withLet.map((f) => f()))
ok('each closure captured its own j')

note('change var to let above and save')
