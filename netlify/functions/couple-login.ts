import { getSupabase, verifyPin } from './lib/couple-db'
import type { CoupleRow } from './lib/couple-db'

interface LoginRequest {
  code: string
  pin: string
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

export default async (req: Request) => {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405)
  }

  let payload: LoginRequest
  try {
    payload = await req.json()
  } catch {
    return jsonResponse({ error: 'Invalid request body' }, 400)
  }

  const code = payload?.code?.trim().toUpperCase()
  const pin = payload?.pin?.trim()
  if (!code || !pin) {
    return jsonResponse({ error: 'Missing code or PIN' }, 400)
  }

  let supabase: ReturnType<typeof getSupabase>
  try {
    supabase = getSupabase()
  } catch (err) {
    return jsonResponse({ error: err instanceof Error ? err.message : 'Server misconfigured' }, 500)
  }

  const { data, error } = await supabase
    .from('couples')
    .select('*')
    .eq('code', code)
    .maybeSingle<CoupleRow>()

  if (error) {
    return jsonResponse({ error: 'Lookup failed', detail: error.message }, 500)
  }
  if (!data) {
    return jsonResponse({ error: 'No couple found with that code' }, 404)
  }
  if (!verifyPin(pin, data.pin_hash, data.pin_salt)) {
    return jsonResponse({ error: 'Incorrect PIN' }, 401)
  }

  return jsonResponse({
    people: data.people,
    answers: data.answers,
    reflections: data.reflections,
    customContent: data.custom_content,
    disabledContent: data.disabled_content,
    aiDashboard: data.ai_dashboard,
    aiMbtiTypes: data.ai_mbti_types,
    aiMbtiResult: data.ai_mbti_result,
  })
}

export const config = { path: '/api/couple-login' }
