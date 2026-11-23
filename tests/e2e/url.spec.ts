import { ALL, Q, closeSearch, expect, params, quote, search, shown, test } from '@e2e/test'

test('E-01 打开带出处与标签的网址：直接套用；旧网址的 q 会打开搜索面板并填好', async ({ page }) => {
    await page.goto(
        `/?source=hamlet&tag=${encodeURIComponent('爱情')}&q=${encodeURIComponent('脆弱')}`,
    )
    await expect(shown(page)).toHaveText([Q.D, Q.E])
    await expect(page.locator('.status-text')).toHaveText('出处：《哈姆雷特》 · 标签：爱情 · 2 句')
    await expect(page.locator('.palette')).toBeVisible()
    await expect(page.locator('#q')).toHaveValue('脆弱')
    await expect(page.locator('.palette-results .palette-text')).toHaveText([Q.E])
    expect(params(page).has('q')).toBe(false)
    expect(params(page).get('source')).toBe('hamlet')
})

test('E-02 上一页一步步退回筛选', async ({ page }) => {
    await page.goto('/')
    await page.locator('.index a[data-filter-tag="人生"]').click()
    await expect(shown(page)).toHaveText([Q.B, Q.C, Q.D])
    await quote(page, Q.D).locator('.source-link').click()
    await expect(shown(page)).toHaveText([Q.D])
    await page.goBack()
    await expect(shown(page)).toHaveText([Q.B, Q.C, Q.D])
    expect(params(page).has('source')).toBe(false)
    await page.goBack()
    await expect(shown(page)).toHaveText(ALL)
})

test('E-03 打字搜索不碰网址与历史纪录', async ({ page }) => {
    await page.goto('/')
    await page.locator('.index a[data-filter-tag="人生"]').click()
    const url = page.url()
    await search(page, '毁灭')
    expect(page.url()).toBe(url)
    await closeSearch(page)
    await page.goBack()
    await expect(shown(page)).toHaveText(ALL)
})

test('E-04 状态列的「清除筛选」', async ({ page }) => {
    await page.goto('/')
    await page.locator('.index a[data-filter-tag="职场"]').click()
    await expect(shown(page)).toHaveText([Q.A, Q.B])
    await page.locator('.status .clear').click()
    await expect(shown(page)).toHaveText(ALL)
    expect(new URL(page.url()).search).toBe('')
    // 「清除筛选」会藏起来，焦点移到新的头条而不是掉回 <body>
    await expect(page.locator('.lead .quote')).toBeFocused()
})

test('E-05 空状态里的「清除筛选」', async ({ page }) => {
    await page.goto('/?tag=不存在')
    await page.locator('.empty .clear').click()
    await expect(shown(page)).toHaveText(ALL)
    await expect(page.locator('.empty')).toBeHidden()
})

test('E-06 打开带筛选的网址：不会先画出全部再跳动（CLS 接近 0）', async ({ page }) => {
    await page.addInitScript(() => {
        Object.assign(window, { cls: 0 })
        new PerformanceObserver((list) => {
            for (const e of list.getEntries() as unknown as {
                value: number
                hadRecentInput: boolean
            }[])
                if (!e.hadRecentInput) (window as unknown as { cls: number }).cls += e.value
        }).observe({ type: 'layout-shift', buffered: true })
    })
    // 不降速时 script 在第一次绘制前就跑完，测不出跳动；照慢手机的条件来
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 20 })
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 562.5,
        downloadThroughput: 180000,
        uploadThroughput: 90000,
    })
    await page.goto('/?source=hamlet')
    await expect(shown(page)).toHaveText([Q.D, Q.E])
    await expect(page.locator('html')).not.toHaveClass(/pending/)
    await page.waitForTimeout(500)
    expect(await page.evaluate(() => (window as unknown as { cls: number }).cls)).toBeLessThan(0.05)
})
