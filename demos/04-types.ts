import { title, step, show, ok, note } from '../pretty.mjs'

title('Types vanish at runtime')

type Role = 'eng' | 'design'

interface Person {
  name: string
  role: Role
  years: number
}

step('Annotations describe, they do not check')
const ada: Person = { name: 'Ada', role: 'eng', years: 12 }
show('ada', ada)
note('node strips the types and runs the plain JavaScript')

step('A generic keeps the element type')
function first<T>(items: T[]): T | undefined {
  return items[0]
}
show('first([3, 2, 1])', first([3, 2, 1]))
show('first(["a", "b"])', first(['a', 'b']))
ok('one function, both types')

step('What the runtime actually sees')
show('typeof ada', typeof ada)
show('keys', Object.keys(ada))
note('no Role, no Person, nothing left of the annotations')
