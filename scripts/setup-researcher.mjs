import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL
const secretKey = process.env.SUPABASE_SECRET_KEY
const email = (process.env.RESEARCHER_AUTH_EMAIL ?? '').trim().toLowerCase()
const password = process.env.RESEARCHER_PASSWORD

if (!supabaseUrl || !secretKey || !email || !password) {
  console.error(
    'Set SUPABASE_URL, SUPABASE_SECRET_KEY, RESEARCHER_AUTH_EMAIL, and RESEARCHER_PASSWORD.',
  )
  process.exit(1)
}

if (password.length < 8) {
  console.error('RESEARCHER_PASSWORD must contain at least 8 characters.')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, secretKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

let researcher = null
let page = 1

while (!researcher) {
  const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 })
  if (error) throw error

  researcher = data.users.find(user => user.email?.toLowerCase() === email) ?? null
  if (researcher || data.users.length < 1000) break
  page += 1
}

if (researcher) {
  const { error } = await supabase.auth.admin.updateUserById(researcher.id, {
    email,
    password,
    email_confirm: true,
    app_metadata: { ...researcher.app_metadata, role: 'researcher' },
  })
  if (error) throw error
  console.log(`Updated researcher ${email}.`)
} else {
  const { error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { role: 'researcher' },
  })
  if (error) throw error
  console.log(`Created researcher ${email}.`)
}

