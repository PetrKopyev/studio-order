export interface Scene {
  id: string
  title: string
  body: string
  stage: 'brief' | 'plan' | 'code' | 'review' | 'deploy' | 'monitor' | 'final'
  choices: Choice[]
}

export interface Choice {
  id: string
  label: string
  next: string
  effects?: { flags?: string[]; quality?: number; speed?: number }
}

export interface FinalRule {
  sceneId: string
  when: { flag?: string; minQuality?: number }
}

export interface Scenario {
  start: string
  scenes: Record<string, Scene>
  finals?: FinalRule[]
}

export interface GameState {
  sceneId: string
  flags: string[]
  quality: number
  speed: number
  history: { sceneId: string; choiceId: string }[]
}
