export type Species = "trex" | "brontosaurus" | "triceratops"

export type EvolutionStage =
  | "egg"
  | "baby_1"
  | "baby_2"
  | "stage_1"
  | "stage_2"
  | "stage_3"
  | "stage_4"

export type BranchStage = "stage_1" | "stage_2" | "stage_3" | "stage_4"

export type FoodCategory = "meat" | "veggie" | "fruit" | "pasta" | "neutral"

export type DietHistory = Record<FoodCategory, number>

export type DeathCause = "neglect" | "age"

export type DeathOutcome = "angel" | "demon"

export const MAX_LIFESPAN_DAYS = 30
export const AFTERLIFE_DAYS = 2
export const DIET_WINDOW_END_DAY = 2
export const CARE_SCORE_THRESHOLD = 150

export const STAGE_SCHEDULE: readonly {
  stage: EvolutionStage
  start: number
  end: number
}[] = [
  { stage: "egg", start: 0, end: 0 },
  { stage: "baby_1", start: 1, end: 7 },
  { stage: "baby_2", start: 8, end: 14 },
  { stage: "stage_1", start: 15, end: 18 },
  { stage: "stage_2", start: 19, end: 22 },
  { stage: "stage_3", start: 23, end: 26 },
  { stage: "stage_4", start: 27, end: 30 },
]

export const FOOD_CATEGORY: Record<string, FoodCategory> = {
  hamburger: "meat",
  chickenLeg: "meat",
  carrot: "veggie",
  apple: "fruit",
  noodle: "pasta",
  iceCream: "neutral",
  water: "neutral",
}

const DISCIPLINE_ORDER = ["F", "E", "D", "C", "B", "B+", "A", "A+"]

export const emptyDietHistory = (): DietHistory => ({
  meat: 0,
  veggie: 0,
  fruit: 0,
  pasta: 0,
  neutral: 0,
})

export const dietHistoryOf = (counts: Partial<DietHistory>): DietHistory => ({
  ...emptyDietHistory(),
  ...counts,
})

const DAY_MS = 1000 * 60 * 60 * 24

export const getDaysAlive = (birthDate: Date | string | null): number => {
  if (!birthDate) return 0
  const start = new Date(birthDate)
  start.setHours(0, 0, 0, 0)
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  return Math.max(0, Math.floor((now.getTime() - start.getTime()) / DAY_MS))
}

export const getStageForAge = (daysAlive: number): EvolutionStage => {
  if (daysAlive <= 0) return "egg"
  const entry = STAGE_SCHEDULE.find(
    ({ start, end }) => daysAlive >= start && daysAlive <= end,
  )
  return entry?.stage ?? "stage_4"
}

export const isMaxAge = (daysAlive: number): boolean =>
  daysAlive >= MAX_LIFESPAN_DAYS + 1

export const isBranchStage = (stage: EvolutionStage): stage is BranchStage =>
  stage === "stage_1" ||
  stage === "stage_2" ||
  stage === "stage_3" ||
  stage === "stage_4"

const categoryToSpecies = (category: FoodCategory): Species => {
  switch (category) {
    case "meat":
      return "trex"
    case "veggie":
    case "fruit":
      return "brontosaurus"
    default:
      return "triceratops"
  }
}

export const getSpeciesFromDiet = (
  history: DietHistory,
  firstCategory: FoodCategory | null | undefined,
): Species => {
  const scores: Record<Species, number> = {
    trex: history.meat,
    brontosaurus: history.veggie + history.fruit,
    triceratops: history.pasta,
  }

  const max = Math.max(scores.trex, scores.brontosaurus, scores.triceratops)
  if (max === 0) return "triceratops"

  const tied = (Object.keys(scores) as Species[]).filter(
    (species) => scores[species] === max,
  )
  if (tied.length === 1) return tied[0]

  if (firstCategory) {
    const firstSpecies = categoryToSpecies(firstCategory)
    if (tied.includes(firstSpecies)) return firstSpecies
  }

  return "triceratops"
}

export const disciplineToScore = (discipline: string): number => {
  const index = DISCIPLINE_ORDER.indexOf(discipline)
  if (index < 0) return 0
  return Math.round((index / (DISCIPLINE_ORDER.length - 1)) * 100)
}

export const getCareOutcome = ({
  discipline,
  happiness,
  health,
}: {
  discipline: string
  happiness: number
  health: number
}): DeathOutcome => {
  const careScore = disciplineToScore(discipline) + happiness + Math.max(0, health)
  return careScore >= CARE_SCORE_THRESHOLD ? "angel" : "demon"
}

export const SPECIES_LABEL: Record<Species, string> = {
  trex: "T-Rex",
  brontosaurus: "Brontosaurus",
  triceratops: "Triceratops",
}

export const STAGE_LABEL: Record<EvolutionStage, string> = {
  egg: "Egg",
  baby_1: "Baby",
  baby_2: "Baby 2",
  stage_1: "Stage 1",
  stage_2: "Stage 2",
  stage_3: "Stage 3",
  stage_4: "Stage 4",
}
