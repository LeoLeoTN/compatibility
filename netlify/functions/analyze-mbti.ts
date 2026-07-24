import { GoogleGenAI, Type } from '@google/genai'
import { formatCategoriesForPrompt } from './lib/prompt-format'
import type { CategoryPayload } from './lib/prompt-format'

interface MbtiRequest {
  people: { a: string; b: string }
  mbti: { a: string; b: string }
  categories: CategoryPayload[]
  priorHeadline?: string
}

const MODELS = ['gemini-2.5-flash-lite', 'gemini-2.5-flash', 'gemini-3.5-flash']

const STRING_LIST = { type: Type.ARRAY, items: { type: Type.STRING } }

const MBTI_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    pairingHeadline: { type: Type.STRING },
    mbtiStrengths: STRING_LIST,
    mbtiFrictionPoints: STRING_LIST,
    communicationTips: STRING_LIST,
    growthAreas: STRING_LIST,
    fullMbtiAnalysis: { type: Type.STRING },
  },
  required: [
    'pairingHeadline',
    'mbtiStrengths',
    'mbtiFrictionPoints',
    'communicationTips',
    'growthAreas',
    'fullMbtiAnalysis',
  ],
}

function buildPrompt({ people, mbti, categories, priorHeadline }: MbtiRequest): string {
  const lines: string[] = []

  lines.push(
    `You are a thoughtful, warm marriage counselor. ${people.a} and ${people.b} are considering marriage. You previously analyzed their compatibility from the questionnaire answers below, and they have now also shared their MBTI personality types: ${people.a} is ${mbti.a}, ${people.b} is ${mbti.b}.`,
  )

  if (priorHeadline) {
    lines.push(`For context, here is the one-line summary of your earlier analysis of them: ${priorHeadline}`)
  }
  lines.push('')

  lines.push(
    `Here is every category, every question, and both partners' actual answers (0-10 scale for slider questions where the meaning of 0 and 10 is given, or free text for open questions):`,
  )
  lines.push('')
  lines.push(formatCategoriesForPrompt(people, categories))

  lines.push(
    `Now go deeper using their MBTI types as a lens laid ON TOP OF their actual answers above. Return a JSON object matching the given schema. Be concise — this must generate quickly, but every field must be grounded in a specific answer or pattern from above, explained through how their ${mbti.a}/${mbti.b} cognitive functions likely produced it — never generic MBTI pairing trivia that could apply to any couple with these types. Field guidance:
- pairingHeadline: one sentence naming the ${mbti.a} + ${mbti.b} pairing dynamic, tying it to something specific about these two from their answers.
- mbtiStrengths: 2-3 short phrases — real strengths visible in their answers, explained through their MBTI lens.
- mbtiFrictionPoints: 2-3 short phrases — real friction points or gaps visible in their answers (prioritize anything critical/dealbreaker or where sliders diverge a lot), explained through their MBTI lens.
- communicationTips: 2-3 concrete, practical tips tailored to how these two specific types process information and conflict, referencing what they actually said about how they argue, apologize, or need space.
- growthAreas: 2-3 short phrases on personal growth areas for each of them individually, each grounded in a specific answer and informed by their type.
- fullMbtiAnalysis: an in-depth narrative of no more than 3 paragraphs in plain prose, no markdown symbols like ** or # or bullet dashes. Cite specific answers and categories by name, and explain how their cognitive functions interact day to day around those real topics — go beyond a plain compatibility read. Use their real names throughout. IMPORTANT: insert an actual newline character, and a blank line (two newline characters) between every paragraph, inside this JSON string value — never run paragraphs together with no separation.
Every field must reference their actual answers — avoid generic relationship or MBTI advice. Do not exceed the item counts given above.`,
  )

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

  let payload: MbtiRequest
  try {
    payload = await req.json()
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid request body' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    })
  }

  if (
    !payload?.people ||
    !payload?.mbti?.a ||
    !payload?.mbti?.b ||
    !Array.isArray(payload.categories) ||
    payload.categories.length === 0
  ) {
    return new Response(JSON.stringify({ error: 'Missing people, MBTI types, or categories in request' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    })
  }

  const prompt = buildPrompt(payload)
  const ai = new GoogleGenAI({ apiKey })

  let mbtiResult: unknown
  const errors: string[] = []

  for (const model of MODELS) {
    try {
      const result = await ai.models.generateContent({
        model,
        contents: prompt,
        config: { responseMimeType: 'application/json', responseSchema: MBTI_SCHEMA },
      })
      if (result.text) {
        mbtiResult = JSON.parse(result.text)
        break
      }
    } catch (err) {
      errors.push(`${model}: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  if (!mbtiResult) {
    return new Response(
      JSON.stringify({ error: 'AI analysis failed for all models', detail: errors }),
      { status: 502, headers: { 'content-type': 'application/json' } },
    )
  }

  return new Response(JSON.stringify({ mbti: mbtiResult }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

export const config = { path: '/api/analyze-mbti' }
