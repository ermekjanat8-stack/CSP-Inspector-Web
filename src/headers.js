export function readHeaders(text) {
  if (text.length > 65536) throw Error('Слишком большой фрагмент. Скопируйте только строки CSP.')
  const enforced = [], observation = []
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*content-security-policy(-report-only)?\s*:\s*(.*)$/i.exec(line)
    if (!match) continue
    const value = match[2].trim()
    if (!value) throw Error('Пустой заголовок. Поместите значение после двоеточия в той же строке.')
    const target = match[1] ? observation : enforced
    for (const part of value.split(',')) {
      if (!part.trim()) throw Error('Пустая политика в списке CSP.')
      target.push(part.trim())
      if (enforced.length + observation.length > 32) throw Error('Выберите заголовки одной страницы, до 32 политик.')
    }
  }
  if (!enforced.length && !observation.length)
    throw Error('В этом фрагменте нет заголовков CSP. Если скопировали только значение, вставьте его в «Аудит». По одной ссылке проверка не выполняется.')
  return {enforced, observation}
}
