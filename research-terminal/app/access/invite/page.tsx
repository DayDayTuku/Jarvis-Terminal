'use client';
import {useEffect, useState} from 'react';
import {createClient} from '../../../utils/supabase/client';

export default function Invite() {
  const [ready,setReady] = useState(false);
  const [message,setMessage] = useState('Checking invitation…');
  const [busy,setBusy] = useState(false);
  useEffect(() => {
    const hash = new URLSearchParams(location.hash.slice(1));
    const access_token = hash.get('access_token');
    const refresh_token = hash.get('refresh_token');
    if (hash.get('type') !== 'invite' || !access_token || !refresh_token) {
      setMessage('Open a valid invitation from your email.');
      return;
    }
    const client = createClient();
    client.auth.setSession({access_token,refresh_token}).then(({data,error})=>{
      history.replaceState(null,'',location.pathname);
      if (error || !data.user) return setMessage('Invitation expired. Contact your admin.');
      setMessage('Choose a password for ' + data.user.email);
      setReady(true);
    }).catch(()=>setMessage('Unable to verify invitation. Please reopen the link.'));
  },[]);
  return <main className="access-page"><section className="access-card">
    <h1>Join Jarvis</h1><p role="status">{message}</p>
    {ready && <form onSubmit={async event=>{
      event.preventDefault();
      const password = String(new FormData(event.currentTarget).get('password'));
      setBusy(true);
      try {
        const {error} = await createClient().auth.updateUser({password});
        if (error) setMessage(error.message);
        else location.replace('/');
      } catch { setMessage('Unable to save password. Try again.'); }
      finally { setBusy(false); }
    }}>
      <input aria-label="New password" name="password" type="password" autoComplete="new-password" minLength={10} required />
      <button disabled={busy}>Set password and enter</button>
    </form>}
    <a href="/access">Back to sign in</a>
  </section></main>
}
