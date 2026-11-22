// 右边的 scroll spy：标出正在读第几句。悬停时只有一个提示框，跟着指针在格子之间滑动，
// 不会每一格各自淡出淡入；格子高度固定、彼此相连，指针移动时不会落进空隙
function pad(n: number) {
    return String(n).padStart(2, '0')
}

export function startSpy() {
    const nav = document.querySelector<HTMLElement>('.spy')!
    const list = nav.querySelector<HTMLElement>('.spy-list')!
    const no = nav.querySelector<HTMLElement>('.spy-no')!
    const tip = nav.querySelector<HTMLElement>('.spy-tip')!
    const tipNo = tip.querySelector<HTMLElement>('.spy-tip-no')!
    const tipKind = tip.querySelector<HTMLElement>('.spy-tip-kind')!
    const tipText = tip.querySelector<HTMLElement>('.spy-tip-text')!
    const tipSource = tip.querySelector<HTMLElement>('.spy-tip-source')!
    const progress = document.querySelector<HTMLElement>('.progress')!
    const links = [...list.querySelectorAll<HTMLAnchorElement>('a[data-spy]')]
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')

    let order: HTMLElement[] = []
    let active: HTMLElement | undefined

    function linkOf(el: HTMLElement | undefined) {
        return links.find((a) => a.dataset.spy === el?.id)
    }

    function setActive(el: HTMLElement | undefined) {
        if (el === active) return
        linkOf(active)?.removeAttribute('aria-current')
        active = el
        linkOf(el)?.setAttribute('aria-current', 'true')
        const i = el ? order.indexOf(el) : -1
        no.textContent = i >= 0 ? pad(i + 1) : '--'
        progress.style.setProperty('--p', String(i >= 0 ? (i + 1) / order.length : 0))
    }

    // 视窗中间偏上的一条带：碰到这条带的名句里，排最前面的就是正在读的。
    // 在页面最上面一定是头条、捲到底一定是最后一句（很高的视窗里它们可能碰不到那条带）
    const inside = new Set<HTMLElement>()

    function sync() {
        if (scrollY < 1) return setActive(order[0])
        if (scrollY + innerHeight >= document.documentElement.scrollHeight - 1)
            return setActive(order.at(-1))
        const el = order.find((q) => inside.has(q))
        if (el) setActive(el)
    }

    const io = new IntersectionObserver(
        (entries) => {
            for (const e of entries) {
                const el = e.target as HTMLElement
                if (e.isIntersecting) inside.add(el)
                else inside.delete(el)
            }
            sync()
        },
        { rootMargin: '-40% 0px -50% 0px' },
    )

    function quoteOf(a: HTMLAnchorElement) {
        return document.getElementById(a.dataset.spy!)
    }

    function show(a: HTMLAnchorElement) {
        const el = quoteOf(a)
        if (!el) return
        tipNo.textContent = pad(order.indexOf(el) + 1)
        tipKind.textContent = el.querySelector('.kind')?.textContent ?? ''
        tipText.textContent = el.querySelector('.content')?.textContent ?? ''
        tipSource.textContent = [...el.querySelectorAll('.who > *')]
            .map((n) => n.textContent?.trim())
            .filter(Boolean)
            .join(' ')
        const box = a.getBoundingClientRect()
        const navTop = nav.getBoundingClientRect().top
        // 提示框不超出视窗上下
        const half = tip.offsetHeight / 2 + 8
        const center = Math.min(Math.max(box.top + box.height / 2, half), innerHeight - half)
        // 刚打开时直接出现在那一格旁边；已经打开就滑过去
        const opening = nav.dataset.tip === undefined
        if (opening) nav.dataset.snap = ''
        tip.style.setProperty('--y', `${center - navTop}px`)
        if (opening) {
            void tip.offsetWidth
            delete nav.dataset.snap
            nav.dataset.tip = ''
        }
    }

    function hide() {
        delete nav.dataset.tip
    }

    function linkAt(e: Event) {
        return (e.target as Element).closest<HTMLAnchorElement>('a[data-spy]')
    }

    // 只有滑鼠悬停才显示；手指点一下是跳过去，不该留下一个关不掉的提示框
    list.addEventListener('pointerover', (e) => {
        const a = linkAt(e)
        if (a && e.pointerType === 'mouse') show(a)
    })
    nav.addEventListener('pointerleave', hide)
    list.addEventListener('focusin', (e) => {
        const a = linkAt(e)
        if (a?.matches(':focus-visible')) show(a)
    })
    list.addEventListener('focusout', (e) => {
        if (!list.contains(e.relatedTarget as Node | null)) hide()
    })
    // 滑鼠悬停打开的提示框，焦点不在 scroll spy 上也要能用 Esc 关掉
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && nav.dataset.tip !== undefined) hide()
    })
    addEventListener('scroll', sync, { passive: true })
    list.addEventListener('click', (e) => {
        const a = linkAt(e)
        const el = a && quoteOf(a)
        if (!el || e.metaKey || e.ctrlKey || e.shiftKey) return
        e.preventDefault()
        hide()
        const behavior = reduced.matches ? 'auto' : 'smooth'
        // 头条前面还有刊头，回到最上面；其余的句子捲到视窗正中间，
        // 每句至少有两成视窗高，置中后一定盖住判断「正在读」的那条带；比视窗还高的就从开头看起
        if (el === order[0]) scrollTo({ top: 0, behavior })
        else
            el.scrollIntoView({
                behavior,
                block: el.offsetHeight > innerHeight ? 'start' : 'center',
            })
        // 已经在目标位置时不会有 scroll 事件
        sync()
    })

    // 筛选之后只留下看得到的名句
    return function update(visible: HTMLElement[]) {
        hide()
        order = visible
        for (const a of links)
            a.parentElement!.hidden = !visible.some((el) => el.id === a.dataset.spy)
        list.style.setProperty('--n', String(Math.max(visible.length, 1)))
        nav.hidden = visible.length < 2
        const keep = active && visible.includes(active) ? active : undefined
        setActive(undefined)
        setActive(keep)
        inside.clear()
        io.disconnect()
        for (const el of visible) io.observe(el)
        sync()
    }
}
