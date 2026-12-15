import { createClient } from '@supabase/supabase-js'

const supabaseUrl =
'https://llxrilhuxrajtdqwowlj.supabase.co'

const supabaseKey =
'sb_publishable_1WCAWThn90ZxHMJC6FObVA_EsDUAU26'

export const supabase =
createClient(
  supabaseUrl,
  supabaseKey
)
