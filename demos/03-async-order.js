import { title, step, show, note, time, ok } from '../pretty.mjs'

title('What runs first')

step('The event loop queue')
const order = []
order.push('1 sync')
setTimeout(() => order.push('4 timeout'), 0)
Promise.resolve().then(() => order.push('3 microtask'))
order.push('2 sync')

await new Promise((r) => setTimeout(r, 10))
show('order', order)
note('promises jump ahead of timers')

step('Serial costs more than parallel')
const work = (ms) => new Promise((r) => setTimeout(r, ms))

await time('serial', async () => {
  await work(60)
  await work(60)
})

await time('parallel', async () => {
  await Promise.all([work(60), work(60)])
})

ok('same work, half the wall clock')
