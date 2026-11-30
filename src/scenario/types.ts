export interface TextBlock {
  text: string
  kind?: 'code' | 'ai' | 'client' | 'speaker' | 'aside'
  ifFlag?: string
  ifNotFlag?: string
}

export interface Effects {
  flags?: string[]
  removeFlags?: string[]
  quality?: number
  speed?: number
}

export interface Scene {
  id: string
  title: string
  body: TextBlock[]
  stage: 'intro' | 'order' | 'custom' | 'brief' | 'plan' | 'code' | 'review' | 'deploy' | 'monitor' | 'final'
  choices: Choice[]
  next?: string
  onEnter?: { ifFlag: string; effects: Effects }
}

export interface Choice {
  id: string
  label: string
  next: string
  effects?: Effects
  outcome?: TextBlock[]
}

export interface FinalRule {
  sceneId: string
  when: { flag?: string; minQuality?: number }
}

export interface ReportReason {
  title: string
  confirmation: string
  evidence: { sceneId: string; choiceId?: string; label: string }[]
}

export interface Scenario {
  report: ReportReason[]
  start: string
  scenes: Record<string, Scene>
  finals?: FinalRule[]
}

export interface GameState {
  sceneId: string
  flags: string[]
  quality: number
  speed: number
  history: { sceneId: string; choiceId?: string }[]
  pending?: { text: TextBlock[]; next: string }
}
