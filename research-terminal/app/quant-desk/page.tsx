import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { isAdmin } from '@/lib/auth'

export const dynamic = 'force-dynamic'

type Rows = string[][]
type Report = {
  phase:string; summary:string; tests:number; passed:number; companies:number|null; years:number|null; gaps:number|null
  spent:number; budget:number; trials:number; rejected:number; revision:string
  roadmap:Rows; agents:Rows; coverage:Rows; logs:Rows; experiments:Rows
}

const css = `
.qd{background:#090e14;color:#e5edf5;min-height:100dvh;line-height:1.55;font-size:12px;padding:24px clamp(14px,4vw,70px) 60px;overflow-wrap:anywhere}
.qd>div{max-width:1250px;margin:auto}.qd a{color:#71baff;text-decoration:none}.qd a:hover{text-decoration:underline}
.qd nav,.qd header,.qd summary,.qd .row{display:flex;justify-content:space-between;align-items:center;gap:12px}
.qd nav,.qd header{flex-wrap:wrap}.qd nav{padding-bottom:16px;border-bottom:1px solid #263442}.qd header{padding:24px 0}
.qd h1,.qd strong{font-family:var(--font-geist-sans),Arial,sans-serif;font-weight:600;letter-spacing:-.035em}.qd h1{font-size:clamp(30px,5vw,48px);margin:0;line-height:1.2}
.qd small,.qd h2,.qd nav,.qd label{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#96a9bc}.qd h2{margin:0 0 14px;color:#bbcee0}
.qd p{color:#adbece;margin:6px 0;line-height:1.6}.qd .band{padding:16px 20px;border-left:3px solid #f6ba63;background:#1d1b18;margin-bottom:16px}
.qd .stats,.qd .cols{display:grid;gap:12px;grid-template-columns:repeat(4,minmax(0,1fr));margin-bottom:12px}.qd .cols{grid-template-columns:1.3fr 1fr}
.qd article,.qd section{min-width:0;background:#0e161f;border:1px solid #253342;padding:18px}.qd strong{display:block;font-size:30px;margin:5px 0}.qd .row,.qd details{padding:12px 0;border-top:1px solid #202e3c}
.qd summary{cursor:pointer}.qd summary:hover{color:#73bdff}.qd b{color:#71baff;font-weight:500}.qd em{font-style:normal;font-size:11px;text-transform:uppercase;color:#9aafc2}
.qd [data-state=Complete],.qd [data-state=PASS],.qd .good{color:#5dd7ae}.qd [data-state=Blocked],.qd [data-state=BLOCKED],.qd .warn{color:#f6ba63}
.qd .row>span{flex:1}.qd progress{width:100%;height:6px;accent-color:#5dd7ae}.qd section+section{margin-top:12px}.qd .stamp{text-align:right}.qd .log{align-items:baseline}.qd .log em{min-width:62px}
main.qd nav{padding-right:46px}main.qd summary b:before{content:'＋ '}main.qd details[open] summary b:before{content:'− '}
html[data-theme=light] main.qd article,html[data-theme=light] main.qd section{background:#fffefa;border-color:#d3d6d7}
html[data-theme=light] main.qd .band{background:#fff4dd;border-color:#ab5800}
html[data-theme=light] main.qd :is(nav,details,.row){border-color:#d3d6d7}
html[data-theme=light] main.qd :is(h2,summary,strong,.row span){color:#18222d!important}
html[data-theme=light] main.qd :is(nav,small,p,em){color:#485968!important}
html[data-theme=light] main.qd :is(b,a){color:#115d98!important}
html[data-theme=light] main.qd :is([data-state=Complete],[data-state=PASS],.good){color:#006c50!important}
html[data-theme=light] main.qd :is([data-state=Blocked],[data-state=BLOCKED],.warn){color:#924400!important}
html[data-theme=light] main.qd progress{accent-color:#006c50}
@media(max-width:550px){.qd nav span{display:none}.qd strong{font-size:24px}.qd nav{letter-spacing:0}}
@media(max-width:800px){.qd .cols{grid-template-columns:1fr}.qd .stats{grid-template-columns:repeat(2,minmax(0,1fr))}.qd .stamp{text-align:left}.qd article,.qd section{padding:13px}.qd .row{flex-wrap:wrap}}
`

async function readLibrary(db: Awaited<ReturnType<typeof createClient>>, owner: string) {
  try {
    const {data,error} = await db.from('jarvis_desk_library')
      .select('code,revision,published_at,title,thesis,protocol,evidence,challenge,blockers')
      .eq('owner_id',owner).order('published_at',{ascending:false}).limit(25)
    return error ? null : data
  } catch {
    return null
  }
}

function snapshotExpired(date: Date) {
  return Date.now() - date.getTime() > 86400000
}

export default async function QuantDesk() {
  const db = await createClient()
  const {data:{user}} = await db.auth.getUser()
  if (!user || !isAdmin(user)) notFound()
  const {data,error} = await db.from('jarvis_desk_status').select('recorded_at,report').eq('owner_id',user.id).order('recorded_at',{ascending:false}).limit(1).maybeSingle()
  if (!data || error) return <main className="qd"><style>{css}</style><Link href="/">← Jarvis</Link><h1>Quant Desk</h1><p>{error?'Report unavailable. Retry later.':'No released report for this account.'}</p></main>
  const r = data.report as Report
  const date = new Date(data.recorded_at)
  const library = await readLibrary(db, user.id)
  const old = snapshotExpired(date)
  const stamp = date.toLocaleString('en-GB',{timeZone:'Asia/Jakarta',dateStyle:'medium',timeStyle:'short'})
  return <main className="qd"><style>{css}</style><div>
    <nav><Link href="/">← Jarvis / Terminal</Link><span>Private research &nbsp; / &nbsp; IDX</span><a href="?refresh=1" rel="nofollow">Refresh report ↻</a></nav>
    <header><div><small>Research operations</small><h1>Quant Desk</h1></div><div className="stamp"><b className={old?'warn':''}>{old?'Stale snapshot · over 24h':'Released snapshot'}</b><p>{stamp} WIB · {r.revision}</p></div></header>
    <div className="band"><b className="warn">{r.phase}</b><p>{r.summary}</p></div>
    <div className="stats">
      <article><small>System checks</small><strong className={r.passed===r.tests?'good':'warn'}>{r.passed} / {r.tests}</strong><progress aria-label="Passed tests" value={r.passed} max={r.tests||1}/></article>
      <article><small>IDX universe</small><strong>{r.companies??'—'}</strong><p>{r.companies===null?'Coverage unmeasured':'Companies verified'}</p></article>
      <article><small>Research trials</small><strong>{r.trials}</strong><p>{r.rejected} rejected · excludes fixtures</p></article>
      <article><small>Incremental spend</small><strong>USD {r.spent}</strong><p>Budget USD {r.budget} · reported</p></article>
    </div>
    <section style={{marginBottom:12}} aria-label="Private research library">
      <h2>Research library · Latest drafts</h2>
      {library === null ? <p>Library unavailable. Snapshot remains readable.</p> : !library.length ? <p>No drafts released.</p> : library.map(paper => (
        <details key={paper.code + ':' + paper.revision}>
          <summary><span>{paper.code} · {paper.title}</span><em className="warn">Unvalidated</em></summary>
          <p>Revision {paper.revision} · {new Date(paper.published_at).toLocaleString('en-GB',{timeZone:'Asia/Jakarta'})} WIB</p>
          <b>Hypothesis</b><p>{paper.thesis}</p>
          <b>Proposed test</b><p>{paper.protocol}</p>
          <b>Evidence and limits</b><p>{paper.evidence}</p>
          <b>What could disprove it</b><p>{paper.challenge}</p>
          <b className="warn">Testing blocked</b><p>{paper.blockers}</p>
        </details>
      ))}
    </section>
    <div className="cols"><div>
      <section><h2>01 / Development roadmap</h2>{r.roadmap.map(([name,state,note],i)=><details key={name} open={state==='Blocked'}><summary><span><b>{i+1}.</b> {name}</span><em data-state={state}>{state}</em></summary><p>{note}</p></details>)}</section>
      <section><h2>02 / Execution log</h2>{r.logs.map(([state,text],i)=><div className="row log" key={i}><em data-state={state}>{state}</em><span>{text}</span></div>)}</section>
    </div><div>
      <section><h2>03 / Data coverage</h2><p>Years covered {r.years??'—'} · Missing observations {r.gaps??'—'}</p>{r.coverage.map(([name,source,state])=><div className="row" key={name}><span>{name}<br/><small>{source}</small></span><em data-state={state}>{state}</em></div>)}</section>
      <section><h2>04 / Agent status</h2>{r.agents.map(([name,state])=><div className="row" key={name}><span>{name}</span><em data-state={state}>{state}</em></div>)}</section>
    </div></div>
    <section><h2>05 / Experiment registry</h2>{r.experiments.length?r.experiments.map(([id,name,state,reason])=><details key={id}><summary><span>{id} · {name}</span><em>{state}</em></summary><p>{reason}</p></details>):<p>No research trials published. Synthetic test failures stay separate from investment results.</p>}</section>
    <p>Read-only · Refresh retrieves the latest published snapshot. Local changes require a new release. Dashes indicate unmeasured values.</p>
  </div></main>
}
