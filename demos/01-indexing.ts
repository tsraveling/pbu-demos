import { faker } from '@faker-js/faker'
import { br, code, fail, nextPage, note, ok, pause, rule, show, step, table, title, tx, warn } from '../pretty.mjs'
import { shuffle } from '../util/util.js'

// SECTION: Data

const colors = ['red', 'blue', 'orange', 'purple', 'black', 'green', 'yellow', 'fuschia'] as const
const genders = ['m', 'f', 'nb'] as const

type Color = (typeof colors)[number]
type Gender = (typeof genders)[number]

type Person = {
  firstName: string
  lastName: string
  age: number
  gender: Gender
  favoriteColor: Color
}

// fixed seed
faker.seed(1312)

const data: Person[] = faker.helpers.multiple(
  (): Person => {
    const gender = faker.helpers.weightedArrayElement<Gender>([
      { value: 'm', weight: 48 },
      { value: 'f', weight: 48 },
      { value: 'nb', weight: 4 },
    ])
    return {
      // nb names are drawn from either set
      firstName: faker.person.firstName(
        gender === 'nb' ? undefined : gender === 'm' ? 'male' : 'female',
      ),
      lastName: faker.person.lastName(),
      age: faker.number.int({ min: 2, max: 80 }),
      gender,
      favoriteColor: faker.helpers.arrayElement(colors),
    }
  },
  { count: 1000 },
)

// the needle for every search in this demo
const johnny: Person = {
  firstName: 'Johnny',
  lastName: 'Cash',
  gender: 'm',
  favoriteColor: 'black',
  age: 2026 - 1932,
}

data.push(johnny)

// SECTION: Tools

let work: number = 0
const doWork = () => work++
const resetWork = () => (work = 0)

// -1, 0 or 1, by last name then first name
const byName = (a: Person, b: Person) => {
  if (a.lastName !== b.lastName) return a.lastName < b.lastName ? -1 : 1
  if (a.firstName !== b.firstName) return a.firstName < b.firstName ? -1 : 1
  return 0
}

// position of the first row that is not before the target
// textbooks call this a lower bound search
// pass `watch` to narrate each halving
const findBoundary = <T>(
  rows: T[],
  isBefore: (row: T) => boolean,
  watch?: (row: T, at: number, below: boolean, done: boolean) => void,
) => {
  let low = 0
  let high = rows.length
  while (low < high) {
    doWork()
    const mid = Math.floor((low + high) / 2)
    const below = isBefore(rows[mid])
    const nextLow = below ? mid + 1 : low
    const nextHigh = below ? high : mid
    watch?.(rows[mid], mid, below, nextLow === nextHigh)
    low = nextLow
    high = nextHigh
  }
  return low
}

type AgeEntry = { age: number; person: Person }

// built in chapter 5
let ageIndex: AgeEntry[] = []

const buildAgeIndex = () => {
  ageIndex = data.map((person) => ({ age: person.age, person }))
  ageIndex.sort((a, b) => a.age - b.age)
}

const skipTo = 1

// SECTION: I. The Data

if (skipTo <= 1) {
  title('Chapter 1: The Data')

  step('Data')
  note("Here are the first 20 rows out of 1000:")
  const slice = data.slice(0, 20)
  table(slice)

  step("What's the problem?")
  await pause("How do we find somebody in this blob?")
  ok("Let's find out!")

  rule()
  await nextPage("enter to try scanning")
}

// SECTION: II. Scanning

if (skipTo <= 2) {
  title("Chapter 2: Scanning")

  step("Work")

  tx("This is how we will track work done:")
  br()
  show("Work tracker:", doWork)
  resetWork()
  show("Work at start:", work)
  await pause("Let's add somebody we can find in the future.")
  br(2)

  show("New person:", johnny)

  step("We add him to the data ...")

  show("Rows now:", data.length)

  tx("And now we can use `shuffle` to shuffle the list ...")
  shuffle(data)
  ok("Shuffled!")


  await pause("So let's scan and see how it goes.")

  const findJohnny = (showFailures = true) => {
    for (let i = 0; i < data.length; i++) {
      let person = data[i]
      doWork()
      if (person.firstName == "Johnny" && person.lastName == "Cash") {
        ok("Found him at index " + i + "!")
        break
      } else {
        if (showFailures)
          fail(`No Johnny at ${i} (it was ${person.firstName + ' ' + person.lastName})`)
      }
    }
    note("That took " + work + " work.")
  }
  findJohnny()

  step("Repetition")
  await pause("Let's try that 10 more times.")
  br(2)

  let workSum = 0
  for (let i = 0; i < 10; i++) {
    step("Find Johnny, run " + (i + 1))
    shuffle(data)
    ok("Shuffled the data ...")
    resetWork()
    ok("Reset work ....")
    findJohnny(false)
    workSum += work
  }
  rule()
  ok("The average work per scan, at 1001 rows, was " + (workSum / 10) + ".")
  await nextPage("Surely there's a better way ...")
}

// SECTION: III. Sort First

if (skipTo <= 3) {
  title("Chapter 3: Sort First")

  step("Pick a column")
  tx("We are going to pick a sort column. How about last name?")
  note("Plenty of repeat last names in 1001 rows, so ties break on first name.")
  code(byName)
  br()
  show("Cash vs Abbott:", byName(johnny, { ...johnny, lastName: 'Abbott' }))
  show("Cash vs Young:", byName(johnny, { ...johnny, lastName: 'Young' }))

  await pause("Now sort the whole thing.")
  br(2)

  step("Insertion sort")
  tx("Walk the list. Hold each row, slide every bigger row to the right, then drop the held row into the gap.")

  const MOVES_SHOWN = 20
  let moves = 0

  resetWork()
  for (let i = 1; i < data.length; i++) {
    const held = data[i]
    let j = i - 1
    while (j >= 0) {
      doWork()
      if (byName(data[j], held) <= 0) break
      const bumped = data[j]
      data[j + 1] = bumped
      j--
      moves++
      if (moves <= MOVES_SHOWN)
        note(`${bumped.lastName} slides right, ${held.lastName} wants the slot`)
      if (moves === MOVES_SHOWN)
        warn("Hiding the rest so my computer doesn't catch on fire ...")
    }
    data[j + 1] = held
  }

  rule()
  pause("How'd we do?")
  ok("Sorted.")
  show("Rows:", data.length)
  show("Moves:", moves)
  show("Comparisons:", work)

  step("The data, in order")
  table(data.slice(0, 20))

  await pause("So how does this help us? Anybody want to take a guess?")
  await nextPage("enter to find out ...")
}

// Chapters past this point read sorted rows, even when skipTo jumps over the sort.
if (skipTo > 3) data.sort(byName)

// SECTION: IV. Binary Search

if (skipTo <= 4) {
  title("Chapter 4: Binary Search")

  step("The target")
  tx("The list is in order, so every row we look at tells us which half to throw away.")
  show("Looking for:", johnny)

  resetWork()
  show("Work at start:", work)
  await pause("One row at a time.")
  br(2)

  // the first two iterations get the long form, the rest get one line each
  const SHOWN_IN_FULL = 2

  let low = 0
  let high = data.length - 1
  let found = -1
  let iteration = 0

  while (low <= high) {
    iteration++
    const mid = Math.floor((low + high) / 2)
    const person = data[mid]
    const fullName = person.firstName + ' ' + person.lastName
    const full = iteration <= SHOWN_IN_FULL
    doWork()

    if (full) {
      ok("Iteration " + iteration)
      show("Window:", { low, mid, high, rowsLeft: high - low + 1 })
      show("Middle element:", person)
    }

    const direction = byName(person, johnny)
    if (direction === 0) {
      if (!full) ok(`Checking ${mid}. It's ${fullName}. That's him!`)
      found = mid
      break
    }

    const johnnyIsHigher = direction < 0
    if (full)
      fail(
        johnnyIsHigher
          ? `${person.lastName} sorts before Cash. Drop the left half.`
          : `${person.lastName} sorts after Cash. Drop the right half.`,
      )
    else fail(`Checking ${mid}. It's ${fullName}. Johnny is ${johnnyIsHigher ? 'higher' : 'lower'}!`)

    if (johnnyIsHigher) low = mid + 1
    else high = mid - 1

    if (iteration === 1) await pause("Is it Johnny?")
    if (iteration === 2) await pause("Still no. Half the rows are already gone.")
    if (full) br()
  }

  rule()
  if (found < 0) fail("Not found.")
  else ok("Found him at index " + found + ".")
  show("Iterations:", iteration)
  show("Work:", work)
  note("A scan takes anywhere up to n, where n is the total number of rows.")
  note("This is log(n); if we double the rows, work += 1.")

  await nextPage("but what if we want to find something else?")
}

// SECTION: V. Secondary Indexes

const RETIREMENT_AGE = 65

if (skipTo <= 5) {
  title("Chapter 5: Secondary Indexes")

  step("A different question")
  tx("How many of our population is above retirement age?")
  show("Retirement age:", RETIREMENT_AGE)
  await pause("The rows are sorted by name. Does that help us here?")
  br(2)

  step("Scan")
  resetWork()
  let retired = 0
  for (const person of data) {
    doWork()
    if (person.age >= RETIREMENT_AGE) retired++
  }
  ok("Counted " + retired + " people at " + RETIREMENT_AGE + " or over.")
  show("Work:", work)
  note("Name order says nothing about age, so we are back to reading every row.")

  await pause("One array holds one order. So we build a second one.")
  br(2)

  step("The index")
  br()
  tx("We're going to build an index by making a new array that just has the age, and the index of that record in the primary data array.")
  code(buildAgeIndex)
  br()
  buildAgeIndex()
  ok("Built the age index.")
  show("Entries:", ageIndex.length)
  table(
    ageIndex
      .slice(0, 10)
      .map(({ age, person }) => ({ age, person: '* ' + person.firstName + ' ' + person.lastName })),
  )
  note("Our entry holds a pointer to the row, allowing immediate access. Postgres uses a binary page storage approach that's out of scope for us here, but makes lookup very fast at scale. InnoDB stores the primary key instead, and pays a second binary search to reach the row.")

  await pause("How can we use binary search with our new index?")
  br(2)

  step("Searching the index")
  tx("Chapter 4 asked a yes or no question: is this the row? A range needs a different answer. This is the same halving, but it returns a boundary instead of a hit: the first entry that is not below the target. Everything past that point qualifies, so the count is subtraction.")
  note("Chapter 6 calls the same function. The slot a new row drops into is the same boundary. Textbooks call this a lower bound search.")
  code(findBoundary)
  await pause("Okay, let's do it")
  br(2)
  resetWork()
  const first = findBoundary(
    ageIndex,
    (entry) => entry.age < RETIREMENT_AGE,
    (entry, at, below, done) => {
      const who = `Checking ${at}. It's ${entry.person.firstName} ${entry.person.lastName}, age ${entry.age}.`
      if (done && below) ok(`${who} Under ${RETIREMENT_AGE}, so the next row up is the boundary!`)
      else if (done) ok(`${who} ${RETIREMENT_AGE} or over, and nothing below it is. Boundary!`)
      else if (below) fail(`${who} Under ${RETIREMENT_AGE}, so check higher half.`)
      else note(`${who} age is correct, but maybe not the first record that is. Check lower half.`)
    },
  )

  show("First retired entry:", { position: first, age: ageIndex[first].age })
  show("That row:", ageIndex[first].person)
  note("This whole search happened only on the index, and we can get a count without ever checking the main table. If we want to retrieve the boundary record like this, we have to access the main table, which InnoDB would have used a binary search on PK to achieve.")
  show("People 65 or older:", ageIndex.length - first)
  show("Work:", work)
  rule()
  ok("1001 work became " + work + ". Everything after that position is retired, so there is nothing left to count.")

  await nextPage("let's look at the costs")
}

if (skipTo > 5) buildAgeIndex()

// SECTION: VI. The Cost of Indexing

if (skipTo <= 6) {
  title("Chapter 6: The Cost of Indexing")

  const june: Person = {
    firstName: 'June',
    lastName: 'Carter',
    gender: 'f',
    favoriteColor: 'yellow',
    age: 97,
  }

  step("A new row")
  show("New person:", june)
  br()
  tx("Indexing makes lookups cheap. What's the catch?")
  br()
  tx("We now have to add June to *two* structures, and in an ordered way. No more simple `push(june)`!")
  await pause("Ok ...")
  br(2)

  step("Slot in the main table")
  resetWork()
  tx("In order to insert June into our sorted people database, we have to first find the boundary where she will live.")
  const nameSlot = findBoundary(data, (person) => byName(person, june) < 0)
  ok("Did a binary search on the data; work expended: " + work)
  show("Slot:", nameSlot)
  const nameWork = work

  const window = Math.max(0, nameSlot - 2)
  table(data.slice(window, nameSlot + 5).map((person, i) => ({ row: window + i, ...person })))
  note("This is that section of data. June will be inserted above row " + nameSlot + ".")

  data.splice(nameSlot, 0, june)
  await pause("June is in place. The data is now ...")
  table(data.slice(window, nameSlot + 5).map((person, i) => ({ row: window + i, ...person })))

  await pause("That is one index. We have two.")
  br(2)

  step("Slot in the age index")
  resetWork()
  const ageSlot = findBoundary(ageIndex, (entry) => entry.age < june.age)
  show("Slot:", ageSlot)
  show("Work:", work)
  const ageWork = work

  ageIndex.splice(ageSlot, 0, { age: june.age, person: june })
  ok("Inserted. Entries: " + ageIndex.length)
  note("At 97 she is older than anybody else, so she lands at the end.")

  rule()
  step("The bill")
  show("Writes requested:", 1)
  show("Searches performed:", 2)
  show("Total search work:", nameWork + ageWork)
  br()
  tx("One write, two searches. Add a third index and every write costs three. That is the trade: reads get cheap, writes get expensive, and the cost grows with the number of indexes, not with the number of rows.")
  br()
  warn("A JS array also shifts every later element on a splice. A SQL engine does not.")
  note("Real indexes are B-trees. An insert rewrites one page and splits it when full. The search is the same log n. The shifting is not.")

  await nextPage("enter for a different shape")
}

// SECTION: VII. The Dynamo Approach

if (skipTo <= 7) {
  title("Chapter 7: The Dynamo Approach")

  tx("Dynamo gives you one index per table: a partition key, then a sort key inside that partition. There is no second sort column to add later. So you put the question into the key itself.")

  type Item = { pk: string; sk: string; person: Person }

  // fixed width, so a text sort is also a number sort
  const pad = (age: number) => String(age).padStart(3, '0')

  const itemsFor = (person: Person): Item[] => [
    {
      pk: 'PEOPLE',
      sk: `#NAME#${person.lastName.toUpperCase()}#${person.firstName.toUpperCase()}`,
      person,
    },
    {
      pk: 'PEOPLE',
      sk: `#AGE#${pad(person.age)}#${person.lastName.toUpperCase()}`,
      person
    },
  ]

  step("One row becomes two items")
  code(itemsFor)
  br()
  table(itemsFor(johnny).map(({ pk, sk }) => ({ pk, sk })))
  note("Same person, two keys. The prefix says which question the key answers.")

  await pause("Now write every row that way and sort once.")
  br(2)

  step("The table")
  const items = data.flatMap(itemsFor).sort((a, b) => (a.sk < b.sk ? -1 : a.sk > b.sk ? 1 : 0))
  ok("Built " + items.length + " items from " + data.length + " rows.")
  table(items.slice(0, 10).map(({ pk, sk }) => ({ pk, sk })))
  note("The first ten. Age keys, youngest first.")
  br()
  table(items.slice(-10).map(({ pk, sk }) => ({ pk, sk })))
  note("The last ten. Name keys, end of the alphabet. Two shapes in one sorted keyspace, kept apart by the prefix.")

  await pause("Sow how do we query this shape?")
  br(2)
  step("Query by prefix")
  tx("A query is a binary search for the prefix, then a walk until the prefix stops matching. Both questions hit the same index.")
  br()
  const beginsWith = (prefix: string) => {
    resetWork()
    const start = findBoundary(items, (item) => item.sk < prefix)
    const hits: Item[] = []
    for (let i = start; i < items.length && items[i].sk.startsWith(prefix); i++) {
      doWork()
      hits.push(items[i])
    }
    return hits
  }

  const byLastName = beginsWith('#NAME#CASH#')
  show("Query:", '#NAME#CASH#')
  show("Hits:", byLastName.map((item) => item.person))
  show("Work:", work)

  br()
  const byAge = beginsWith('#AGE#' + pad(johnny.age))
  show("Query:", '#AGE#' + pad(johnny.age))
  show("Hits:", byAge.length)
  show("Work:", work)

  rule()
  tx("Everybody at retirement age or over is the same search with a range end instead of a prefix: start at #AGE#065 and read to the end of the partition.")

  step("So what did that buy us?")
  tx("Not the walk. A SQL index does the same halving and the same read forward. What changed is that both questions live in one sorted keyspace, so items of different shapes end up next to each other.")
  note("Put a person and their photos under the same partition key and one query returns both, contiguous, from one node. That is a join, paid once at write time instead of every read.")
  note("The bill is the same as chapter 6. A second access pattern costs a second write.")
  warn("One partition for a whole table is a demo, not a design.")
  br()
  await pause("Any questions?")
  br(2)
  rule()
  br()
  ok("Handing off to Rafa for a proper look at Dynamo and single table design!")
}
