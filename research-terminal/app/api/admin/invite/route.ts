import { createClient } from '@/utils/supabase/server';
import { createClient as adminClient } from '@supabase/supabase-js';
import { isAdmin } from '@/lib/auth';

export async function POST(request: Request) {
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!isAdmin(user)) return Response.json({}, {status:403});
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    return Response.json({}, {status:415});
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return Response.json({error:'Check the email address.'}, {status:400});
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return Response.json({error:'Invitations are unavailable.'}, {status:503});
  const admin = adminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession:false, autoRefreshToken:false }
  });
  const origin = process.env.NEXT_PUBLIC_SITE_URL || 'https://jarvis-terminal-eight.vercel.app';
  const {error} = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: new URL('/access/invite', origin).href
  });
  return error ? Response.json({error:error.message}, {status:400}) : Response.json({ok:true});
}
