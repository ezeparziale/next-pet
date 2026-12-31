import { BranchStage, Species } from "@/lib/evolution"
import { getSpriteFrames, type PetSpriteKey } from "@/lib/pet-sprites"

export type SpriteState = PetSpriteKey

export type EvolutionDisplay = {
  species: Species
  stage: BranchStage
  action?: "sleep" | "angry" | "no" | "discipline" | "water" | "study" | "dirty"
}

export const PixelScreen = ({
  state,
  frame,
  isLightOn,
  evolution,
  compact = false,
  pixels,
}: {
  state: SpriteState
  frame: number
  isLightOn: boolean
  evolution?: EvolutionDisplay | null
  compact?: boolean
  pixels?: number[][] | null
}) => {
  const getPixelColor = (value: number) => {
    if (isLightOn) {
      return value === 1 ? "bg-black" : "bg-gray-200"
    } else {
      return value === 1 ? "bg-gray-200" : "bg-black"
    }
  }

  const frames = getSpriteFrames(
    { sprite: state, evolution: evolution ?? null },
    { isLightOn },
  )
  const currentSprite = pixels ?? frames[frame % frames.length] ?? []

  return (
    <div
      className={`grid ${compact ? "h-32 w-40" : "h-64 w-80"} grid-cols-[repeat(20,_1fr)] gap-0.5`}
    >
      {currentSprite.flat().map((pixel, index) => (
        <div key={index} className={`h-full w-full ${getPixelColor(pixel)}`}></div>
      ))}
    </div>
  )
}
