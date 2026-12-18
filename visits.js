(() => {
  if (window.top !== window) return
  const hosting = {
    'csp-inspector-ermek-20261204.web.app': 'firebase',
    'csp-inspector-ermek-20261204.firebaseapp.com': 'firebase',
    'ermekjanat8-stack.github.io': 'github'
  }[location.hostname]
  if (!hosting) return

  function visitorId() {
    const key = 'csp-inspector.visitor.v1'
    const fresh = crypto.randomUUID()
    try {
      const saved = localStorage.getItem(key)
      if (/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(saved)) return saved
      localStorage.setItem(key, fresh)
    } catch {
      // Storage blocked: reuse the ID only while this document is open.
    }
    return fresh
  }

  function deviceType() {
    const ua = navigator.userAgent || ''
    if (/iPad|Tablet|Kindle|Silk\//i.test(ua) ||
        (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ||
        (/Android/i.test(ua) && !/Mobile/i.test(ua))) return 'tablet'
    if (/Mobile|iPhone|iPod/i.test(ua) || navigator.userAgentData?.mobile) return 'phone'
    if (/Windows|Macintosh|Linux|CrOS/i.test(ua)) return 'computer'
    return 'unknown'
  }

  const userId = visitorId()
  const device = deviceType()
  const root = 'projects/csp-inspector-ermek-20261204/databases/(default)/documents'
  const endpoint = 'https://firestore.googleapis.com/v1/' + root + ':commit'
  async function record(page) {
    try {
      const write = {
        update: {
          name: root + '/visits/' + crypto.randomUUID(),
          fields: {
            page:{stringValue:page}, hosting:{stringValue:hosting},
            userId:{stringValue:userId}, device:{stringValue:device}
          }
        },
        updateTransforms: [{fieldPath:'visitedAt',setToServerValue:'REQUEST_TIME'}],
        currentDocument: {exists:false}
      }
      const response = await fetch(endpoint, {
        method:'POST', credentials:'omit', referrerPolicy:'no-referrer',
        redirect:'error', keepalive:true, headers:{'Content-Type':'application/json'},
        body:JSON.stringify({writes:[write]})
      })
      if (!response.ok) throw Error(String(response.status))
    } catch {
      console.warn('Не удалось записать переход в Firestore.')
    }
  }

  const base = document.currentScript.dataset.page
  let current
  function visit(page) {
    current = page
    record(page)
  }
  if (base) {
    const onPage = () => visit(base + (base.startsWith('/sites/') && location.hash === '#lab' ? '#lab' : ''))
    onPage()
    if (base.startsWith('/sites/')) window.addEventListener('hashchange', onPage)
    if (base === '/csp-lab/') document.addEventListener('click', event => {
      if (event.target.closest('a[href="https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP"]')) record('mdn-csp')
    })
  } else {
    const routes = new Set(['/','/audit','/site','/lab','/site/orbit','/site/pine'])
    window.addEventListener('csp-route', event => {
      if (routes.has(event.detail)) visit(event.detail)
    })
  }
  window.addEventListener('pageshow', event => {
    if (event.persisted && current) record(current)
  })
})()
