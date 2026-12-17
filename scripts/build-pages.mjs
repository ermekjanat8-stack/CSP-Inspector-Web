import {readFile, writeFile} from 'node:fs/promises'
import {build} from 'vite'

await build({mode:'pages'})
const config=JSON.parse(await readFile('firebase.json','utf8'))
for(const id of ['orbit','pine']){
  const site=config.hosting.headers.find(entry=>entry.source==='/sites/'+id+'/**')
  const policy=site?.headers.find(h=>h.key==='Content-Security-Policy')?.value
  if(!policy || /[<>"&]/.test(policy)) throw Error('Проверьте политику '+id)
  const folder='dist/sites/'+id+'/'
  await writeFile(folder+'policy.json',JSON.stringify({id,policy})+'\n')
  // The frame-ancestors directive only applies in a response header.
  const meta=policy.split(';').filter(v=>!v.trim().startsWith('frame-ancestors ')).join(';')
  const html=await readFile(folder+'index.html','utf8')
  await writeFile(folder+'index.html',html.replace('<title>', '<meta http-equiv="Content-Security-Policy" content="'+meta+'"><title>'))
}
await writeFile('dist/.nojekyll','')
