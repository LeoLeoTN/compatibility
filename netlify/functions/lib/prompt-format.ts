export interface QuestionPayload {
  text: string
  type: 'slider' | 'text' | 'scenario'
  critical: boolean
  lowLabel?: string
  highLabel?: string
  aAnswer: number | string | undefined
  bAnswer: number | string | undefined
}

export interface CategoryPayload {
  title: string
  description: string
  reflectionNote?: string
  questions: QuestionPayload[]
}

export function formatCategoriesForPrompt(
  people: { a: string; b: string },
  categories: CategoryPayload[],
): string {
  const lines: string[] = []

  for (const cat of categories) {
    lines.push(`Category: ${cat.title}`)
    if (cat.description) lines.push(cat.description)
    for (const q of cat.questions) {
      const flag = q.critical ? ' [marked critical/dealbreaker]' : ''
      lines.push(`Q: ${q.text}${flag}`)
      if (q.type === 'slider') {
        lines.push(
          `Scale: 0 = "${q.lowLabel}", 10 = "${q.highLabel}". ${people.a} answered ${q.aAnswer}. ${people.b} answered ${q.bAnswer}.`,
        )
      } else {
        lines.push(`${people.a}: "${q.aAnswer}"`)
        lines.push(`${people.b}: "${q.bAnswer}"`)
      }
    }
    if (cat.reflectionNote) {
      lines.push(`Shared reflection note they wrote for this category: "${cat.reflectionNote}"`)
    }
    lines.push('')
  }

  return lines.join('\n')
}
