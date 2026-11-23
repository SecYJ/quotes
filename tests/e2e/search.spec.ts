import { ALL, Q, expect, params, quote, search, shown, test } from '@e2e/test'

test.beforeEach(async ({ page }) => {
    await page.goto('/')
})

function results(page: import('@playwright/test').Page) {
    return page.locator('.palette-results .palette-text')
}

test('D-01 搜索内容：面板列出符合的句子、标出命中的字；后面的页面不动，网址不变', async ({
    page,
}) => {
    await search(page, '毁灭')
    await expect(results(page)).toHaveText([Q.D])
    await expect(page.locator('.palette-results mark')).toHaveText(['毁灭'])
    await expect(page.locator('.palette-label')).toHaveText('找到 1 句')
    await expect(shown(page)).toHaveText(ALL)
    await expect(page.locator('.quote mark')).toHaveCount(0)
    expect(new URL(page.url()).search).toBe('')
})

test('D-02 搜索说话人：出处那一栏的说话人与出处名称都有标记', async ({ page }) => {
    await search(page, '哈姆雷特')
    await expect(results(page)).toHaveText([Q.D, Q.E])
    await expect(page.locator('.palette-source').first().locator('mark')).toHaveText([
        '哈姆雷特',
        '哈姆雷特',
    ])
})

test('D-03 搜索出处名称', async ({ page }) => {
    await search(page, '瓦尔登')
    await expect(results(page)).toHaveText([Q.C])
    await expect(page.locator('.palette-source mark')).toHaveText(['瓦尔登'])
})

test('D-04 搜索不含标签：只是标签的字没有结果', async ({ page }) => {
    await search(page, '自然')
    await expect(results(page)).toHaveCount(0)
    await expect(page.locator('.palette-label')).toHaveText('找到 0 句')
    await expect(shown(page)).toHaveText(ALL)
})

test('D-05 有标签筛选时也搜全部；选到被筛掉的句子会先清掉筛选再跳过去', async ({ page }) => {
    await page.locator('.index a[data-filter-tag="职场"]').click()
    await expect(shown(page)).toHaveText([Q.A, Q.B])
    await search(page, '毁灭')
    await expect(results(page)).toHaveText([Q.D])
    await expect(shown(page)).toHaveText([Q.A, Q.B])
    await page.locator('.palette-results a').first().click()
    await expect(page.locator('.palette')).toBeHidden()
    await expect(shown(page)).toHaveText(ALL)
    expect(params(page).has('tag')).toBe(false)
    await expect(quote(page, Q.D)).toBeInViewport()
})

test('D-06 清空搜索框：列出全部句子', async ({ page }) => {
    await search(page, '毁灭')
    await search(page, '')
    await expect(page.locator('.palette-label')).toHaveText('全部句子')
    await expect(results(page)).toHaveText(ALL)
})

test('D-07 按 Enter：关掉面板，跳到第一句结果，不重新载入', async ({ page }) => {
    await page.evaluate(() => Object.assign(window, { notReloaded: true }))
    await page.evaluate(() => (document.body.style.paddingBottom = '300vh'))
    await search(page, '脆弱')
    await page.press('#q', 'Enter')
    await expect(page.locator('.palette')).toBeHidden()
    await expect(quote(page, Q.E)).toBeInViewport()
    await expect(shown(page)).toHaveText(ALL)
    expect(await page.evaluate(() => 'notReloaded' in window)).toBe(true)
    expect(new URL(page.url()).search).toBe('')
})

test('D-08 搜索字前后的空白不算', async ({ page }) => {
    await search(page, '  毁灭  ')
    await expect(results(page)).toHaveText([Q.D])
})

test('D-09 打字时空白不会被吃掉', async ({ page }) => {
    await page.locator('.search-open').click()
    await page.locator('#q').pressSequentially('值得 考虑')
    await expect(page.locator('#q')).toHaveValue('值得 考虑')
})

test('D-10 Ctrl+K 打开面板；Esc 关掉，页面没变，下次打开搜索字还在', async ({ page }) => {
    await page.keyboard.press('Control+k')
    const dialog = page.locator('.palette')
    await expect(dialog).toBeVisible()
    await expect(page.locator('#q')).toBeFocused()
    await expect(page.locator('.palette-label')).toHaveText('全部句子')
    await expect(results(page)).toHaveText(ALL)
    await page.keyboard.type('哈姆雷特')
    await expect(results(page)).toHaveText([Q.D, Q.E])
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(shown(page)).toHaveText(ALL)
    await page.keyboard.press('Control+k')
    await expect(page.locator('#q')).toHaveValue('哈姆雷特')
    await expect(results(page)).toHaveText([Q.D, Q.E])
})

test('D-11 方向键选一句、按 Enter：关掉面板，捲到那一句', async ({ page }) => {
    await page.evaluate(() => (document.body.style.paddingBottom = '300vh'))
    await page.locator('.search-open').click()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await expect(page.locator('.palette-results a').nth(2)).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(page.locator('.palette-results a').nth(1)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('.palette')).toBeHidden()
    await expect(quote(page, Q.B)).toBeInViewport()
    // 焦点跟着到那一句，下一个 Tab 从这里接着走
    await expect(quote(page, Q.B)).toBeFocused()
})

test('D-12 点面板外面关掉面板，焦点回到刊头的搜索按钮', async ({ page }) => {
    await page.locator('.search-open').click()
    await page.mouse.click(5, 5)
    await expect(page.locator('.palette')).toBeHidden()
    await expect(page.locator('.search-open')).toBeFocused()
})

test('D-13 跳过去的那一句标出搜索字；之后换筛选，标记拿掉', async ({ page }) => {
    await search(page, '名字')
    await page.locator('.palette-results a').first().click()
    await expect(quote(page, Q.E).locator('.content mark')).toHaveText(['名字'])
    await expect(page.locator('.quote mark')).toHaveCount(1)
    await page.locator('.index a[data-filter-tag="爱情"]').click()
    await expect(shown(page)).toHaveText([Q.D, Q.E])
    await expect(page.locator('.quote mark')).toHaveCount(0)
})

test('D-14 输入法组字时按 Esc 不会关掉面板', async ({ page }) => {
    await page.locator('.search-open').click()
    await page.locator('#q').dispatchEvent('keydown', { key: 'Escape', isComposing: true })
    await expect(page.locator('.palette')).toBeVisible()
})

test('D-15 在搜索框拖选文字、放开在面板外面，面板不会关', async ({ page }) => {
    await search(page, '哈姆雷特')
    const box = (await page.locator('#q').boundingBox())!
    await page.mouse.move(box.x + 10, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(5, 5, { steps: 5 })
    await page.mouse.up()
    await expect(page.locator('.palette')).toBeVisible()
})

test('D-16 面板开着时，在外面滚滚轮页面不会捲动', async ({ page }) => {
    await page.evaluate(() => (document.body.style.paddingBottom = '300vh'))
    await page.locator('.search-open').click()
    await page.mouse.move(20, 600)
    await page.mouse.wheel(0, 800)
    await page.waitForTimeout(300)
    expect(await page.evaluate(() => scrollY)).toBe(0)
})
