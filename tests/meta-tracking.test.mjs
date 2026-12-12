import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const script = readFileSync(new URL('../public/assets/tl-tracking-v1.js', import.meta.url), 'utf8')

function visit(path, initialConsent) {
  const storage = new Map(initialConsent ? [['tl-consent', initialConsent]] : [])
  const events = []
  const listeners = new Map()
  const window = {
    addEventListener: (name, handler) => listeners.set(name, handler),
    dispatchEvent: event => listeners.get(event.type)?.(event),
  }
  const document = {
    referrer: '', visibilityState: 'visible',
    head: { append: element => { if (element.src) events.push(['script', element.src]) } },
    createElement: () => ({ async: false, src: '', style: {}, setAttribute: () => {}, addEventListener: () => {} }),
    querySelector: () => null,
    body: { append: () => {} },
    addEventListener: () => {},
  }
  const localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) }
  const sessionStorage = { getItem: () => null, setItem: () => {} }
  const context = { window, document, localStorage, sessionStorage,
    location: { pathname: path, search: '', hostname: 'templatelover.com', origin: 'https://templatelover.com' },
    crypto: { randomUUID: () => 'test-id' }, matchMedia: () => ({ matches: false }),
    navigator: { sendBeacon: () => true }, Blob, URL, URLSearchParams, Event,
    setInterval: () => {}, setTimeout: () => {}, fetch: () => Promise.resolve(),
  }
  vm.runInNewContext(script, context)
  const calls = () => [...(window.fbq?.queue ?? [])].map(args => Array.from(args))
  return { window, localStorage, events, calls }
}

test('Meta stays off until consent, then sends one page and one product view', () => {
  const page = visit('/budget-planner', null)
  assert.equal(page.window.fbq, undefined)
  page.localStorage.setItem('tl-consent', 'yes')
  page.window.dispatchEvent(new Event('tl-consent-changed'))
  page.window.dispatchEvent(new Event('tl-consent-changed'))
  assert.equal(page.events.filter(([type]) => type === 'script').length, 1)
  assert.deepEqual(page.calls().map(args => args[1]), ['1515108670835598', 'PageView', 'ViewContent'])
  assert.equal(page.calls()[2][2].value, 9.99)
  assert.equal(page.calls()[2][2].content_ids[0], 'budget-planner')
})

test('Checkout conversion requires the payment form and is sent once for the selected offer', () => {
  const page = visit('/habit-goal-tracker/checkout', 'yes')
  assert.deepEqual(page.calls().map(args => args[1]), ['1515108670835598', 'PageView'])
  page.window.tlMetaCheckoutReady('bundle')
  page.window.tlMetaCheckoutReady('habit-goal-tracker')
  assert.deepEqual(page.calls().map(args => args[1]), ['1515108670835598', 'PageView', 'InitiateCheckout'])
  assert.equal(page.calls()[2][2].value, 24.99)
  assert.equal(page.calls()[2][2].content_ids[0], 'bundle')
  assert.ok(!page.calls().some(args => args[1] === 'Purchase'))
})

test('Consent after a loaded payment form counts the ready checkout', () => {
  const page = visit('/checkout', null)
  page.window.tlMetaCheckoutReady('bundle')
  assert.equal(page.window.fbq, undefined)
  page.localStorage.setItem('tl-consent', 'yes')
  page.window.dispatchEvent(new Event('tl-consent-changed'))
  assert.deepEqual(page.calls().map(args => args[1]), ['1515108670835598', 'PageView', 'InitiateCheckout'])
})
