import React, {useEffect, useRef, useState} from 'react'
import {browserAudit} from './browser-audit.js'
import {readHeaders} from './headers.js'
import './sites.css'

const pages = import.meta.env.MODE === 'pages'
const sites = [
  {id:'orbit', name:'Орбита 17', type:'Клуб астрономии'},
  {id:'pine', name:'Хвойный мыс', type:'Природный парк'}
]
const path = site => './sites/' + site.id + '/'

async function inspect(site, signal) {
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
      <div className="sitegrid">
        {sites.map(site=>{
          const result=data[site.id]
          return <article key={site.id} className={selected===site?'chosen':''}>
            <img src={'./sites/'+site.id+'.svg'} alt=""/>
            <div className="siteinfo">
              <small>{site.type}</small><h3>{site.name}</h3>
              <div className="actions"><button onClick={()=>run([site])}>Проверить</button>
                <a href={path(site)} target="_blank" rel="noopener noreferrer">Открыть сайт ↗</a></div>
              <div role="status" className={'verdict '+(result?.error||result?.count?'warn':result?.report?'ok':'')}>
                {result?.loading?'Читаю заголовки…':result?.error||(!result?'Ещё не проверен':result.count?
                  'Замечаний — '+result.count+' · высокий приоритет — '+result.high:'По правилам аудита замечаний нет')}
              </div>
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

