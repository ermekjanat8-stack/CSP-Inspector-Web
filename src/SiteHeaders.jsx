import {DemoSites} from './DemoSites.jsx'
import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { readHeaders } from './headers.js'
import { browserAudit } from './browser-audit.js'

const example = "Content-Security-Policy: default-src 'self'; script-src 'self'; frame-ancestors 'none'\nContent-Security-Policy-Report-Only: default-src 'none'"

export function SiteHeaders({Results}) {
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  const [report, setReport] = useState(null)
  function edit(text) {
    setInput(text)
    setError('')
    setReport(null)
  }
  function check(text) {
    edit('')
    try {
      const headers = readHeaders(text)
      setReport(browserAudit({mode:'headers', ...headers}))
    } catch (e) { setError(e.message) }
  }
  return <><DemoSites Results={Results}/><details className="panel manual"><summary>Вставить заголовки вручную</summary>
    <section>
      <h2>Проверка CSP другой страницы</h2>
      <p>Проверка по заголовкам ответа. Приложение не открывает сайт и ничего ему не отправляет.</p>
      <ol>
        <li>Откройте страницу в Edge или Chrome. Нажмите F12 → Network (Сеть) → F5.</li>
        <li>Выберите Doc и основной документ. В Headers → Response Headers найдите Content-Security-Policy и, если есть, Content-Security-Policy-Report-Only.</li>
        <li>Скопируйте только эти строки вместе с названиями. Не копируйте cookie и данные авторизации. Если есть только значение, используйте <Link to="/audit">текстовый аудит</Link>.</li>
      </ol>
      <form onSubmit={e=>{e.preventDefault();check(input)}}>
        <label htmlFor="headers">Заголовки ответа, каждый с новой строки</label>
        <textarea id="headers" rows={5} spellCheck={false} autoComplete="off" placeholder={example} value={input} onChange={e=>edit(e.target.value)}
          onPaste={e=>{
            const text=e.clipboardData.getData('text/plain')
            if(!text.includes(':'))return
            e.preventDefault()
            const lines=text.split(/\r?\n/).filter(line=>/^\s*content-security-policy(?:-report-only)?\s*:/i.test(line))
            if(lines.length) edit([input.trim(),...lines].filter(Boolean).join('\n'))
            else setError('Нет строк с именем заголовка CSP. Для одного значения выберите «Аудит».')
          }}/>
        <div className="actions">
          <button className="primary" disabled={!input.trim()}>Проверить CSP</button>
          <button type="button" onClick={()=>edit(example)}>Подставить пример</button>
          <button type="button" onClick={()=>edit('')}>Очистить</button>
        </div>
      </form>
      {error && <p role="alert">{error}</p>}
      {report && <p role="status">{report.headerPresent?'В фрагменте есть действующая политика.':'В фрагменте только Report-Only. Этот режим не блокирует ресурсы.'} Политик в отчёте — {report.policies.length}.</p>}
    </section>
    {report && <Results result={report}/>}</details>
  </>
}

