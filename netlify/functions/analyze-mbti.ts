import { GoogleGenAI, Type } from '@google/genai'

interface MbtiRequest {
  people: { a: string; b: string }
  mbti: { a: string; b: string }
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

function buildPrompt({ people, mbti, priorHeadline }: MbtiRequest): string {
  const lines: string[] = []

  lines.push(
    `You previously analyzed the marriage compatibility of ${people.a} and ${people.b} based on their questionnaire answers. They have now also shared their MBTI personality types: ${people.a} is ${mbti.a}, ${people.b} is ${mbti.b}.`,
  )

  if (priorHeadline) {
    lines.push(`For context, here is the one-line summary of your earlier analysis of them: ${priorHeadline}`)
    lines.push('')
  }

  lines.push(
    `Now go deeper using their MBTI types as additional lens. Return a JSON object matching the given schema. Be concise — this must generate quickly. Field guidance:
- pairingHeadline: one sentence naming the ${mbti.a} + ${mbti.b} pairing dynamic in plain language (no jargon-only answer, explain briefly what it means for them).
- mbtiStrengths: 2-3 short phrases on strengths this specific type pairing brings.
- mbtiFrictionPoints: 2-3 short phrases on friction points typical of this type pairing.
- communicationTips: 2-3 concrete, practical communication tips tailored to how these two specific types process information and conflict.
- growthAreas: 2-3 short phrases on personal growth areas for each of them individually, informed by their type.
- fullMbtiAnalysis: an in-depth narrative of no more than 2 paragraphs in plain prose, no markdown symbols like ** or # or bullet dashes. Explain how their MBTI cognitive functions interact day to day, and where it adds something new beyond a plain compatibility read. Use their real names throughout. IMPORTANT: insert an actual newline character, and a blank line (two newline characters) between every paragraph, inside this JSON string value — never run paragraphs together with no separation.
Be specific to these two real people, not generic MBTI pairing trivia. Do not exceed the item counts given above.`,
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

  if (!payload?.people || !payload?.mbti?.a || !payload?.mbti?.b) {
    return new Response(JSON.stringify({ error: 'Missing people or MBTI types in request' }), {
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
