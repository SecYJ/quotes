import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { ALL, Q, expect, shown, test, search } from '@e2e/test'

// astro preview 不读 public/_headers，这里把正式环境的 CSP 加回回应里
const csp = readFileSync('public/_headers', 'utf8')
    .split('\n')
    .find((line) => line.trim().startsWith('Content-Security-Policy:'))!
    .split(':')
    .slice(1)
    .join(':')
    .trim()

test('H-01 在正式的 CSP 底下页面照常运作', async ({ page }) => {
    await page.route('**/*', async (route) => {
        const response = await route.fetch()
        await route.fulfill({
            response,
            headers: { ...response.headers(), 'content-security-policy': csp },
        })
    })
    await page.goto('/')
    await expect(shown(page)).toHaveText(ALL)
    await search(page, '毁灭')
    await expect(page.locator('.palette-results .palette-text')).toHaveText([Q.D])
    // 样式整份内嵌在 HTML：hash 对不上的话 <meta> 的 CSP 会挡掉，底色就不是这个颜色
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(7, 7, 10)')
    await expect(page.locator('meta[http-equiv="content-security-policy"]')).toHaveCount(1)
})

test('H-02 <head> 那行防跳动的内嵌 script，hash 跟 _headers 与页面的 CSP <meta> 对得上', async ({
    page,
}) => {
    const res = await page.goto('/')
    const html = await res!.text()
    const inline = html.match(/<script>(if \(location\.search\)[^<]*)<\/script>/)?.[1]
    expect(inline, '找到那行内嵌 script').toBeTruthy()
    const hash = `'sha256-${createHash('sha256').update(inline!).digest('base64')}'`
    expect(csp, 'public/_headers 的 script-src').toContain(hash)
    const meta = await page
        .locator('meta[http-equiv="content-security-policy"]')
        .getAttribute('content')
    expect(meta, 'astro.config.mjs 的 scriptDirective.hashes').toContain(hash)
})

test('H-03 Trusted Types 强制执行时，筛选、搜索、复制都正常', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.route('**/*', async (route) => {
        const response = await route.fetch()
        await route.fulfill({
            response,
            headers: { ...response.headers(), 'content-security-policy': csp },
        })
    })
    await page.goto('/?source=hamlet')
    await expect(shown(page)).toHaveText([Q.D, Q.E])
    await search(page, '名字')
    await page.locator('.palette-results a').first().click()
    await expect(page.locator('.quote mark')).toHaveText(['名字'])
    await page.locator('.quote', { hasText: Q.D }).locator('.copy').click()
})
