// Only the two fixed teaching pages use this script marker.
export async function checkDemoHash(html, policy) {
  const code = html.match(/<script id="demo-script">([\s\S]*?)<\/script>/)?.[1]
  if (!code) throw Error('Учебный скрипт не найден')
  const bytes = new TextEncoder().encode(code.replace(/\r\n?/g, '\n'))
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const hash = 'sha256-' + btoa(String.fromCharCode(...new Uint8Array(digest)))
  const sources = policy.split(';').map(rule => rule.trim().split(/\s+/))
    .find(([name]) => name.toLowerCase() === 'script-src')
  return {hash, matches: sources?.includes("'" + hash + "'") ?? false}
}
