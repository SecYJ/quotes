// 捲动区两端的箭头：内容放不下时 host 加上 data-overflow，箭头才出现；一次翻一页，
// 对齐到项目边缘；到头的那边箭头停用（aria-disabled，仍在 Tab 顺序里），
// 还有内容的那一端加上 .more-start / .more-end 淡出。标签栏（横）与 scroll spy（直）共用
const AXES = {
    x: {
        pos: 'scrollLeft',
        size: 'clientWidth',
        total: 'scrollWidth',
        at: 'offsetLeft',
        len: 'offsetWidth',
        pad: ['scrollPaddingLeft', 'scrollPaddingRight'],
    },
    y: {
        pos: 'scrollTop',
        size: 'clientHeight',
        total: 'scrollHeight',
        at: 'offsetTop',
        len: 'offsetHeight',
        pad: ['scrollPaddingTop', 'scrollPaddingBottom'],
    },
} as const

export function startPager(host: HTMLElement, axis: keyof typeof AXES) {
    const list = host.querySelector<HTMLElement>('[data-pager]')!
    const prev = host.querySelector<HTMLButtonElement>('[data-page="prev"]')!
    const next = host.querySelector<HTMLButtonElement>('[data-page="next"]')!
    const a = AXES[axis]
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')

    function sync() {
        const atStart = list[a.pos] <= 1
        const atEnd = list[a.pos] + list[a.size] >= list[a.total] - 1
        prev.ariaDisabled = String(atStart)
        next.ariaDisabled = String(atEnd)
        list.classList.toggle('more-start', !atStart)
        list.classList.toggle('more-end', !atEnd)
    }

    function refresh() {
        host.toggleAttribute('data-overflow', list[a.total] > list[a.size] + 1)
        sync()
    }

    // 往后翻：第一个没整个露出来的项目对齐开头；往前翻：前面最后一个没露出来的对齐结尾。
    // 留出 scroll-padding（淡出的长度），对齐的项目不会落在淡出里
    function page(dir: 1 | -1) {
        const style = getComputedStyle(list)
        const [padStart, padEnd] = a.pad.map((p) => parseFloat(style[p]) || 0)
        const start = list[a.pos] + padStart
        const end = list[a.pos] + list[a.size] - padEnd
        const items = ([...list.children] as HTMLElement[]).filter((el) => !el.hidden)
        const target =
            dir > 0
                ? items.find((el) => el[a.at] + el[a.len] > end + 1)
                : items.findLast((el) => el[a.at] < start - 1)
        if (!target) return
        const to =
            dir > 0 ? target[a.at] - padStart : target[a.at] + target[a.len] + padEnd - list[a.size]
        list.scrollTo({
            [axis === 'x' ? 'left' : 'top']: to,
            behavior: reduced.matches ? 'instant' : 'smooth',
        })
    }

    prev.addEventListener('click', () => page(-1))
    next.addEventListener('click', () => page(1))
    list.addEventListener('scroll', sync, { passive: true })
    new ResizeObserver(refresh).observe(list)
    refresh()
    return refresh
}
