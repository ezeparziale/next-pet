export type RpsMove = "rock" | "paper" | "scissors"

export type RpsOutcome = "win" | "tie" | "lose"

export type RpsHand = "human" | "dino"

export interface RpsRoundResult {
  humanMove: RpsMove
  dinoMove: RpsMove
  outcome: RpsOutcome
}

export interface RpsStatEffects {
  happiness: number
  energy: number
  experience: number
}

export const RPS_MOVES: readonly RpsMove[] = ["rock", "paper", "scissors"]

export const RPS_MOVE_LABEL: Record<RpsMove, string> = {
  rock: "Rock",
  paper: "Paper",
  scissors: "Scissors",
}

export const RPS_MOVE_EMOJI: Record<RpsMove, string> = {
  rock: "✊",
  paper: "✋",
  scissors: "✌️",
}

export const RPS_OUTCOME_LABEL: Record<RpsOutcome, string> = {
  win: "Dino wins!",
  tie: "It's a tie!",
  lose: "You win!",
}

export const RPS_OUTCOME_STATE: Record<RpsOutcome, "celebration" | "angry"> = {
  win: "celebration",
  tie: "angry",
  lose: "angry",
}

export const RPS_STAT_EFFECTS: Record<RpsOutcome, RpsStatEffects> = {
  win: { happiness: 10, energy: -5, experience: 5 },
  tie: { happiness: -5, energy: -5, experience: 2 },
  lose: { happiness: -10, energy: -5, experience: 2 },
}

export const RPS_REACTION_MS = 3000

export const RPS_HANDS_MS = 3000

const BEATS: Record<RpsMove, RpsMove> = {
  rock: "scissors",
  paper: "rock",
  scissors: "paper",
}

export const getRpsOutcome = (dinoMove: RpsMove, humanMove: RpsMove): RpsOutcome => {
  if (dinoMove === humanMove) return "tie"
  return BEATS[dinoMove] === humanMove ? "win" : "lose"
}

export const getRandomRpsMove = (random: () => number = Math.random): RpsMove => {
  const index = Math.min(
    RPS_MOVES.length - 1,
    Math.max(0, Math.floor(random() * RPS_MOVES.length)),
  )
  return RPS_MOVES[index]
}
