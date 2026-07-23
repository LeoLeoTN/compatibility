import { GoogleGenAI, Type } from '@google/genai'

interface QuestionPayload {
  text: string
  type: 'slider' | 'text' | 'scenario'
  critical: boolean
  lowLabel?: string
  highLabel?: string
  aAnswer: number | string | undefined
  bAnswer: number | string | undefined
}

interface CategoryPayload {
  title: string
  description: string
  reflectionNote?: string
  questions: QuestionPayload[]
}

interface AnalysisRequest {
  people: { a: string; b: string }
  categories: CategoryPayload[]
}

const MODELS = ['gemini-2.5-flash-lite', 'gemini-2.5-flash', 'gemini-3.5-flash']

const STRING_LIST = { type: Type.ARRAY, items: { type: Type.STRING } }

const DASHBOARD_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    headline: { type: Type.STRING },
    standoutMoments: STRING_LIST,
    strengths: STRING_LIST,
    weaknesses: STRING_LIST,
    areasToImprove: STRING_LIST,
    blindSpots: STRING_LIST,
    lovableAboutA: STRING_LIST,
    lovableAboutB: STRING_LIST,
    frictionAboutA: STRING_LIST,
    frictionAboutB: STRING_LIST,
    fullAnalysis: { type: Type.STRING },
  },
  required: [
    'headline',
    'standoutMoments',
    'strengths',
    'weaknesses',
    'areasToImprove',
    'blindSpots',
    'lovableAboutA',
    'lovableAboutB',
    'frictionAboutA',
    'frictionAboutB',
    'fullAnalysis',
  ],
}

function buildPrompt({ people, categories }: AnalysisRequest): string {
  const lines: string[] = []

  lines.push(
    `You are a thoughtful, warm marriage counselor. ${people.a} and ${people.b} are considering marriage and each independently answered a long series of compatibility questions. Below is every category, every question, and both partners' answers (0-10 scale for slider questions where the meaning of 0 and 10 is given, or free text for open questions), plus any shared reflection notes they wrote together.`,
  )
  lines.push(
    `Analyze everything and return a JSON object matching the given schema. Be concise — this must generate quickly, so keep every field as short as the guidance below allows. Field guidance:
- headline: one warm sentence capturing the overall compatibility picture.
- standoutMoments: 2-3 short phrases on what stood out most (biggest alignments or biggest surprises), each mentioning the real names.
- strengths: 2-3 short phrases on genuine relationship strengths shown by their answers together.
- weaknesses: 2-3 short phrases on genuine weak points or risk areas shown by their answers together.
- areasToImprove: 2-3 short, actionable phrases on what to actively work on before marriage.
- blindSpots: 2-3 short phrases on things neither partner seems to have fully considered, based on gaps or shallow answers.
- lovableAboutA: 2-3 short phrases naming specific traits/habits belonging to ${people.a} (drawn from their answers) that a partner would likely love — do not repeat the name in every item, just the trait.
- lovableAboutB: same, for ${people.b}.
- frictionAboutA: 2-3 short phrases naming specific traits/habits belonging to ${people.a} that could realistically frustrate a partner day-to-day — same style.
- frictionAboutB: same, for ${people.b}.
- fullAnalysis: an in-depth narrative of no more than 4 paragraphs, written in plain prose. Do not use markdown symbols like ** or # or bullet dashes — write section titles as a short line followed by a colon. Structure it as: (1) a brief overall summary, (2) the most important alignments and gaps using their actual names, citing specific answers, (3) a short section titled "Topics worth discussing before marriage" prioritizing anything critical or where answers diverge significantly. Skip a separate closing paragraph — end directly after topic 3. IMPORTANT: insert an actual newline character, and a blank line (two newline characters) between every paragraph and before every section title, inside this JSON string value — never run paragraphs or section titles together with no separation.
Every field must be specific and reference their actual answers — avoid generic relationship advice. Keep each short-phrase list item to one sentence or less. Do not exceed the item counts given above.`,
  )
  lines.push('')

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

export default async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'content-type': 'application/json' },
    })
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'Server is missing GEMINI_API_KEY' }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    })
  }

  let payload: AnalysisRequest
  try {
    payload = await req.json()
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid request body' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    })
  }

  if (!payload?.people || !Array.isArray(payload.categories) || payload.categories.length === 0) {
    return new Response(JSON.stringify({ error: 'Missing people or categories in request' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    })
  }

  const prompt = buildPrompt(payload)
  const ai = new GoogleGenAI({ apiKey })

  let dashboard: unknown
  const errors: string[] = []

  for (const model of MODELS) {
    try {
      const result = await ai.models.generateContent({
        model,
        contents: prompt,
        config: { responseMimeType: 'application/json', responseSchema: DASHBOARD_SCHEMA },
      })
      if (result.text) {
        dashboard = JSON.parse(result.text)
        break
      }
    } catch (err) {
      errors.push(`${model}: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  if (!dashboard) {
    return new Response(
      JSON.stringify({ error: 'AI analysis failed for all models', detail: errors }),
      { status: 502, headers: { 'content-type': 'application/json' } },
    )
  }

  return new Response(JSON.stringify({ dashboard }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

export const config = { path: '/api/analyze' }
