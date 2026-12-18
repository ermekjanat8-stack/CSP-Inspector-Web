(() => {
  if (window.top !== window) return
  const hosting = {
    'csp-inspector-ermek-20261204.web.app': 'firebase',
    'csp-inspector-ermek-20261204.firebaseapp.com': 'firebase',
    'ermekjanat8-stack.github.io': 'github'
  }[location.hostname]
  if (!hosting) return

  const root = 'projects/csp-inspector-ermek-20261204/databases/(default)/documents'
  const endpoint = 'https://firestore.googleapis.com/v1/' + root + ':commit'
  async function record(page) {
    try {
      const write = {
        update: {
          name: root + '/visits/' + crypto.randomUUID(),
          fields: {page:{stringValue:page}, hosting:{stringValue:hosting}}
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
