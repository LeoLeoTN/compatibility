export type QuestionType = 'slider' | 'text' | 'scenario'

export interface Question {
  id: string
  text: string
  type: QuestionType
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
