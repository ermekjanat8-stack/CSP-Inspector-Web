import {names} from '../builder.mjs'

const url = 'https://firestore.googleapis.com/v1/projects/csp-inspector-ermek-20261204/databases/(default)/documents/publicProfiles/current'
const ids = ['strict', 'analytics', 'bad']

function decode(fields) {
  return ids.map(id => {
    const data = fields[id].mapValue.fields
    const name = data.name.stringValue
    const description = data.description.stringValue
    const directives = JSON.parse(data.directives.stringValue)
    if (!name || !description || !names.every(key => {
      const list = directives[key]
      return list === null || (Array.isArray(list) && list.every(value =>
        typeof value === 'string' && !/[<>"\\;,\s]/.test(value)))
    })) throw Error('Неверный формат профиля')
    return {id, name, description, directives}
  })
}

export async function loadProfiles(signal, request = fetch) {
  try {
    const response = await request(url, {
      signal: AbortSignal.any([signal, AbortSignal.timeout(4500)]),
      credentials: 'omit', redirect: 'error', cache: 'no-store'
    })
    if (!response.ok) throw Error('HTTP '+response.status)
    return {data:decode((await response.json()).fields),source:'Cloud Firestore'}
  } catch (error) {
    if (signal.aborted) throw error
    const response = await request('./profiles.json', {signal})
    if (!response.ok) throw Error('HTTP '+response.status)
    return {data:await response.json(),source:'резервный файл profiles.json'}
  }
}
