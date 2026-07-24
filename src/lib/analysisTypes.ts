export interface DashboardResult {
  headline: string
  standoutMoments: string[]
  strengths: string[]
  weaknesses: string[]
  areasToImprove: string[]
  blindSpots: string[]
  lovableAboutA: string[]
  lovableAboutB: string[]
  frictionAboutA: string[]
  frictionAboutB: string[]
  fullAnalysis: string
  // Signature of the answers this analysis was generated from (see
  // computeAnswersSignature) — set client-side, not part of the AI response.
  // Used to detect when new answers make the cached analysis stale.
  sourceAnswersSignature?: string
}

export interface MbtiTypes {
  a?: string
  b?: string
}

export interface MbtiResult {
  pairingHeadline: string
  mbtiStrengths: string[]
  mbtiFrictionPoints: string[]
  communicationTips: string[]
  growthAreas: string[]
  fullMbtiAnalysis: string
}

export const MBTI_TYPES = [
  { code: 'INTJ', name: 'Architect' },
  { code: 'INTP', name: 'Logician' },
  { code: 'ENTJ', name: 'Commander' },
  { code: 'ENTP', name: 'Debater' },
  { code: 'INFJ', name: 'Advocate' },
  { code: 'INFP', name: 'Mediator' },
  { code: 'ENFJ', name: 'Protagonist' },
  { code: 'ENFP', name: 'Campaigner' },
  { code: 'ISTJ', name: 'Logistician' },
  { code: 'ISFJ', name: 'Defender' },
  { code: 'ESTJ', name: 'Executive' },
  { code: 'ESFJ', name: 'Consul' },
  { code: 'ISTP', name: 'Virtuoso' },
  { code: 'ISFP', name: 'Adventurer' },
  { code: 'ESTP', name: 'Entrepreneur' },
  { code: 'ESFP', name: 'Entertainer' },
] as const
