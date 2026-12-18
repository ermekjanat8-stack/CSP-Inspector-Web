import React, {useEffect, useRef, useState} from 'react'
import {browserAudit} from './browser-audit.js'
import {readHeaders} from './headers.js'
import {checkDemoHash} from './demo-hash.js'
import {Link, useParams} from 'react-router-dom'
import './sites.css'

const pages = import.meta.env.MODE === 'pages'
const sites = [
  {id:'orbit', name:'Орбита 17', type:'Клуб астрономии'},
  {id:'pine', name:'Хвойный мыс', type:'Природный парк'}
]
const path = site => './sites/' + site.id + '/'

async function inspect(site, signal) {
  const result = await inspectPolicy(site, signal)
  try {
    const page = await fetch(path(site), {signal, mode:'same-origin', redirect:'error', credentials:'omit', cache:'no-store'})
    if (!page.ok) throw Error('HTTP '+page.status)
    result.report.http = {
      status:page.status,
      headers:['Content-Security-Policy','Content-Security-Policy-Report-Only','Content-Type','X-Content-Type-Options','Referrer-Policy','Cache-Control']
        .map(name=>[name,page.headers.get(name)])
    }
    const html = await page.text()
    const policy = pages
      ? html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/i)?.[1]
      : page.headers.get('Content-Security-Policy')
    if (pages) result.report.meta = policy
    if (!policy) throw Error('У страницы нет действующей CSP')
    result.report.scriptHash = await checkDemoHash(html, policy)
  } catch (error) {
    if (signal.aborted) throw error
    result.report.scriptHash = {error: error.message}
  }
  return result
}

async function inspectPolicy(site, signal) {
  if (pages) {
    const response=await fetch(path(site)+'policy.json',{signal,mode:'same-origin',redirect:'error',credentials:'omit'})
    if (!response.ok) throw Error('HTTP '+response.status)
    const {id,policy}=await response.json()
    if (id!==site.id || typeof policy!=='string' || !policy.trim()) throw Error('Некорректный пример CSP')
    const report=browserAudit({mode:'text',policy})
    return summarize({...report,source:'firebase.json',example:id})
  }
  const response = await fetch(path(site), {
    method:'HEAD', mode:'same-origin', credentials:'omit', redirect:'error',
    cache:'no-store', signal
  })
  if (!response.ok) throw Error('HTTP '+response.status)
  const lines = ['Content-Security-Policy','Content-Security-Policy-Report-Only']
    .filter(name=>response.headers.has(name))
    .map(name=>name+': '+response.headers.get(name))
  if (!lines.length) throw Error('В ответе нет заголовка CSP. Проверьте настройки сервера.')
  const report = browserAudit({mode:'headers', ...readHeaders(lines.join('\n'))})
  return summarize({...report,url:response.url,status:response.status})
}

function summarize(report) {
  const findings = report.policies.flatMap(p=>p.findings)
  return {report, count:findings.length,
    high:findings.filter(f=>f.level==='high').length}
}

export function DemoSites({Results}) {
  const [data,setData] = useState({})
  const [selected,setSelected] = useState(null)
  const current = useRef(null)
  useEffect(()=>()=>current.current?.abort(),[])

  async function run(targets) {
    current.current?.abort()
    const controller = new AbortController()
    current.current = controller
    setSelected(targets[0])
    setData(old=>Object.fromEntries(sites.map(s=>[s.id,targets.includes(s)?{loading:true}:old[s.id]?.loading?null:old[s.id]])))
    await Promise.all(targets.map(async site=>{
      let result
      try {result=await inspect(site,controller.signal)}
      catch(e){result={error:e.message}}
      if(!controller.signal.aborted) setData(old=>({...old,[site.id]:result}))
    }))
  }
  return <>
    <section className="panel demos">
      <div className="demoheading"><h2>Проверка учебных сайтов</h2>
        <button className="primary" onClick={()=>run(sites)}>Проверить оба</button></div>
      {pages ? <p>Здесь показан аудит двух примеров из конфигурации Firebase. GitHub Pages отдаёт их как JSON. Для проверки реальных HTTP-заголовков <a href="https://csp-inspector-ermek-20261204.web.app/#/site">откройте версию Firebase</a>.</p> : <p>Выберите один сайт или сравните оба. Проверка читает HTTP-заголовки страниц этого проекта.</p>}
      <p>Для проверки SHA-256 читаем HTML каждого выбранного сайта без выполнения кода и сравниваем хеш скрипта с правилом script-src.</p>
      <div className="sitegrid">
        {sites.map(site=>{
          const result=data[site.id]
          const proof=result?.report?.scriptHash
          return <article key={site.id} className={selected===site?'chosen':''}>
            <img src={'./sites/'+site.id+'.svg'} alt=""/>
            <div className="siteinfo">
              <small>{site.type}</small><h3>{site.name}</h3>
              <div className="actions"><button onClick={()=>run([site])}>Проверить</button>
                <a href={path(site)} target="_blank" rel="noopener noreferrer">Открыть сайт ↗</a></div>
              <div className="site-links">
                <Link to={'/site/'+site.id}>HTTP-заголовки и аудит</Link>
                <a href={path(site)+'#lab'}>Лаборатория ресурсов</a>
              </div>
              <div role="status" className={'verdict '+(result?.error||result?.count?'warn':result?.report?'ok':'')}>
                {result?.loading?'Читаю заголовки…':result?.error||(!result?'Ещё не проверен':result.count?
                  'Замечаний — '+result.count+' · высокий приоритет — '+result.high:'По правилам аудита замечаний нет')}
              </div>
              {proof && <div role="status" className={'script-proof verdict '+(proof.matches?'ok':'warn')}>
                {proof.error ? 'Не удалось проверить SHA-256 — '+proof.error :
                  proof.matches ? 'SHA-256 совпадает с хешем в CSP' : 'SHA-256 отсутствует в script-src или не совпадает'}
                {proof.hash && <code>{proof.hash}</code>}
              </div>}
              {result?.report&&<button aria-pressed={selected===site} onClick={()=>setSelected(site)}>
                {selected===site?'Отчёт показан ниже':'Показать отчёт'}</button>}
            </div>
          </article>
        })}
      </div>
    </section>
    {selected&&data[selected.id]?.report&&<section>
      <h2>Отчёт · {selected.name}</h2>
      <Results result={data[selected.id].report}/>
    </section>}
  </>
}


export function SiteDetail({Results}) {
  const {id} = useParams()
  const site = sites.find(item=>item.id===id)
  const [attempt, retry] = useState(0)
  const [state, setState] = useState(null)
  useEffect(()=>{
    if (!site) return
    const controller = new AbortController()
    setState(null)
    inspect(site,controller.signal).then(({report})=>{
      if (!controller.signal.aborted) setState({site,report})
    }).catch(error=>{
      if (!controller.signal.aborted) setState({site,error:error.message})
    })
    return ()=>controller.abort()
  },[site,attempt])
  if (!site) return <p>Учебный сайт не найден. <Link to="/site">К сравнению</Link></p>
  const result = state?.site===site ? state : null
  const report = result?.report
  const other = sites.find(item=>item!==site)
  return <>
    <section className="panel site-detail">
      <Link to="/site">← Сравнить сайты</Link>
      <h2>{site.name} · HTTP-заголовки</h2>
      <div className="actions">
        <a className="button" href={path(site)+'#lab'}>Лаборатория ресурсов</a>
        <Link to={'/site/'+other.id}>{other.name} →</Link>
        <button onClick={()=>retry(n=>n+1)} disabled={!result}>Обновить</button>
      </div>
      {!result && <p role="status">Получаем ответ сервера…</p>}
      {result?.error && <p role="alert">{result.error}</p>}
      {report && <>
        <p>{pages ? 'Ниже — реальные заголовки GET на GitHub Pages. Аудит использует снимок из JSON, а проверка SHA-256 — политику из meta.' :
          'Аудит читает CSP через HEAD. Ниже показаны заголовки GET той же страницы. По этому ответу проверяется SHA-256.'}</p>
        {report.http && <>
          <h3>GET /sites/{id}/ · HTTP {report.http.status}</h3>
          <dl>{report.http.headers.map(([name,value])=><div key={name}>
            <dt>{name}</dt><dd>{value || 'Заголовок отсутствует'}</dd>
          </div>)}</dl>
        </>}
        {report.meta && <p>Политика из HTML <code>{report.meta}</code></p>}
        <p>Content-Security-Policy задаёт ограничения. Report-Only только сообщает о нарушениях.</p>
        <strong>{report.scriptHash?.error || (report.scriptHash?.matches ? 'SHA-256 совпадает с CSP' : 'Совпадение SHA-256 не подтверждено')}</strong>
        <code>{report.scriptHash?.hash}</code>
      </>}
    </section>
    {report && <Results result={report}/>}
  </>
}
