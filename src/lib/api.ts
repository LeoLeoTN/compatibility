import type { DashboardResult, MbtiResult } from './analysisTypes'

async function postJson<T>(url: string, payload: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const raw = await res.text()
  let data: { error?: string; detail?: unknown } & Record<string, unknown>
  try {
    data = JSON.parse(raw)
  } catch {
    throw new Error(
      res.ok
        ? 'The AI response was cut off before it finished — please try again.'
        : `Request failed (${res.status}). The AI took too long to respond — please try again.`,
    )
  }
  if (!res.ok) {
    throw new Error(data.error || 'Request failed')
  }
  return data as T
}

export async function requestAnalysis(payload: unknown): Promise<DashboardResult> {
  const data = await postJson<{ dashboard: DashboardResult }>('/api/analyze', payload)
  return data.dashboard
}

export async function requestMbtiAnalysis(payload: unknown): Promise<MbtiResult> {
  const data = await postJson<{ mbti: MbtiResult }>('/api/analyze-mbti', payload)
  return data.mbti
}
