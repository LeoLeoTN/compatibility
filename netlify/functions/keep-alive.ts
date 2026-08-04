import { getSupabase } from './lib/couple-db'

// Supabase pauses free-tier projects after ~7 days with no activity, which makes
// every couple-login/couple-sync call fail with a 500 until the project is
// restored by hand. This runs on a schedule purely so the project never sits
// idle long enough to be paused — a HEAD count is the cheapest request that
// still registers as activity, and it returns no row data.
export default async () => {
  try {
    const { count, error } = await getSupabase()
      .from('couples')
      .select('code', { head: true, count: 'exact' })

    if (error) {
      console.error('keep-alive: query failed', error.message)
      return
    }
    console.log(`keep-alive: ok, ${count} couples`)
  } catch (err) {
    console.error('keep-alive:', err instanceof Error ? err.message : String(err))
  }
}

// 06:00 UTC daily — well inside Supabase's ~7-day idle window, and ~30 function
// invocations a month against a free-tier allowance of 125k.
export const config = { schedule: '0 6 * * *' }
