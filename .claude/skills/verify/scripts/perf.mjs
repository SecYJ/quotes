// 在慢网路 + 慢 CPU 底下量阅览页的 FCP / LCP。
// 用法：node .claude/skills/verify/scripts/perf.mjs [dist 目录] [次数]
// 自己起一个像 Cloudflare Pages 的静态伺服器（brotli 压缩、HTML 每次重新验证、/_astro/ 长期快取），
// 再用 CDP 套上 DevTools 的网路预设与 20 倍 CPU 降速，每种情况量 N 次取中位数。
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { brotliCompressSync } from 'node:zlib'
import { chromium } from 'playwright'

const dist = resolve(process.argv[2] ?? 'dist')
const runs = Number(process.argv[3] ?? 5)

// Chrome DevTools 的网路预设（数值取自 DevTools 原始码）
const NETWORKS = {
    '3G（旧名 Slow 3G）': {
        latency: 2000,
        download: ((500 * 1000) / 8) * 0.8,
        upload: ((500 * 1000) / 8) * 0.8,
    },
    'Slow 4G（旧名 Fast 3G）': {
        latency: 562.5,
        download: ((1.6 * 1000 * 1000) / 8) * 0.9,
        upload: ((750 * 1000) / 8) * 0.9,
    },
}
const CPU = Number(process.env.CPU ?? 20)

const TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.svg': 'image/svg+xml',
}

const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    let file = join(dist, path.endsWith('/') ? `${path}index.html` : path)
    if (!file.startsWith(dist) || !existsSync(file) || statSync(file).isDirectory()) {
        res.writeHead(404).end()
        return
    }
    const type = TYPES[extname(file)] ?? 'application/octet-stream'
    const cache = path.startsWith('/_astro/')
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=0, must-revalidate'
    const headers = { 'content-type': type, 'cache-control': cache }
    if (/text|javascript|svg/.test(type) && /\bbr\b/.test(req.headers['accept-encoding'] ?? '')) {
        const body = brotliCompressSync(readFileSync(file))
        res.writeHead(200, {
            ...headers,
            'content-encoding': 'br',
            'content-length': body.length,
        }).end(body)
        return
    }
    res.writeHead(200, headers)
    createReadStream(file).pipe(res)
})
await new Promise((ok) => server.listen(0, ok))
const url = `http://localhost:${server.address().port}/`

function median(xs) {
    const s = xs.toSorted((a, b) => a - b)
    return s[Math.floor(s.length / 2)]
}

async function measure(browser, network) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
    const page = await context.newPage()
    const cdp = await context.newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
    await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: network.latency,
        downloadThroughput: network.download,
        uploadThroughput: network.upload,
    })
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU })
    let bytes = 0
    cdp.on('Network.loadingFinished', (e) => (bytes += e.encodedDataLength))
    await page.goto(url, { waitUntil: 'load', timeout: 120_000 })
    const result = await page.evaluate(
        () =>
            new Promise((done) => {
                const out = {}
                new PerformanceObserver((list) => {
                    for (const e of list.getEntries()) out.lcp = e.startTime
                }).observe({ type: 'largest-contentful-paint', buffered: true })
                const fcp = performance.getEntriesByName('first-contentful-paint')[0]
                const nav = performance.getEntriesByType('navigation')[0]
                out.fcp = fcp?.startTime
                out.ttfb = nav.responseStart
                setTimeout(() => done(out), 500)
            }),
    )
    await context.close()
    return { ...result, bytes }
}

const browser = await chromium.launch()
console.log(`dist: ${dist}  CPU 降速 ${CPU}x  每种 ${runs} 次，冷快取，390×844`)
for (const [name, network] of Object.entries(NETWORKS)) {
    const all = []
    for (let i = 0; i < runs; i++) all.push(await measure(browser, network))
    function pick(k) {
        return Math.round(median(all.map((r) => r[k])))
    }
    console.log(
        `${name}  RTT ${network.latency}ms：TTFB ${pick('ttfb')}ms  FCP ${pick('fcp')}ms  LCP ${pick('lcp')}ms  传输 ${pick('bytes')} B（中位数）`,
    )
}
await browser.close()
server.close()
