import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {randomUUID} from 'node:crypto'

function setup(hostname, page, localStorage, navigator={userAgent:'Windows NT'}) {
  const window = new EventTarget()
  window.top = window
  const writes = []
  const location = {hostname,hash:'',search:'?private=hidden'}
  runInNewContext(readFileSync('public/visits.js','utf8'), {
    window, location, navigator, localStorage, crypto:{randomUUID},
    document:{currentScript:{dataset:{page}}},
    fetch:async (url,options)=>{
      writes.push(JSON.parse(options.body).writes[0])
      return {ok:true}
    }
  })
  return {window,location,writes}
}
test('only published routes are logged, with server timestamps and no query',()=>{
  const {window,writes}=setup('csp-inspector-ermek-20261204.web.app')
  for(const detail of ['/audit','/site/secret','/audit'])
    window.dispatchEvent(new CustomEvent('csp-route',{detail}))
  assert.equal(writes.length,2)
  assert.notEqual(writes[0].update.name,writes[1].update.name)
  const {userId,device,...rest}=writes[0].update.fields
  assert.deepEqual(rest,{page:{stringValue:'/audit'},hosting:{stringValue:'firebase'}})
  assert.equal(device.stringValue,'computer')
  assert.equal(userId.stringValue,writes[1].update.fields.userId.stringValue)
  assert.equal(writes[0].updateTransforms[0].setToServerValue,'REQUEST_TIME')
  assert.equal(writes[0].currentDocument.exists,false)
})
test('static sites log their lab separately and local preview stays quiet',()=>{
  const {window,writes,location}=setup('ermekjanat8-stack.github.io','/sites/pine/')
  location.hash='#lab'
  window.dispatchEvent(new Event('hashchange'))
  assert.deepEqual(writes.map(w=>w.update.fields.page.stringValue),['/sites/pine/','/sites/pine/#lab'])
  assert.equal(setup('localhost','/sites/pine/').writes.length,0)
})
test('browser ID persists across pages and resets after storage is cleared',()=>{
  let saved='invalid'
  const storage={getItem:()=>saved,setItem:(_,v)=>{saved=v}}
  const visit=(ua,touch=0)=>setup('ermekjanat8-stack.github.io','/sites/orbit/',storage,
    {userAgent:ua,maxTouchPoints:touch}).writes[0].update.fields
  const first=visit('Android Mobile')
  assert.equal(first.device.stringValue,'phone')
  assert.match(first.userId.stringValue,/^[0-9a-f-]{36}$/)
  const next=visit('Macintosh',5)
  assert.equal(next.device.stringValue,'tablet')
  assert.equal(first.userId.stringValue,next.userId.stringValue)
  saved=null
  assert.notEqual(first.userId.stringValue,visit('Windows NT').userId.stringValue)
  assert.equal(visit('').device.stringValue,'unknown')
})
