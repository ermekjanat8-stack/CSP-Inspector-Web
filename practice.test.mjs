import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {domainSource,serialize,names} from './builder.mjs'
import {browserAudit} from './src/browser-audit.js'
test('only host sources are accepted',()=>{
 assert.equal(domainSource('HTTPS://CDN.EXAMPLE'),'https://cdn.example')
 for(const bad of ['javascript:alert(1)','ftp://a.example','a.example; script-src *','a.example/x','a.example:99999'])assert.throws(()=>domainSource(bad))
})
test('profiles have unique ids and complete directives',async()=>{
 const rows=JSON.parse(await readFile('public/profiles.json','utf8'))
 assert.equal(new Set(rows.map(p=>p.id)).size,rows.length)
 for(const row of rows){
 assert.ok(names.every(key=>key in row.directives))
 const report=browserAudit({mode:'text',policy:serialize(row.directives)})
 assert.equal(report.policies.length,1)
 }
})
test('proof permits exact content only',async()=>{
 const page=await readFile('public/proof.html','utf8')
 async function digest(s){return Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))).toString('base64')}
 const source="window.mark('matching')"
 assert.ok(page.includes(await digest(source)))
 assert.ok(!page.includes(await digest(source+' ')))
})

import {readHeaders} from './src/headers.js'
test('headers keep enforcement separate and omit unrelated data',()=>{
 const data=readHeaders("HTTP/2 200\r\nSet-Cookie: private-example\r\nCONTENT-SECURITY-POLICY: default-src 'self'\r\nContent-Security-Policy: img-src 'none'\nContent-Security-Policy-Report-Only: script-src 'none'")
 const result=browserAudit({mode:'headers',...data})
 assert.deepEqual(result.policies.map(p=>p.mode),['enforce','enforce','report'])
 assert.ok(!JSON.stringify(result).includes('private-example'))
})
test('report only does not count as enforcement',()=>{
 const data=readHeaders("content-security-policy-report-only: default-src 'none'")
 assert.equal(browserAudit({mode:'headers',...data}).headerPresent,false)
 for(const input of ['https://site.example','Content-Type: text/html','Content-Security-Policy: '])assert.throws(()=>readHeaders(input))
})
