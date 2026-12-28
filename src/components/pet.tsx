"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import usePetStore from "@/stores/pet-store"
import { Pencil } from "lucide-react"

import { composeAirConditionerScreen } from "@/lib/ac-sprites"
import { AFTERLIFE_DAYS, SPECIES_LABEL, STAGE_LABEL } from "@/lib/evolution"
import {
  getDirtySprite,
  getIdleSprite,
  getSpriteFrames,
  resolvePetSprite,
  type SpriteResolution,
} from "@/lib/pet-sprites"
import {
  RPS_HANDS_MS,
  RPS_MOVE_EMOJI,
  RPS_MOVE_LABEL,
  RPS_MOVES,
  RPS_OUTCOME_LABEL,
  RPS_OUTCOME_STATE,
  RPS_REACTION_MS,
  type RpsMove,
  type RpsRoundResult,
} from "@/lib/rps"
import { centerRpsSprite, RPS_BOARD_SPRITES, RPS_HAND_SPRITES } from "@/lib/rps-sprites"
import { SOUNDS } from "@/lib/sounds"
import { SPRITES } from "@/lib/sprites"
import {
  composeHungerScreen,
  composeMoodScreen,
  composeStudyScreen,
  composeTemperatureScreen,
  composeThirstScreen,
  composeWeightAgeScreen,
  STUDY_GRADES,
  type MoodTier,
  type StudyGrade,
} from "@/lib/stats-sprites"
import { Progress } from "@/components/ui/progress"

import { PetSkeleton } from "./pet-skeleton"
import { PixelScreen } from "./pixel-screen"
import { Button } from "./ui/button"

type PetStates = keyof typeof SPRITES
type RpsPhase = "select" | "hands" | "reaction"

const INTERVAL_MS_5_MINUTES = 300000
const HATCH_MS = 10000
const FRAME_TICK_MS = 1000
const DRINK_WATER_MS = 10000

const FILL_UNITS = 4

// Hunger/thirst values are "need" meters (0 = fully satisfied, 100 = critical),
// so filled plates/glasses show the remaining satisfaction.
const filledUnits = (need: number): number =>
  Math.max(0, Math.min(FILL_UNITS, Math.round((100 - need) / (100 / FILL_UNITS))))

const moodTierFor = (happiness: number): MoodTier => {
  if (happiness < 25) return "grumpy"
  if (happiness < 50) return "sad"
  if (happiness < 75) return "content"
  return "happy"
}

const studyGradeFor = (discipline: string): StudyGrade =>
  (STUDY_GRADES as readonly string[]).includes(discipline)
    ? (discipline as StudyGrade)
    : "F"

export default function Pet() {
  const {
    name,
    hunger,
    happiness,
    energy,
    health,
    isSick,
    isDead,
    feedHamburger,
    feedIceCream,
    feedApple,
    feedCarrot,
    feedChickenLeg,
    feedNoodle,
    play,
    playRps,
    rest,
    giveMedicine,
    decreaseStats,
    reset,
    level,
    experience,
    setName,
    isAirConditionerOn,
    ambientTemperature,
    toggleAirConditioner,
    age,
    weight,
    isDirty,
    clean,
    isCold,
    isHot,
    thirst,
    feedWater,
    discipline,
    study,
    disciplineAction,
    toggleLight,
    isLightOn,
    updateStatsTemp,
    isBedtime,
    updateBedtime,
    petState,
    setPetState,
    isSoundEnabled,
    setIsSoundEnabled,
    species,
    stage,
    syncEvolution,
    afterlifeDays,
    deathOutcome,
  } = usePetStore()

  const [frame, setFrame] = useState(0)
  const [isMounted, setIsMounted] = useState(false)
  const [isEditingName, setIsEditingName] = useState(false)
  const [newName, setNewName] = useState(name)
  const [currentTime, setCurrentTime] = useState(new Date())
  const [isInAction, setIsInAction] = useState(false)
  const [isRpsMode, setIsRpsMode] = useState(false)
  const [rpsPhase, setRpsPhase] = useState<RpsPhase>("select")
  const [rpsResult, setRpsResult] = useState<RpsRoundResult | null>(null)
  const [rpsPreviewMove, setRpsPreviewMove] = useState<RpsMove>("rock")
  const [rpsReaction, setRpsReaction] = useState<SpriteResolution | null>(null)
  const [isStatsOpen, setIsStatsOpen] = useState(false)
  const [statsIndex, setStatsIndex] = useState(0)
  const [isAcMenuOpen, setIsAcMenuOpen] = useState(false)
  const [acSelectedOn, setAcSelectedOn] = useState(false)

  const rpsReactionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const rpsPhaseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const prevStatsRef = useRef({
    isDirty,
    isSick,
    isHot,
    isCold,
    hunger,
    thirst,
  })

  const resolvedSprite = useMemo(() => {
    // Fall back to the idle sprite if a persisted state no longer exists in the atlas.
    const state = Object.prototype.hasOwnProperty.call(SPRITES, petState)
      ? petState
      : getIdleSprite(stage)
    return resolvePetSprite(stage, species, state)
  }, [species, stage, petState])

  const rpsScreen = useMemo(() => {
    if (!isRpsMode) return null

    if (rpsPhase === "hands" && rpsResult) {
      return RPS_BOARD_SPRITES[rpsResult.humanMove][rpsResult.dinoMove]
    }

    if (rpsPhase === "reaction" && rpsReaction) {
      const frames = getSpriteFrames(rpsReaction)
      const reactionFrame = frames[frame % frames.length] ?? frames[0]
      if (reactionFrame) return centerRpsSprite(reactionFrame)
    }

    return centerRpsSprite(RPS_HAND_SPRITES.human[rpsPreviewMove])
  }, [frame, isRpsMode, rpsPhase, rpsPreviewMove, rpsReaction, rpsResult])

  const statsScreens = useMemo(
    () => [
      {
        id: "hunger",
        label: "Hunger",
        frame: composeHungerScreen(filledUnits(hunger)),
      },
      {
        id: "thirst",
        label: "Thirst",
        frame: composeThirstScreen(filledUnits(thirst)),
      },
      {
        id: "mood",
        label: "Mood",
        frame: composeMoodScreen(moodTierFor(happiness)),
      },
      {
        id: "study",
        label: "Study",
        frame: composeStudyScreen(studyGradeFor(discipline)),
      },
      {
        id: "temperature",
        label: "Temperature",
        frame: composeTemperatureScreen(ambientTemperature),
      },
      {
        id: "weightAge",
        label: "Weight & age",
        frame: composeWeightAgeScreen(Math.round(weight), Math.floor(age)),
      },
    ],
    [hunger, thirst, happiness, discipline, ambientTemperature, weight, age],
  )

  const statsScreen = statsScreens[statsIndex % statsScreens.length] ?? statsScreens[0]

  const acScreen = useMemo(
    () => (isAcMenuOpen ? composeAirConditionerScreen(acSelectedOn) : null),
    [acSelectedOn, isAcMenuOpen],
  )

  const handleStatsStep = useCallback(
    (delta: number) => {
      setStatsIndex(
        (current) => (current + delta + statsScreens.length) % statsScreens.length,
      )
    },
    [statsScreens.length],
  )

  const handleStatsOpen = useCallback(() => {
    setStatsIndex(0)
    setIsStatsOpen(true)
  }, [])

  const handleStatsExit = useCallback(() => {
    setIsStatsOpen(false)
  }, [])

  useEffect(() => {
    if (!isStatsOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault()
        handleStatsStep(1)
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault()
        handleStatsStep(-1)
      } else if (event.key === "Escape") {
        event.preventDefault()
        handleStatsExit()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [handleStatsExit, handleStatsStep, isStatsOpen])

  const playSound = useCallback(
    (sound: keyof typeof SOUNDS) => {
      if (!isSoundEnabled) return

      const AudioCtx =
        window.AudioContext ||
        (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return

      if (sound === "birth") {
        const sequence = SOUNDS.birth as readonly {
          freq: number
          duration: number
          type: OscillatorType
        }[]
        let ctx: AudioContext | null = null
        let time = 0
        sequence.forEach(({ freq, duration, type }) => {
          setTimeout(() => {
            ctx = new AudioCtx()
            const o = ctx.createOscillator()
            const g = ctx.createGain()
            o.type = type
            o.frequency.value = freq
            o.connect(g)
            g.connect(ctx!.destination)
            g.gain.value = 0.15
            o.start()
            o.stop(ctx!.currentTime + duration)
            o.onended = () => ctx && ctx.close()
          }, time * 1000)
          time += duration
        })
        return
      }

      const s = SOUNDS[sound] as {
        freq: number
        duration: number
        type: OscillatorType
      }
      const ctx = new AudioCtx()
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      const { freq, duration, type } = s
      o.type = type
      o.frequency.value = freq
      o.connect(g)
      g.connect(ctx.destination)
      g.gain.value = 0.15
      o.start()
      o.stop(ctx.currentTime + duration)
      o.onended = () => ctx.close()
    },
    [isSoundEnabled],
  )

  const updatePetState = useCallback(() => {
    if (isDead) {
      const inAfterlife = afterlifeDays < AFTERLIFE_DAYS && deathOutcome !== null
      if (inAfterlife) {
        setPetState(deathOutcome === "demon" ? "demon" : "angel")
      } else {
        setPetState("dead")
      }
    } else if (isBedtime) {
      setPetState("sleeping")
    } else if (isSick && petState != "give_medicine") {
      setPetState("sick_1")
    } else if (isCold) {
      setPetState("shiver")
    } else if (isHot) {
      setPetState("angry")
    } else if (isDirty && petState != "baby_shower") {
      setPetState(getDirtySprite(stage))
    }
  }, [
    isDead,
    afterlifeDays,
    deathOutcome,
    isBedtime,
    isSick,
    petState,
    isCold,
    isHot,
    isDirty,
    stage,
    setPetState,
  ])

  useEffect(() => {
    updatePetState()
  }, [updatePetState])

  const handleAcStep = useCallback(() => {
    setAcSelectedOn((current) => !current)
  }, [])

  const handleAcOpen = useCallback(() => {
    setAcSelectedOn(isAirConditionerOn)
    setIsAcMenuOpen(true)
  }, [isAirConditionerOn])

  const handleAcExit = useCallback(() => {
    setIsAcMenuOpen(false)
  }, [])

  const handleAcConfirm = useCallback(() => {
    if (acSelectedOn !== isAirConditionerOn) {
      toggleAirConditioner()
      playSound("toggle_air_conditioner")
      updateStatsTemp()
      updatePetState()
    }
    setIsAcMenuOpen(false)
  }, [
    acSelectedOn,
    isAirConditionerOn,
    toggleAirConditioner,
    playSound,
    updateStatsTemp,
    updatePetState,
  ])

  useEffect(() => {
    if (!isAcMenuOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "ArrowRight" ||
        event.key === "ArrowDown" ||
        event.key === "ArrowLeft" ||
        event.key === "ArrowUp"
      ) {
        event.preventDefault()
        handleAcStep()
      } else if (event.key === "Enter") {
        event.preventDefault()
        handleAcConfirm()
      } else if (event.key === "Escape") {
        event.preventDefault()
        handleAcExit()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [handleAcConfirm, handleAcExit, handleAcStep, isAcMenuOpen])

  useEffect(() => {
    if (petState === "angel" || petState === "demon") {
      playSound(petState)
    }
  }, [petState, playSound])

  useEffect(() => {
    const excludedStates = [
      "egg",
      "baby_shower",
      "no",
      "eating_ice_cream",
      "eating_hamburger",
      "eating_apple",
      "eating_carrot",
      "eating_chicken_leg",
      "eating_noodle",
      "drinking_water",
      "studying",
      "discipline",
      "sleeping",
      "celebration",
    ]

    const isStateExcluded = excludedStates.includes(petState)

    if (
      !isHot &&
      !isCold &&
      !isDirty &&
      !isSick &&
      !isDead &&
      !isInAction &&
      !isStateExcluded
    ) {
      setPetState(getIdleSprite(stage))
    }
  }, [isHot, isCold, isDirty, isSick, isDead, isInAction, petState, setPetState, stage])

  // Decrease stats every 5 seconds
  useEffect(() => {
    const excludedStates = ["egg", "baby_shower"]

    const interval = setInterval(() => {
      if (!excludedStates.includes(petState)) {
        decreaseStats()
        syncEvolution()
      }
    }, INTERVAL_MS_5_MINUTES)

    return () => clearInterval(interval)
  }, [decreaseStats, syncEvolution, petState])

  useEffect(() => {
    const interval = setInterval(() => {
      setFrame((prevFrame) => prevFrame + 1)
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    setIsMounted(true)
    syncEvolution()
    if (petState !== "egg") {
      const s = usePetStore.getState()
      setPetState(getIdleSprite(s.stage))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (petState === "egg") {
      const birthTimeout = setTimeout(() => {
        usePetStore.getState().markBorn()
        setPetState(getIdleSprite(usePetStore.getState().stage))
        playSound("birth")
      }, 23000)
      return () => clearTimeout(birthTimeout)
    }
  }, [petState, playSound, setPetState])

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const interval = setInterval(() => {
      updateStatsTemp()
    }, 60000) // Update stats every minute

    return () => clearInterval(interval)
  }, [updateStatsTemp])

  useEffect(() => {
    const interval = setInterval(() => {
      updateBedtime()
    }, 60000) // Check bedtime every minute

    return () => clearInterval(interval)
  }, [updateBedtime])

  const handleNameEdit = () => {
    setIsEditingName(true)
  }

  const handleNameSave = () => {
    if (newName.trim() !== "") {
      setName(newName.trim())
    }
    setIsEditingName(false)
  }

  const PET_STATE_SOUNDS = useMemo<
    Partial<Record<PetStates, keyof typeof SOUNDS>>
  >(() => {
    const mapping: Partial<Record<PetStates, keyof typeof SOUNDS>> = {}
    Object.keys(SOUNDS).forEach((sound) => {
      mapping[sound as PetStates] = sound as keyof typeof SOUNDS
    })
    return mapping
  }, [])

  const setPetStateWithSound = useCallback(
    (state: PetStates) => {
      setPetState(state)
      const sound = PET_STATE_SOUNDS[state]
      if (sound) playSound(sound)
    },
    [PET_STATE_SOUNDS, playSound, setPetState],
  )

  const getIdleState = useCallback((): PetStates => {
    const s = usePetStore.getState()
    if (s.isDirty) return getDirtySprite(s.stage)
    return getIdleSprite(s.stage)
  }, [])

  const handleRpsResult = useCallback(
    (result: RpsRoundResult) => {
      if (isDead) return
      if (rpsReactionTimeoutRef.current) {
        clearTimeout(rpsReactionTimeoutRef.current)
      }
      setIsInAction(true)
      setFrame(0)
      setPetState(RPS_OUTCOME_STATE[result.outcome])
      playSound(result.outcome === "win" ? "rps_win" : "rps_lose")
      rpsReactionTimeoutRef.current = setTimeout(() => {
        rpsReactionTimeoutRef.current = null
        setRpsPhase("select")
        setRpsResult(null)
        setRpsReaction(null)
        setPetState(getIdleState())
        setIsInAction(false)
      }, RPS_REACTION_MS)
    },
    [getIdleState, isDead, playSound, setPetState],
  )

  const clearRpsPhaseTimeout = useCallback(() => {
    if (rpsPhaseTimeoutRef.current) {
      clearTimeout(rpsPhaseTimeoutRef.current)
      rpsPhaseTimeoutRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => {
      if (rpsReactionTimeoutRef.current) {
        clearTimeout(rpsReactionTimeoutRef.current)
      }
      if (rpsPhaseTimeoutRef.current) {
        clearTimeout(rpsPhaseTimeoutRef.current)
      }
    }
  }, [])

  const handleRpsOpen = () => {
    clearRpsPhaseTimeout()
    setRpsPhase("select")
    setRpsResult(null)
    setRpsPreviewMove("rock")
    setRpsReaction(null)
    setIsRpsMode(true)
  }

  const handleRpsExit = () => {
    clearRpsPhaseTimeout()
    if (rpsReactionTimeoutRef.current) {
      clearTimeout(rpsReactionTimeoutRef.current)
      rpsReactionTimeoutRef.current = null
    }
    setIsRpsMode(false)
    setRpsPhase("select")
    setRpsResult(null)
    setRpsReaction(null)
    setIsInAction(false)
    setPetState(getIdleState())
  }

  const handleRpsChoose = (move: RpsMove) => {
    if (isDead || rpsPhase !== "select") return

    if (rpsReactionTimeoutRef.current) {
      clearTimeout(rpsReactionTimeoutRef.current)
      rpsReactionTimeoutRef.current = null
    }

    const round = playRps(move)
    clearRpsPhaseTimeout()
    setRpsPreviewMove(move)
    setRpsResult(round)
    setRpsReaction(resolvePetSprite(stage, species, RPS_OUTCOME_STATE[round.outcome]))
    setRpsPhase("hands")
    rpsPhaseTimeoutRef.current = setTimeout(() => {
      rpsPhaseTimeoutRef.current = null
      setRpsPhase("reaction")
      handleRpsResult(round)
    }, RPS_HANDS_MS)
  }

  const handleFeedHamburger = () => {
    setIsInAction(true)
    setFrame(0)
    if (hunger === 0) {
      setPetStateWithSound("no")
      setTimeout(() => {
        setPetState(getIdleState())
        setIsInAction(false)
      }, 3000)
    } else {
      feedHamburger()
      setPetStateWithSound("eating_hamburger")
      setTimeout(() => {
        setPetState(getIdleState())
        setIsInAction(false)
      }, 6000)
    }
  }

  const handleFeedCarrot = () => {
    setIsInAction(true)
    setFrame(0)
    if (hunger === 0) {
      setPetStateWithSound("no")
      setTimeout(() => {
        setPetState(getIdleState())
        setIsInAction(false)
      }, 3000)
    } else {
      feedCarrot()
      setPetStateWithSound("eating_carrot")
      setTimeout(() => {
        setPetState(getIdleState())
        setIsInAction(false)
      }, 6000)
    }
  }

  const handleFeedChickenLeg = () => {
    setIsInAction(true)
    setFrame(0)
    if (hunger === 0) {
      setPetStateWithSound("no")
      setTimeout(() => {
        setPetState(getIdleState())
        setIsInAction(false)
      }, 3000)
    } else {
      feedChickenLeg()
      setPetStateWithSound("eating_chicken_leg")
      setTimeout(() => {
        setPetState(getIdleState())
        setIsInAction(false)
      }, 7000)
    }
  }

  const handleMedicine = () => {
    setIsInAction(true)
    if (isSick) {
      setFrame(0)
      setPetStateWithSound("give_medicine")
      setTimeout(() => {
        giveMedicine()
        setPetState(getIdleState())
        setIsInAction(false)
      }, 3000)
    } else {
      setFrame(0)
      setPetStateWithSound("no")
      setTimeout(() => {
        setPetState(getIdleState())
        setIsInAction(false)
      }, 4000)
    }
  }

  const handleFeedIceCream = () => {
    setIsInAction(true)
    feedIceCream()
    setFrame(0)
    setPetStateWithSound("eating_ice_cream")
    setTimeout(() => {
      setPetState(getIdleState())
      setIsInAction(false)
    }, 7000)
  }

  const handleFeedNoodle = () => {
    setIsInAction(true)
    setFrame(0)
    if (hunger === 0) {
      setPetStateWithSound("no")
      setTimeout(() => {
        setPetState(getIdleState())
        setIsInAction(false)
      }, 3000)
    } else {
      feedNoodle()
      setPetStateWithSound("eating_noodle")
      setTimeout(() => {
        setPetState(getIdleState())
        setIsInAction(false)
      }, 9000)
    }
  }

  const handleFeedWater = () => {
    setIsInAction(true)
    setFrame(0)
    if (thirst === 0) {
      setPetStateWithSound("no")
      setTimeout(() => {
        setPetState(getIdleState())
        setIsInAction(false)
      }, 3000)
    } else {
      feedWater()
      setPetStateWithSound("drinking_water")
      setTimeout(() => {
        setPetState(getIdleState())
        setIsInAction(false)
      }, DRINK_WATER_MS)
    }
  }

  const handleFeedApple = () => {
    setIsInAction(true)
    setFrame(0)
    if (hunger === 0) {
      setPetStateWithSound("no")
      setTimeout(() => {
        setPetState(getIdleState())
        setIsInAction(false)
      }, 3000)
    } else {
      feedApple()
      setPetStateWithSound("eating_apple")
      setTimeout(() => {
        setPetState(getIdleState())
        setIsInAction(false)
      }, 6000)
    }
  }

  const handleShower = () => {
    setIsInAction(true)
    if (isDirty) {
      setFrame(0)
      setPetStateWithSound("baby_shower")
      setTimeout(() => {
        clean()
        setPetState(getIdleSprite(usePetStore.getState().stage))
        setIsInAction(false)
      }, 7000)
    } else {
      setFrame(0)
      setPetStateWithSound("no")
      setTimeout(() => {
        setPetState(getIdleState())
        setIsInAction(false)
      }, 4000)
    }
  }

  const handleReset = () => {
    if (rpsReactionTimeoutRef.current) {
      clearTimeout(rpsReactionTimeoutRef.current)
      rpsReactionTimeoutRef.current = null
    }
    clearRpsPhaseTimeout()
    reset()
    syncEvolution()
    setFrame(0)
    setIsInAction(false)
    setIsRpsMode(false)
    setIsStatsOpen(false)
    setStatsIndex(0)
    setIsAcMenuOpen(false)
    setAcSelectedOn(false)
    setRpsPhase("select")
    setRpsResult(null)
    setRpsReaction(null)
    setPetState("egg")
    playSound("reset")
  }

  const handleStudy = () => {
    setIsInAction(true)
    study()
    setFrame(0)
    setPetStateWithSound("studying")
    setTimeout(() => {
      setPetState(getIdleState())
      setIsInAction(false)
    }, 3000)
  }

  const handleDiscipline = () => {
    setIsInAction(true)
    disciplineAction()
    setFrame(0)
    setPetStateWithSound("discipline")
    setTimeout(() => {
      setPetState(getIdleState())
      setIsInAction(false)
    }, 1000)
  }

  const handlePlay = () => {
    setIsInAction(true)
    play()
    setFrame(0)
    setPetStateWithSound("celebration")
    setTimeout(() => {
      setPetState(getIdleState())
      setIsInAction(false)
    }, 5000)
  }

  const handleRest = () => {
    setIsInAction(true)
    rest()
    setFrame(0)
    playSound("rest")
    setTimeout(() => {
      setPetState(getIdleState())
      setIsInAction(false)
    }, 2000)
  }

  const handleToggleLight = () => {
    toggleLight()
    playSound("toggle_light")
  }

  const handleToggleSound = () => {
    setIsSoundEnabled(!isSoundEnabled)
    playSound("toggle_sound")
  }

  useEffect(() => {
    if (!isDead) {
      if (!prevStatsRef.current.isDirty && isDirty) playSound("alert")
      if (!prevStatsRef.current.isSick && isSick) playSound("alert")
      if (!prevStatsRef.current.isHot && isHot) playSound("alert")
      if (!prevStatsRef.current.isCold && isCold) playSound("alert")
      if (prevStatsRef.current.hunger > 20 && hunger <= 20) playSound("alert")
      if (prevStatsRef.current.thirst > 20 && thirst <= 20) playSound("alert")
    }

    prevStatsRef.current = {
      isDirty,
      isSick,
      isHot,
      isCold,
      hunger,
      thirst,
    }
  }, [isDirty, isSick, isHot, isCold, hunger, thirst, isDead, playSound])

  if (!isMounted) return <PetSkeleton />

  return (
    <div className="max-w-[460px] rounded-md border-0 p-4 md:border">
      <div className="mb-4 flex items-center justify-between">
        {isEditingName ? (
          <div className="flex items-center">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-[200px] border text-2xl font-bold"
            />
            <Button onClick={handleNameSave} className="ml-2 p-1">
              Save
            </Button>
          </div>
        ) : (
          <h1 className="flex items-center text-2xl font-bold">
            🐾 {name}
            <Button onClick={handleNameEdit} variant="ghost" className="p-1">
              <Pencil className="p-0" />
            </Button>
          </h1>
        )}
        <div>
          <span className="font-bold">Lvl: {level}</span>
          <Progress value={experience} className="ml-2 w-24" />
        </div>
      </div>
      <div className="mb-4 flex flex-col items-center justify-center">
        <PixelScreen
          state={resolvedSprite.sprite}
          frame={frame}
          isLightOn={isLightOn}
          evolution={resolvedSprite.evolution}
          pixels={isAcMenuOpen ? acScreen : isStatsOpen ? statsScreen.frame : rpsScreen}
        />
        {isAcMenuOpen ? (
          <div className="mt-1 min-h-9 text-center">
            <span className="text-sm text-gray-600">
              Air conditioner · {acSelectedOn ? "On" : "OFF"}
            </span>
          </div>
        ) : isStatsOpen ? (
          <div className="mt-1 min-h-9 text-center">
            <span className="text-sm text-gray-600">
              Stats · {statsScreen.label} ({(statsIndex % statsScreens.length) + 1}/
              {statsScreens.length})
            </span>
          </div>
        ) : isRpsMode ? (
          <div className="mt-1 min-h-9 text-center">
            {rpsPhase === "reaction" && rpsResult ? (
              <p role="status" aria-live="polite" className="text-sm font-semibold">
                {RPS_OUTCOME_LABEL[rpsResult.outcome]}
              </p>
            ) : (
              <span className="text-sm text-gray-600">Rock, paper, scissors</span>
            )}
          </div>
        ) : (
          <>
            {species && !isDead && (
              <span className="mt-1 text-sm text-gray-600">
                {SPECIES_LABEL[species]} · {STAGE_LABEL[stage]}
              </span>
            )}
            {isDead && (
              <span className="mt-1 text-sm text-gray-600">
                {afterlifeDays < AFTERLIFE_DAYS && deathOutcome === "angel"
                  ? "Angel"
                  : afterlifeDays < AFTERLIFE_DAYS && deathOutcome === "demon"
                    ? "Demon"
                    : "Resting in peace"}
              </span>
            )}
          </>
        )}
      </div>
      {isAcMenuOpen ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Button
              onClick={handleAcStep}
              variant="outline"
              title="Previous option"
              aria-label="Previous option"
            >
              ◀
            </Button>
            <span className="text-sm font-semibold">{acSelectedOn ? "On" : "OFF"}</span>
            <Button
              onClick={handleAcStep}
              variant="outline"
              title="Next option"
              aria-label="Next option"
            >
              ▶
            </Button>
          </div>
          <div className="flex justify-center gap-2">
            <Button
              onClick={handleAcConfirm}
              variant="secondary"
              title="Confirm (Enter)"
              aria-label="Confirm air conditioner"
              className="px-5 font-mono"
            >
              ENTER
            </Button>
            <Button
              onClick={handleAcExit}
              variant="secondary"
              title="Back home (Esc)"
              aria-label="Back home"
              className="px-5 font-mono"
            >
              ESC
            </Button>
          </div>
        </div>
      ) : isStatsOpen ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Button
              onClick={() => handleStatsStep(-1)}
              variant="outline"
              title="Previous stat"
              aria-label="Previous stat"
            >
              ◀
            </Button>
            <span className="text-sm font-semibold">{statsScreen.label}</span>
            <Button
              onClick={() => handleStatsStep(1)}
              variant="outline"
              title="Next stat"
              aria-label="Next stat"
            >
              ▶
            </Button>
          </div>
          <div className="flex justify-center">
            <Button
              onClick={handleStatsExit}
              variant="secondary"
              title="Exit stats (Esc)"
              aria-label="Exit stats"
              className="px-6 font-mono"
            >
              ESC
            </Button>
          </div>
        </div>
      ) : isRpsMode ? (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2">
            {RPS_MOVES.map((move) => (
              <Button
                key={move}
                variant={
                  rpsPhase === "reaction" && rpsResult?.humanMove === move
                    ? "default"
                    : "outline"
                }
                disabled={isDead || rpsPhase !== "select"}
                onMouseEnter={() => setRpsPreviewMove(move)}
                onFocus={() => setRpsPreviewMove(move)}
                onClick={() => handleRpsChoose(move)}
                title={RPS_MOVE_LABEL[move]}
                aria-label={RPS_MOVE_LABEL[move]}
                className="h-auto py-2 text-2xl"
              >
                {RPS_MOVE_EMOJI[move]}
              </Button>
            ))}
          </div>
          <div className="flex justify-center">
            <Button
              onClick={handleRpsExit}
              variant="secondary"
              title="Back"
              aria-label="Back"
              className="px-6 text-xl"
            >
              🏠
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-8 gap-0.5">
          <Button onClick={handleFeedHamburger} disabled={isDead || isInAction}>
            🍔
          </Button>
          <Button onClick={handleFeedIceCream} disabled={isDead || isInAction}>
            🍦
          </Button>
          <Button onClick={handleFeedApple} disabled={isDead || isInAction}>
            🍎
          </Button>
          <Button onClick={handleFeedCarrot} disabled={isDead || isInAction}>
            🥕
          </Button>
          <Button onClick={handleFeedChickenLeg} disabled={isDead || isInAction}>
            🍗
          </Button>
          <Button onClick={handleFeedNoodle} disabled={isDead || isInAction}>
            🍝
          </Button>
          <Button onClick={handleFeedWater} disabled={isDead || isInAction}>
            💧
          </Button>
          <Button onClick={handlePlay} disabled={isDead || isInAction}>
            ⚽
          </Button>
          <Button
            onClick={handleRpsOpen}
            disabled={isDead || isInAction}
            title="Rock, paper, scissors"
            aria-label="Rock, paper, scissors"
          >
            ✊
          </Button>
          <Button onClick={handleRest} disabled={isDead || isInAction}>
            🛌
          </Button>
          <Button onClick={handleMedicine} disabled={isDead || isInAction}>
            💊
          </Button>
          <Button onClick={handleShower} disabled={isDead || isInAction}>
            🚿
          </Button>
          <Button
            onClick={handleAcOpen}
            disabled={isDead || isInAction}
            title="Air conditioner"
            aria-label="Air conditioner"
          >
            🌬️
          </Button>
          <Button onClick={handleStudy} disabled={isDead || isInAction}>
            📖
          </Button>
          <Button onClick={handleDiscipline} disabled={isDead || isInAction}>
            💗
          </Button>
          <Button onClick={handleToggleLight} disabled={isDead || isInAction}>
            💡
          </Button>
          <Button
            onClick={handleStatsOpen}
            disabled={isInAction}
            title="Stats"
            aria-label="Stats"
          >
            📊
          </Button>
          <Button onClick={handleToggleSound} disabled={isDead || isInAction}>
            {isSoundEnabled ? "🔊" : "🔇"}
          </Button>
          {isDead && <Button onClick={handleReset}>🔄</Button>}
        </div>
      )}
      <div className="mt-4 text-center">
        <span className="text-sm">
          Current Time: {currentTime.toLocaleTimeString()}
        </span>
      </div>
    </div>
  )
}
