import test from 'node:test'
import assert from 'node:assert/strict'
import {loadProfiles} from './src/profiles.js'
import profiles from './public/profiles.json' with {type:'json'}

test('Firestore restores all three profiles in display order', async () => {
  const fields = Object.fromEntries(profiles.map(p=>[p.id,{mapValue:{fields:{
    name:{stringValue:p.name},description:{stringValue:p.description},
    directives:{stringValue:JSON.stringify(p.directives)}
  }}}]))
  const result = await loadProfiles(new AbortController().signal,async()=>Response.json({fields}))
  assert.equal(result.source,'Cloud Firestore')
  assert.deepEqual(result.data,profiles)
})
test('offline and malformed Firestore responses use local profiles', async () => {
  for(const status of [403,200]){
    const result = await loadProfiles(new AbortController().signal, async url=>
      url==='./profiles.json'?Response.json(profiles):Response.json({fields:{}},{status}))
    assert.deepEqual(result.data,profiles)
    assert.match(result.source,/profiles.json/)
  }
})
