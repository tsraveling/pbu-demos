import { title, step, show, ok, note, time, table, rule } from '../pretty.mjs'

title('Grouping an array')

step('Source data')
const people = [
  { name: 'Ada', role: 'eng', years: 12 },
  { name: 'Grace', role: 'eng', years: 30 },
  { name: 'Mary', role: 'design', years: 7 },
]
table(people)

step('Group by role')
const byRole = people.reduce((acc, p) => {
  ;(acc[p.role] ??= []).push(p.name)
  return acc
}, {})
show('byRole', byRole)
ok('logical assignment keeps it to one line')

step('Timing')
const total = await time('sum to 1e6', () => {
  let n = 0
  for (let i = 0; i < 1e6; i++) n += i
  return n
})
show('total', total)

rule()
note('edit this file and save to rerun')
