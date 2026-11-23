import type { Page } from '@playwright/test'
import { Q, expect, quote, shown, test } from '@e2e/test'

test('G-01 头条在第一屏，标签栏固定在底部', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('.lead .quote')).toBeInViewport()
    await expect(page.locator('.index')).toBeInViewport()
    await expect(page.locator('.spy')).toBeHidden()
})

test('G-02 有标签筛选时，标签栏把选中的标签捲进看得到的地方', async ({ page }) => {
    await page.goto(`/?tag=${encodeURIComponent('俏皮')}`)
    const tag = page.locator('.index a[data-filter-tag="俏皮"]')
    await expect(tag).toHaveAttribute('aria-current')
    await expect(tag).toBeInViewport({ ratio: 0.95 })
})

test('G-03 点标签栏的标签：筛选生效，没有横向捲动', async ({ page }) => {
    await page.goto('/')
    await page.locator('.index a[data-filter-tag="职场"]').click()
    await expect(shown(page)).toHaveText([Q.A, Q.B])
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
})

test('G-04 点名句上的出处后捲回顶端，新的头条在第一屏', async ({ page }) => {
    await page.goto('/')
    // 测试资料很少，筛选后页面变短时浏览器自己就会捲回顶端；撑高页面才测得到捲动
    await page.evaluate(() => (document.body.style.paddingBottom = '300vh'))
    const f = quote(page, Q.F)
    await f.scrollIntoViewIfNeeded()
    await expect(page.locator('.lead')).not.toBeInViewport()
    await f.locator('.source-link').click()
    await expect(shown(page)).toHaveText([Q.F])
    await expect(page.locator('.lead .quote')).toBeInViewport()
})

test('G-05 「回到顶部」跟标签栏同一排、一样高，不会互相盖住', async ({ page }) => {
    await page.goto('/')
    await page.evaluate(() => (document.body.style.paddingBottom = '300vh'))
    await page.evaluate(() => scrollTo({ top: innerHeight * 1.5, behavior: 'instant' }))
    await expect(page.locator('.to-top')).toBeVisible()
    // 等它滑进来的动画结束再量
    await expect
        .poll(async () => {
            const toTop = (await page.locator('.to-top').boundingBox())!
            const dock = (await page.locator('.index').boundingBox())!
            return [
                Math.round(toTop.y - dock.y),
                Math.round(toTop.height - dock.height),
                toTop.x - (dock.x + dock.width) >= 0,
            ]
        })
        .toEqual([0, 0, true])
})

// 所有标签都整个露出来的数量
function fullyShown(page: Page) {
    return page.locator('.index-list').evaluate((list) => {
        const frame = list.getBoundingClientRect()
        return [...list.children].filter((li) => {
            const box = li.getBoundingClientRect()
            return box.left >= frame.left - 1 && box.right <= frame.right + 1
        }).length
    })
}

test('G-06 手机的标签栏最多露出 3 个，箭头一次翻到下一组，到头的那边箭头停用', async ({ page }) => {
    await page.goto('/')
    const prev = page.locator('.index [data-page="prev"]')
    const next = page.locator('.index [data-page="next"]')
    expect(await fullyShown(page)).toBeLessThanOrEqual(3)
    await expect(prev).toHaveAttribute('aria-disabled', 'true')
    await expect(next).toHaveAttribute('aria-disabled', 'false')
    const fourth = page.locator('.index-list > li').nth(3)
    await expect(fourth).not.toBeInViewport({ ratio: 1 })
    await next.click()
    await expect(fourth).toBeInViewport({ ratio: 1 })
    await expect(prev).toHaveAttribute('aria-disabled', 'false')
    // 平滑捲动途中箭头可能刚好停用（点不到），所以每次按完等它捲完再看要不要再按
    await expect(async () => {
        if ((await next.getAttribute('aria-disabled')) === 'false')
            await next.click({ force: true })
        await expect(next).toHaveAttribute('aria-disabled', 'true', { timeout: 1000 })
    }).toPass()
    await expect(page.locator('.index-list > li').last()).toBeInViewport({ ratio: 1 })
})
