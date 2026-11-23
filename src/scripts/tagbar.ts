import { startPager } from '@/scripts/pager'

// 底部的标签栏：桌机最多露出 6 个、手机 3 个，其余横向捲动，两端的箭头见 pager.ts
export function startTagBar() {
    const nav = document.querySelector<HTMLElement>('.index')!
    const list = nav.querySelector<HTMLElement>('.index-list')!
    const items = [...list.children] as HTMLElement[]
    const wide = matchMedia('(min-width: 48rem)')

    // 栏宽量到第 6（或 3）个标签的右缘；标签宽度跟着字型与根字级变，所以每次都重量
    function fit() {
        const last = items[(wide.matches ? 6 : 3) - 1]
        if (last && last !== items.at(-1))
            list.style.setProperty(
                '--fit',
                `${last.offsetLeft + last.offsetWidth + parseFloat(getComputedStyle(list).paddingRight)}px`,
            )
        else list.style.removeProperty('--fit')
    }

    fit()
    wide.addEventListener('change', fit)
    new ResizeObserver(fit).observe(items[0]!)
    startPager(nav, 'x')
}
