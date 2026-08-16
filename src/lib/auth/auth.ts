import { researcherAuthEmail, supabase } from '@/lib/supabase/client'

function isResearcherRole(value: unknown): boolean {
  return typeof value === 'object' && value !== null && 'role' in value && value.role === 'researcher'
}

export async function login(password: string): Promise<boolean> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: researcherAuthEmail,
    password,
  })

  if (error || !data.user || !isResearcherRole(data.user.app_metadata)) return false
  return true
}

export async function logout(): Promise<void> {
  await supabase.auth.signOut()
}

export async function isAuthenticated(): Promise<boolean> {
  const { data, error } = await supabase.auth.getUser()
  return !error && Boolean(data.user) && isResearcherRole(data.user?.app_metadata)
}
