import type { Page } from '@playwright/test'
import { ALL, Q, expect, test } from '@e2e/test'

test.beforeEach(async ({ page }) => {
    await page.goto('/')
})

test('I-01 scroll spy 一格一句，捲动时标出正在读的那句', async ({ page }) => {
    const links = page.locator('.spy-list li:not([hidden]) a')
    await expect(links).toHaveCount(ALL.length)
    await expect(links.first()).toHaveAttribute('aria-current', 'true')
    await expect(page.locator('.spy-no')).toHaveText('01')
    await page.locator('.quote', { hasText: Q.D }).scrollIntoViewIfNeeded()
    await page
        .locator('.quote', { hasText: Q.D })
        .evaluate((el) => el.scrollIntoView({ block: 'start' }))
    await expect(page.locator('.spy-no')).toHaveText('04')
})

test('I-02 悬停时格子相连，提示框跟着移动而不是消失再出现', async ({ page }) => {
    const links = page.locator('.spy-list li:not([hidden]) a')
    const boxes = await links.evaluateAll((els) => els.map((a) => a.getBoundingClientRect()))
    for (let i = 1; i < boxes.length; i++)
        expect(boxes[i]!.top, '格子之间没有空隙').toBeCloseTo(boxes[i - 1]!.bottom, 0)

    const nav = page.locator('.spy')
    await links.nth(0).hover()
    await expect(nav).toHaveAttribute('data-tip')
    await expect(page.locator('.spy-tip-text')).toHaveText(Q.A)

    // 沿着格子一路往下移，每一步都还开着，内容跟着换
    const x = boxes[0]!.left + boxes[0]!.width / 2
    const closed = await page.evaluate(() => {
        const nav = document.querySelector('.spy')!
        const seen = { closed: 0 }
        new MutationObserver(() => {
            if (!nav.hasAttribute('data-tip')) seen.closed++
        }).observe(nav, { attributes: true, attributeFilter: ['data-tip'] })
        Object.assign(window, { spySeen: seen })
        return seen.closed
    })
    expect(closed).toBe(0)
    // 往下移的时候左右晃到直条的边缘也不算离开
    const last = boxes.at(-1)!
    await page.mouse.move(x - boxes[0]!.width / 2 + 2, (boxes[0]!.top + last.top) / 2, {
        steps: 20,
    })
    await page.mouse.move(x, last.top + last.height / 2, { steps: 20 })
    await expect(page.locator('.spy-tip-text')).toHaveText(Q.F)
    expect(
        await page.evaluate(
            () => (window as unknown as { spySeen: { closed: number } }).spySeen.closed,
        ),
    ).toBe(0)

    await page.mouse.move(10, 10)
    await expect(nav).not.toHaveAttribute('data-tip')
})

test('I-03 筛选后 scroll spy 只剩看得到的名句', async ({ page }) => {
    await page.locator('.index a[data-filter-tag="爱情"]').click()
    await expect(page.locator('.spy-list li:not([hidden]) a')).toHaveCount(2)
    await page.goto('/?tag=俏皮')
    await expect(page.locator('.spy')).toBeHidden()
})

test('I-04 点 scroll spy 的格子：捲到那一句，网址不变；点第一格回到最上面', async ({ page }) => {
    const links = page.locator('.spy-list li:not([hidden]) a')
    await links.nth(4).click()
    await expect(page.locator('.quote', { hasText: Q.E })).toBeInViewport()
    await expect(page.locator('.spy-no')).toHaveText('05')
    expect(new URL(page.url()).hash).toBe('')
    await expect(page.locator('.spy')).not.toHaveAttribute('data-tip')
    await links.first().click()
    await expect(page.locator('.spy-no')).toHaveText('01')
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
})

test('I-05 用键盘聚焦格子会出现提示框，按 Esc 关掉', async ({ page }) => {
    await page.locator('.spy-list li:not([hidden]) a').first().focus()
    await page.keyboard.press('Tab')
    await expect(page.locator('.spy')).toHaveAttribute('data-tip')
    await expect(page.locator('.spy-tip-text')).toHaveText(Q.B)
    await page.keyboard.press('Escape')
    await expect(page.locator('.spy')).not.toHaveAttribute('data-tip')
})

test('I-06 往下的句子捲进来时有淡入的动画', async ({ page }) => {
    const name = await page
        .locator('.feed .quote .content')
        .first()
        .evaluate((el) => getComputedStyle(el).animationName)
    expect(name).toBe('reveal')
    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('.feed .quote .content').last()).toHaveCSS('opacity', '1')
    for (const fixed of ['.floor', '.index', '.spy', '.progress'])
        await expect(page.locator(fixed), `${fixed} 不印`).toBeHidden()
})

test('I-07 滑鼠悬停打开的提示框，按 Esc 也能关掉', async ({ page }) => {
    await page.locator('.spy-list li:not([hidden]) a').nth(1).hover()
    await expect(page.locator('.spy')).toHaveAttribute('data-tip')
    await page.keyboard.press('Escape')
    await expect(page.locator('.spy')).not.toHaveAttribute('data-tip')
})

for (const reducedMotion of ['no-preference', 'reduce'] as const)
    test(`I-08 很高的视窗（${reducedMotion}）：在最上面是 01，捲到底是最后一句`, async ({
        page,
    }) => {
        await page.emulateMedia({ reducedMotion })
        await page.setViewportSize({ width: 1080, height: 1920 })
        await page.goto('/')
        const links = page.locator('.spy-list li:not([hidden]) a')
        const no = page.locator('.spy-no')
        await expect(no).toHaveText('01')
        await links.last().click()
        await expect(no).toHaveText(String(ALL.length).padStart(2, '0'))
        await links.first().click()
        await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
        await expect(no).toHaveText('01')
        // 已经在最上面再点一次第一格，号码不变
        await links.first().click()
        await expect(no).toHaveText('01')
    })

test('I-09 往下读将近一屏才出现「回到顶部」，点了回到最上面、焦点到刊头', async ({ page }) => {
    await page.evaluate(() => (document.body.style.paddingBottom = '300vh'))
    const toTop = page.locator('.to-top')
    await expect(toTop).toBeHidden()
    await page.evaluate(() => scrollTo({ top: innerHeight * 1.5, behavior: 'instant' }))
    await expect(toTop).toBeVisible()
    await toTop.click()
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
    await expect(page.locator('.brand')).toBeFocused()
    await expect(toTop).toBeHidden()
})

test('I-10 名句后面没有描边的大号码', async ({ page }) => {
    await expect(page.locator('.ghost')).toHaveCount(0)
})

test('I-11 scroll spy 的每一格至少 24×24（WCAG 2.5.8）', async ({ page }) => {
    const boxes = await page
        .locator('.spy-list li:not([hidden]) a')
        .evaluateAll((els) => els.map((a) => a.getBoundingClientRect()))
    for (const box of boxes) {
        expect(box.width).toBeGreaterThanOrEqual(24)
        expect(box.height).toBeGreaterThanOrEqual(24)
    }
})

test('I-12 视窗矮、格子放不下时直条自己捲动，目前那格一直看得到', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 400 })
    await page.goto('/')
    const list = page.locator('.spy-list')
    expect(await list.evaluate((el) => el.scrollHeight > el.clientHeight), '格子比直条高').toBe(
        true,
    )
    await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }))
    const current = page.locator('.spy-list a[aria-current]')
    await expect(current).toHaveAttribute('data-spy', /.+/)
    await expect
        .poll(async () => {
            const [box, frame] = await Promise.all([
                current.evaluate((a) => a.getBoundingClientRect().toJSON()),
                list.evaluate((el) => el.getBoundingClientRect().toJSON()),
            ])
            return box.top >= frame.top && box.bottom <= frame.bottom
        }, '目前那格在直条看得到的范围里')
        .toBe(true)
})

// scroll spy 最后一格是不是整个在直条看得到的范围里
function lastInList(page: Page) {
    return page
        .locator('.spy-list li')
        .last()
        .evaluate((li) => {
            const frame = li.parentElement!.getBoundingClientRect()
            const box = li.getBoundingClientRect()
            return box.top >= frame.top - 1 && box.bottom <= frame.bottom + 1
        })
}

test('I-13 格子放不下时，上下箭头翻直条里的格子，页面与目前那句不动；到头的那边停用', async ({
    page,
}) => {
    await page.setViewportSize({ width: 1440, height: 400 })
    await page.goto('/')
    const up = page.locator('.spy [data-page="prev"]')
    const down = page.locator('.spy [data-page="next"]')
    await expect(up).toBeVisible()
    await expect(up).toHaveAttribute('aria-disabled', 'true')
    for (const box of [await up.boundingBox(), await down.boundingBox()]) {
        expect(box!.width).toBeGreaterThanOrEqual(24)
        expect(box!.height).toBeGreaterThanOrEqual(24)
    }
    expect(await lastInList(page), '一开始最后一格在直条外面').toBe(false)
    // 平滑捲动途中箭头可能刚好停用（点不到），所以每次按完等它捲完再看要不要再按
    await expect(async () => {
        if ((await down.getAttribute('aria-disabled')) === 'false')
            await down.click({ force: true })
        await expect(down).toHaveAttribute('aria-disabled', 'true', { timeout: 1000 })
    }).toPass()
    expect(await lastInList(page), '翻到底后最后一格露出来').toBe(true)
    await expect(up).toHaveAttribute('aria-disabled', 'false')
    expect(await page.evaluate(() => scrollY)).toBe(0)
    await expect(page.locator('.spy-no')).toHaveText('01')
})

test('I-14 都放得下时没有箭头：标签栏 6 个全露出来，scroll spy 的格子也全露出来', async ({
    page,
}) => {
    await expect(page.locator('.index-list > li')).toHaveCount(6)
    for (const li of await page.locator('.index-list > li').all())
        await expect(li).toBeInViewport({ ratio: 1 })
    await expect(page.locator('[data-page]')).toHaveCount(4)
    for (const arrow of await page.locator('[data-page]').all()) await expect(arrow).toBeHidden()
})
