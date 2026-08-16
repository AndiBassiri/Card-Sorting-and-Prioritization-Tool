import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey)

export const researcherAuthEmail =
  (import.meta.env.VITE_RESEARCHER_AUTH_EMAIL as string | undefined) ??
  'researcher@card-sorting.invalid'

export const supabase = createClient(
  supabaseUrl ?? 'http://127.0.0.1:54321',
  supabasePublishableKey ?? 'missing-publishable-key',
  {
    auth: {
      storage: typeof window === 'undefined' ? undefined : window.sessionStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  },
)

