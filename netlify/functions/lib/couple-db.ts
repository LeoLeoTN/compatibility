import { createClient } from '@supabase/supabase-js'
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

export type PersonKey = 'a' | 'b'

export interface Answer {
  value: number | string
  updatedAt: number
}

export type AnswersState = Record<PersonKey, Record<string, Answer>>

export interface ReflectionNote {
  text: string
  updatedAt: number
}

export type ReflectionsState = Record<string, ReflectionNote>

export interface People {
  a: string
  b: string
}

export interface Question {
  id: string
  text: string
  type: 'slider' | 'text' | 'scenario'
  critical?: boolean
  lowLabel?: string
  highLabel?: string
}

export interface Category {
  id: string
  title: string
  emoji: string
  description: string
  questions: Question[]
  dir?: 'rtl'
}

export interface CustomContent {
  categories: Category[]
  extraQuestions: Record<string, Question[]>
}

export interface DisabledContent {
  categoryIds: string[]
  questionIds: string[]
}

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

export const EMPTY_ANSWERS: AnswersState = { a: {}, b: {} }
export const EMPTY_REFLECTIONS: ReflectionsState = {}
export const EMPTY_CUSTOM_CONTENT: CustomContent = { categories: [], extraQuestions: {} }
export const EMPTY_DISABLED_CONTENT: DisabledContent = { categoryIds: [], questionIds: [] }
export const EMPTY_MBTI_TYPES: MbtiTypes = {}

export interface CoupleRow {
  code: string
  pin_hash: string
  pin_salt: string
  people: People
  answers: AnswersState
  reflections: ReflectionsState
  custom_content: CustomContent
  disabled_content: DisabledContent
  ai_dashboard: DashboardResult | null
  ai_mbti_types: MbtiTypes
  ai_mbti_result: MbtiResult | null
}

let cachedClient: ReturnType<typeof createClient> | undefined

export function getSupabase() {
  if (!cachedClient) {
    const url = process.env.SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !key) {
      throw new Error('Server is missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
    }
    cachedClient = createClient(url, key, { auth: { persistSession: false } })
  }
  return cachedClient
}

const SCRYPT_KEYLEN = 64

export function hashPin(pin: string): { hash: string; salt: string } {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(pin, salt, SCRYPT_KEYLEN).toString('hex')
  return { hash, salt }
}

export function verifyPin(pin: string, hash: string, salt: string): boolean {
  const candidate = scryptSync(pin, salt, SCRYPT_KEYLEN)
  const stored = Buffer.from(hash, 'hex')
  if (candidate.length !== stored.length) return false
  return timingSafeEqual(candidate, stored)
}

// Excludes visually ambiguous characters (0/O, 1/I).
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const CODE_LENGTH = 6

export function generateCode(): string {
  const bytes = randomBytes(CODE_LENGTH)
  let code = ''
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length]
  }
  return code
}

// Merges key-by-key (per person+question, or per category) keeping whichever
// side's updatedAt is newer, instead of one device's sync clobbering edits the
// other device made to different questions/categories in the same window.
export function mergeAnswers(existing: AnswersState, incoming: AnswersState): AnswersState {
  const merged: AnswersState = { a: { ...existing.a }, b: { ...existing.b } }
  for (const person of ['a', 'b'] as const) {
    for (const [questionId, incomingAnswer] of Object.entries(incoming[person] ?? {})) {
      const existingAnswer = merged[person][questionId]
      if (!existingAnswer || incomingAnswer.updatedAt >= existingAnswer.updatedAt) {
        merged[person][questionId] = incomingAnswer
      }
    }
  }
  return merged
}

export function mergeReflections(existing: ReflectionsState, incoming: ReflectionsState): ReflectionsState {
  const merged: ReflectionsState = { ...existing }
  for (const [categoryId, incomingNote] of Object.entries(incoming)) {
    const existingNote = merged[categoryId]
    if (!existingNote || incomingNote.updatedAt >= existingNote.updatedAt) {
      merged[categoryId] = incomingNote
    }
  }
  return merged
}
