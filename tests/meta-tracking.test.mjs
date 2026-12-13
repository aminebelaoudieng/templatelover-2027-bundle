import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const script = readFileSync(new URL('../public/assets/tl-tracking-v1.js', import.meta.url), 'utf8')

function visit(path, initialConsent) {
  const storage = new Map(initialConsent ? [['tl-consent-v2', initialConsent]] : [])
  const events = []
  const placement = []
  const elements = []
  const listeners = new Map()
  const window = {
    addEventListener: (name, handler) => listeners.set(name, handler),
    dispatchEvent: event => listeners.get(event.type)?.(event),
  }
  const document = {
    referrer: '', visibilityState: 'visible',
    head: { append: element => { if (element.src) events.push(['script', element.src]) } },
    createElement: tag => { const element = { tag, async: false, src: '', style: {}, setAttribute: () => {}, addEventListener: (name, handler) => { element[name] = handler }, remove: () => { element.removed = true } }; elements.push(element); return element },
    querySelector: selector => ({ before: element => placement.push({ selector, element }) }),
    body: { append: element => placement.push({ selector: 'body', element }) },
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
  return { window, localStorage, events, calls, placement, elements }
}

test('Meta stays off until consent, then sends one page and one product view', () => {
  const page = visit('/budget-planner', null)
  assert.equal(page.window.fbq, undefined)
  page.localStorage.setItem('tl-consent-v2', 'yes')
  page.window.dispatchEvent(new Event('tl-consent-changed'))
  page.window.dispatchEvent(new Event('tl-consent-changed'))
  assert.equal(page.events.filter(([type]) => type === 'script').length, 1)
  assert.deepEqual(page.calls().map(args => args[1]), ['autoConfig', '1515108670835598', 'PageView', 'ViewContent'])
  assert.equal(page.calls()[3][2].value, 9.99)
  assert.equal(page.calls()[3][2].content_ids[0], 'budget-planner')
})

test('Checkout conversion requires the payment form and is sent once for the selected offer', () => {
  const page = visit('/habit-goal-tracker/checkout', 'yes')
  assert.deepEqual(page.calls().map(args => args[1]), ['autoConfig', '1515108670835598', 'PageView'])
  page.window.tlMetaCheckoutReady('bundle')
  page.window.tlMetaCheckoutReady('habit-goal-tracker')
  assert.deepEqual(page.calls().map(args => args[1]), ['autoConfig', '1515108670835598', 'PageView', 'InitiateCheckout'])
  assert.equal(page.calls()[3][2].value, 24.99)
  assert.equal(page.calls()[3][2].content_ids[0], 'bundle')
  assert.ok(!page.calls().some(args => args[1] === 'Purchase'))
})

test('Consent after a loaded payment form counts the ready checkout', () => {
  const page = visit('/checkout', null)
  page.window.tlMetaCheckoutReady('bundle')
  assert.equal(page.window.fbq, undefined)
  page.localStorage.setItem('tl-consent-v2', 'yes')
  page.window.dispatchEvent(new Event('tl-consent-changed'))
  assert.deepEqual(page.calls().map(args => args[1]), ['autoConfig', '1515108670835598', 'PageView', 'InitiateCheckout'])
})

test('Revoking consent stops Meta and a renewed consent grants it without reinitializing', () => {
 const page=visit('/checkout','yes');
 page.localStorage.setItem('tl-consent-v2','no');page.window.dispatchEvent(new Event('tl-consent-changed'));
 page.window.tlMetaCheckoutReady('bundle');assert.ok(!page.calls().some(a=>a[1]==='InitiateCheckout'));
 assert.ok(page.calls().some(a=>a[0]==='consent'&&a[1]==='revoke'));
 page.window.tlMetaCheckoutReady('');page.localStorage.setItem('tl-consent-v2','yes');page.window.dispatchEvent(new Event('tl-consent-changed'));
 assert.ok(!page.calls().some(a=>a[1]==='InitiateCheckout'));
 page.window.tlMetaCheckoutReady('habit-goal-tracker');assert.equal(page.calls().filter(a=>a[1]==='InitiateCheckout').length,1);
 assert.equal(page.calls().filter(a=>a[0]==='init').length,1);
});

test('Checkout preferences stay below payment and neither choice blocks checkout', () => {
  for (const route of ['/checkout', '/habit-goal-tracker/checkout', '/fitness-tracker/checkout', '/budget-planner/checkout']) {
    for (const choice of ['yes', 'no']) {
      const page = visit(route, null);
      assert.equal(page.placement.length, 1);
      assert.equal(page.placement[0].selector, 'footer');
      const bar = page.placement[0].element;
      assert.ok(!bar.style.cssText.includes('position:fixed'));
      assert.ok(!bar.innerHTML.includes('Meta Pixel'));
      page.window.tlMetaCheckoutReady('bundle');
      assert.equal(page.window.fbq, undefined);
      bar.click({ target: { dataset: { choice } } });
      assert.equal(page.localStorage.getItem('tl-consent-v2'), choice);
      assert.equal(bar.removed, true);
      assert.equal(page.calls().filter(a => a[1] === 'InitiateCheckout').length, choice === 'yes' ? 1 : 0);
    }
    assert.equal(visit(route, 'yes').placement.length, 0);
    assert.equal(visit(route, 'no').placement.length, 0);
  }
});

test('Product and catalogue preferences float at the bottom without shifting the hero', () => {
  for (const route of ['/products','/habit-goal-tracker','/fitness-tracker','/budget-planner']) {
    for (const choice of ['yes','no']) {
      const page=visit(route,null);
      assert.equal(page.placement.length,1);
      assert.equal(page.placement[0].selector,'body');
      const bar=page.placement[0].element;
      assert.ok(bar.style.cssText.includes('position:fixed'));
      assert.ok(bar.style.cssText.includes('bottom:calc('));
      assert.equal(page.window.fbq,undefined);
      if(route!=='/products')assert.ok(page.elements.some(e=>e.tag==='style'&&e.textContent.includes('body:has(.sticky)')));
      bar.click({target:{dataset:{choice}}});
      assert.equal(bar.removed,true);
      assert.equal(page.localStorage.getItem('tl-consent-v2'),choice);
      assert.equal(!!page.window.fbq,choice==='yes');
    }
    assert.equal(visit(route,'yes').placement.length,0);
    assert.equal(visit(route,'no').placement.length,0);
  }
});
