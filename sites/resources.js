const run = document.querySelector('#run-resources')
const list = document.querySelector('#resource-log')
const rows = new Map()
const tests = {
  script: 'Скрипт с точным SHA-256',
  changed: 'Тот же код с пробелом',
  style: 'Встроенный стиль',
  image: 'Изображение сайта',
  connect: 'Запрос профилей JSON'
}
function record(key, message) {
  const row = rows.get(key)
  if (row && !row.dataset.blocked) row.textContent = message
}
document.addEventListener('securitypolicyviolation', event => {
  if (event.disposition !== 'enforce') return
  const key = {script:'changed', style:'style', img:'image', connect:'connect'}[event.effectiveDirective.split('-')[0]]
  if (!rows.has(key)) return
  record(key, 'Запрещено CSP · ' + event.effectiveDirective)
  rows.get(key).dataset.blocked = 'true'
})
run.addEventListener('click', async () => {
  if (rows.size) return location.reload()
  run.textContent = 'Сбросить результаты'
  for (const [key, label] of Object.entries(tests)) {
    const title = document.createElement('dt')
    const result = document.createElement('dd')
    title.textContent = label
    list.append(title, result)
    rows.set(key, result)
    record(key, 'Проверка…')
  }
  const status = document.querySelector('#demo-status')
  const original = status.textContent
  record('script', original.includes('Скрипт выполнен.') ? 'Выполнен' : 'Выполнение не подтверждено')
  status.textContent = ''
  const changed = document.createElement('script')
  changed.textContent = document.querySelector('#demo-script').textContent + ' '
  document.body.append(changed)
  record('changed', status.textContent ? 'Выполнен' : 'Выполнение не подтверждено')
  status.textContent = original
  changed.remove()
  const css = document.createElement('style')
  css.textContent = 'body { --resource-test: yes }'
  document.head.append(css)
  record('style', getComputedStyle(document.body).getPropertyValue('--resource-test').trim() === 'yes' ? 'Применён' : 'Не применён')
  css.remove()
  const img = new Image()
  img.onload = () => record('image', 'Загружено')
  img.onerror = () => record('image', 'Ошибка загрузки')
  img.src = document.querySelector('main > img').src
  try {
    const response = await fetch('../../profiles.json', {credentials:'omit',signal:AbortSignal.timeout(6000)})
    if (!response.ok) throw Error()
    await response.json()
    record('connect', 'Получен JSON · HTTP ' + response.status)
  } catch {
    record('connect', 'Запрос не выполнен')
  }
})
