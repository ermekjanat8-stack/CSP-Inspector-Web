import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {browserAudit} from './src/browser-audit.js'

test('demo policies agree on Firebase, Netlify and local preview', async () => {
  const config = JSON.parse(await readFile('firebase.json', 'utf8'))
  const sections = (await readFile('public/_headers', 'utf8')).trim().split(/\r?\n(?=\/)/)
  for (const id of ['orbit','pine']) {
    const path = '/sites/'+id+'/'
    const rules = config.hosting.headers.find(r=>r.source===path+'**')
    const policy = rules.headers.find(h=>h.key==='Content-Security-Policy').value
    const block = sections.find(s=>s.startsWith(path+'*'))
    assert.equal(block.split('Content-Security-Policy:')[1].trim(), policy)
    const report = browserAudit({mode:'text',policy})
    const issues = report.policies[0].findings
    if(id==='pine') assert.equal(issues.length,0)
    else assert.ok(issues.some(f=>f.level==='high'))
  }
})

import {checkDemoHash} from './src/demo-hash.js'
for (const id of ['orbit','pine']) {
  test(id + ' authorizes the exact script but rejects a changed byte', async () => {
    const html = await readFile('public/sites/'+id+'/index.html','utf8')
    const config = JSON.parse(await readFile('firebase.json','utf8'))
    const policy = config.hosting.headers.find(r=>r.source==='/sites/'+id+'/**')
      .headers.find(h=>h.key==='Content-Security-Policy').value
    const proof = await checkDemoHash(html,policy)
    assert.ok(proof.matches)
    assert.ok(html.includes('<code>'+proof.hash+'</code>'))
    assert.ok(!policy.includes("'unsafe-inline'"))
    assert.equal((await checkDemoHash(html.replace('</script>', ' </script>'),policy)).matches,false)
  })
}
