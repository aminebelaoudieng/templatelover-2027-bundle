import http from 'node:http'
import { createGzip } from 'node:zlib'
import { pipeline } from 'node:stream'
import { handleCommerce, commerceHealth, countAudienceRequest } from './commerce-server.js'
import { createReadStream, statSync } from 'node:fs'
import { dirname, extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), 'dist')
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.mp4': 'video/mp4', '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
}

export const server = http.createServer(async (req, res) => {
  let pathname
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname) }
  catch { res.writeHead(400).end(); return }
  if (pathname === '/healthz' && req.method === 'GET') { const h=commerceHealth(); res.writeHead(h.ok?200:503, {'Content-Type':'application/json','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'}).end(JSON.stringify({...h,routerRevision:'clean-products-v3'})); return }
  if (await handleCommerce(req,res,pathname)) return
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }).end(); return }
  const audienceEligible = !/^\/(?:admin|order)(?:\/|$)/.test(pathname)
  const legacy = {'/admin.html':'/admin','/checkout.html':'/checkout','/order.html':'/order','/products.html':'/products','/products/index.html':'/products','/products/':'/products'}[pathname]
  if (legacy) { res.writeHead(308, { Location: legacy + new URL(req.url,'http://localhost').search, 'Cache-Control': 'no-store' }).end(); return }
  if (/^\/checkout(?:\/|\/index\.html)?$/.test(pathname)) pathname = '/checkout/index.html'
  else if (pathname === '/admin/audience' || pathname === '/admin/audience/') pathname = '/admin-audience/index.html'
  else if (/^\/(admin|order)(\/|$)/.test(pathname)) pathname = '/index.html'
  if (pathname === '/products') pathname = '/products/index.html'
  const postPurchasePage = /^\/(thank-you|payment-pending|payment-review|access)(?:\/|\/index\.html)?$/.exec(pathname)
  if (postPurchasePage) pathname = `/${postPurchasePage[1]}/index.html`
  const plannerPage = /^\/(habit-goal-tracker|fitness-tracker|budget-planner)(\/checkout)?(?:\/|\.html)?$/.exec(pathname)
  if (plannerPage) pathname = `/${plannerPage[1]}${plannerPage[2] || ''}/index.html`
  if (pathname.split('/').some(part => part.startsWith('.') || part === '..')) {
    res.writeHead(404).end(); return
  }
  const target = resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`)
  if (!target.startsWith(root + sep)) { res.writeHead(404).end(); return }
  let stat
  try { stat = statSync(target); if (!stat.isFile()) throw Error('not a file') }
  catch { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found'); return }
  const headers = {
    'Content-Type': mime[extname(target)] || 'application/octet-stream',
    'Content-Length': stat.size,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'X-Robots-Tag': 'noindex, nofollow',
    'Cache-Control': pathname.startsWith('/assets/') && !/\/(?:tl-tracking-v\d+\.js|index-cpanel-media-v\d+\.js)$/.test(pathname) ? 'public, max-age=31536000, immutable' : 'no-cache',
  }
  if (extname(target) === '.mp4') {
    headers['Accept-Ranges'] = 'bytes'
    const range = req.headers.range
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range)
      let start = match && match[1] ? Number(match[1]) : 0
      let end = match && match[2] ? Number(match[2]) : stat.size - 1
      if (match && !match[1] && match[2]) { start = Math.max(0, stat.size - Number(match[2])); end = stat.size - 1 }
      end = Math.min(end, stat.size - 1)
      if (!match || (!match[1] && !match[2]) || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start > end || start >= stat.size) {
        res.writeHead(416, {'Content-Range': 'bytes */' + stat.size, 'Accept-Ranges': 'bytes'}).end()
        return
      }
      res.writeHead(206, {...headers, 'Content-Range': 'bytes ' + start + '-' + end + '/' + stat.size, 'Content-Length': end - start + 1})
      if (req.method === 'HEAD') res.end()
      else createReadStream(target, {start, end}).pipe(res)
      return
    }
  }
  const compressible = /\.(html|js|css|svg|txt|xml)$/.test(target) && stat.size > 1024
  if (compressible) headers.Vary = 'Accept-Encoding'
  const encodings = String(req.headers['accept-encoding'] || '').split(',').map(s=>s.trim().toLowerCase())
  const gzip = compressible && encodings.some(s=>/^gzip(?:\s*;.*)?$/.test(s) && !/;\s*q\s*=\s*0(?:\.0+)?\s*$/.test(s))
  if (gzip) {headers['Content-Encoding']='gzip';delete headers['Content-Length']}
  if (pathname.startsWith('/images/')) headers['Cache-Control']='public, max-age=3600'
  if (/^\/assets\/tl-(?:checkout-v2|navigation-v1)\.js$/.test(pathname)) headers['Cache-Control']='public, max-age=3600'
  if (audienceEligible && req.method === 'GET' && extname(target) === '.html') res.once('finish', () => countAudienceRequest(req, pathname))
  res.writeHead(200, headers)
  if (req.method === 'HEAD') res.end()
  else if (gzip) pipeline(createReadStream(target),createGzip({level:4}),res,()=>{})
  else createReadStream(target).pipe(res)
})

export function start() {
  const setting = process.env.PORT || '3000'
  const port = /^\d+$/.test(setting) ? Number(setting) : setting
  const announce = () => console.log('TemplateLover preview listening')
  if (typeof port === 'number') server.listen(port, '0.0.0.0', announce)
  else server.listen(port, announce)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) start()
