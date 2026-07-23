import type { PersonKey } from '../types'

export const personStyles: Record<
  PersonKey,
  {
    accent: string
    button: string
    text: string
    cardBorder: string
    chipBg: string
  }
> = {
  a: {
    accent: 'accent-rose-500',
    button: 'bg-rose-500 hover:bg-rose-600',
    text: 'text-rose-600 dark:text-rose-400',
    cardBorder: 'border-rose-200 dark:border-rose-900',
    chipBg: 'bg-rose-50 dark:bg-rose-950',
  },
  b: {
    accent: 'accent-violet-500',
    button: 'bg-violet-500 hover:bg-violet-600',
    text: 'text-violet-600 dark:text-violet-400',
    cardBorder: 'border-violet-200 dark:border-violet-900',
    chipBg: 'bg-violet-50 dark:bg-violet-950',
  },
}
