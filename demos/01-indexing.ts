import { faker } from '@faker-js/faker'
import { br, fail, nextPage, note, ok, pause, rule, show, step, table, title, tx } from '../pretty.mjs'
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

const skipTo = 2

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

  // This will let us track work
  let work: number = 0
  const doWork = () => work++ // This checks work

  tx("This is how we will track work done:")
  br()
  show("Work tracker:", doWork)
  show("Work at start:", work)
  await pause("Let's add somebody we can find in the future.")
  br(2)

  const specificPerson: Person = {
    firstName: "Johnny",
    lastName: "Cash",
    gender: "m",
    favoriteColor: "black",
    age: 2026 - 1932
  }
  show("New person:", specificPerson)

  step("We add it to the data ...")

  data.push(specificPerson)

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
    work = 0
    ok("Reset work ....")
    findJohnny(false)
    workSum += work
  }
  rule()
  ok("The average work per scan, at 1001 rows, was " + (workSum / 10) + ".")
  await nextPage("Surely there's a better way ...")
}

// SECTION: III. Sort First
