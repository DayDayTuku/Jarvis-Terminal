'use client'

import { useState, useEffect } from 'react'
import { isAdmin } from '../lib/auth'
import { useRouter } from 'next/navigation'
import { createClient } from '../utils/supabase/client'
import AdminAnalyticsLink from './AdminAnalyticsLink'

export default function SettingsLogout() {
  const router = useRouter()
  const [loggingOut, setLoggingOut] = useState(false)
  const [error, setError] = useState('')

  const handleLogout = async () => {
    setLoggingOut(true)
    setError('')
    const { error: signOutError } = await createClient().auth.signOut()
    if (signOutError) {
      setError('LOG OUT FAILED · PLEASE TRY AGAIN')
      setLoggingOut(false)
      return
    }
    router.replace('/access')
    router.refresh()
  }

  return <>
    <MemberSettings />
    <AdminAnalyticsLink />
    <div className="setting-block">
      <h3>ACCOUNT</h3>
      <p>End this Jarvis session on this device.</p>
      {error && <p role="alert">{error}</p>}
      <button type="button" className="primary-button full" onClick={handleLogout} disabled={loggingOut}>
        {loggingOut ? 'SIGNING OUT…' : 'LOG OUT'}
      </button>
    </div>
  </>
}

function MemberSettings() {
  const [admin, setAdmin] = useState(false)
  const [username, setUsername] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const client = createClient()
    client.auth.getUser().then(async ({data}) => {
      setAdmin(isAdmin(data.user))
      if (!data.user) throw Error()
      const result = await client.from('jarvis_handles').select('username').eq('user_id', data.user.id).maybeSingle()
      if (result.error) throw result.error
      setUsername(result.data?.username ?? '')
      setLoaded(true)
    }).catch(() => setMessage('Username storage unavailable.'))
  }, [])

  const inputStyle = {width:'100%', padding:10, background:'var(--panel)', color:'inherit', border:'1px solid var(--line-strong)', marginBottom:10}
  return <section className="setting-block">
    <h3>PROFILE</h3>
    <p>Sign in with your email. Choose a unique username using 3–24 letters, numbers or underscores.</p>
    <form onSubmit={async event => {
      event.preventDefault()
      setBusy(true)
      try {
        const {error} = await createClient().from('jarvis_handles').upsert({username})
        setMessage(error?.code === '23505' ? 'Username already taken.' : error ? 'Could not save username.' : 'Username saved.')
      } catch { setMessage('Could not save username.') }
      finally { setBusy(false) }
    }}>
      <input aria-label="Username" style={inputStyle} disabled={!loaded || busy} value={username} onChange={e=>setUsername(e.target.value.toLowerCase())} required pattern="[a-z0-9_]{3,24}" />
      <button className="primary-button full" disabled={!loaded || busy}>SAVE USERNAME</button>
    </form>
    {admin && <form style={{marginTop:20}} onSubmit={async event => {
      event.preventDefault()
      const form = event.currentTarget
      const email = new FormData(form).get('email')
      setBusy(true)
      try {
        const response = await fetch('/api/admin/invite',{method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({email})})
        const result = await response.json() as {ok?:boolean,error?:string}
        if (response.ok && result.ok) {
          setMessage('Invitation sent to ' + email)
          form.reset()
        } else setMessage(result.error || 'Invitation failed.')
      } catch { setMessage('Could not confirm invitation delivery.') }
      finally { setBusy(false) }
    }}>
      <h3>ADD MEMBER BY EMAIL</h3>
      <input name="email" aria-label="Member email" type="email" placeholder="name@example.com" style={inputStyle} required />
      <button className="primary-button full" disabled={busy}>SEND INVITATION</button>
    </form>}
    <p role="status">{message}</p>
  </section>
}
