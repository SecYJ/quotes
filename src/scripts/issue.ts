// 阅览页的筛选：所有名句已经在 HTML 里，这里只负责显示/隐藏、排版位置与网址同步。
// 搜索不是筛选：打字时页面不动，选了一句才用 show() 跳过去（见 palette.ts）
import { paint } from '@/scripts/paint'

const SIDE = 3

type Filters = { source: string; tag: string }

// 载入，或点筛选 / 上一页：后者用 view transition
type Change = 'load' | 'navigate'

function readFilters(): Filters {
    const p = new URLSearchParams(location.search)
    return { source: p.get('source') ?? '', tag: p.get('tag') ?? '' }
}

function writeFilters(f: Filters) {
    const p = new URLSearchParams()
    if (f.source) p.set('source', f.source)
    if (f.tag) p.set('tag', f.tag)
    history.pushState(null, '', p.size ? `?${p}` : location.pathname)
}

function matches(el: HTMLElement, f: Filters) {
    if (f.source && el.dataset.source !== f.source) return false
    if (f.tag) {
        const tag = f.tag.toLowerCase()
        if (!el.dataset.tags?.split('\n').some((t) => t.toLowerCase() === tag)) return false
    }
    return true
}

// 搬到 parent 的最后面；moveBefore 搬动时元素里的焦点等状态会留着
function move(parent: Element, el: Element) {
    if ('moveBefore' in parent) parent.moveBefore(el, null)
    else (parent as Element).append(el)
}

// 在一句名句里标出搜索字（q 为空就还原成 build 时的样子）
function highlight(el: HTMLElement, q: string) {
    for (const node of el.querySelectorAll<HTMLElement>('[data-highlight]')) {
        const text = (node.dataset.text ??= node.textContent ?? '')
        if ((node.dataset.shown ?? '') === q) continue
        node.dataset.shown = q
        node.replaceChildren()
        paint(node, text, q, node.dataset.punct !== undefined)
    }
}

export function startIssue(onRender: (visible: HTMLElement[]) => void) {
    const lead = document.querySelector<HTMLElement>('.lead')!
    const feed = document.querySelector<HTMLElement>('.feed')!
    const side = document.querySelector<HTMLElement>('.side')!
    const rest = document.querySelector<HTMLElement>('.rest')!
    const empty = document.querySelector<HTMLElement>('.empty')!
    const status = document.querySelector<HTMLElement>('.status')!
    const statusText = status.querySelector<HTMLElement>('.status-text')!
    const cue = document.querySelector<HTMLElement>('.cue')!
    const cueCount = cue.querySelector<HTMLElement>('.cue-count')!
    const items = [...document.querySelectorAll<HTMLElement>('.quote')]
    // 出处名称从名句卡片上读
    const sourceNames = new Map(
        [...document.querySelectorAll<HTMLElement>('.quote [data-filter-source]')].map((a) => [
            a.dataset.filterSource!,
            a.textContent?.trim() ?? '',
        ]),
    )
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')

    let filters = readFilters()
    let currentLead: HTMLElement | undefined
    let marked: HTMLElement | undefined

    function render(change: Change, after?: (transition: boolean) => void) {
        const transition =
            change === 'navigate' && 'startViewTransition' in document && !reduced.matches
        function update() {
            apply(change, !transition)
            after?.(transition)
        }
        // 连续点（例如连按上一页）时新的转场会跳过旧的，旧的 ready 会以 AbortError 失败，那是预期的
        if (transition) document.startViewTransition(update).ready.catch(() => {})
        else update()
    }

    function apply(change: Change, arrive: boolean) {
        const visible = items.filter((el) => matches(el, filters))
        for (const el of items) el.hidden = !visible.includes(el)
        // 换了筛选，上一次搜索跳过去时标的字就不留了
        if (marked) highlight(marked, '')
        marked = undefined
        // 按原本的顺序重新分配：第一句到头条，接着几句到侧栏，其余到下方
        // 载入时没有筛选，build 出来的顺序就是对的，不必搬
        if (change !== 'load' || filters.source || filters.tag) {
            const focused = document.activeElement as HTMLElement | null
            visible.forEach((el, i) => move(i === 0 ? lead : i <= SIDE ? side : rest, el))
            for (const el of items) if (el.hidden) move(rest, el)
            // 不支援 moveBefore 的浏览器搬动时会掉焦点，搬完放回去
            if (focused?.isConnected && document.activeElement === document.body)
                focused.focus({ preventScroll: true })
        }

        if (change !== 'load' && arrive && visible[0] && visible[0] !== currentLead) {
            currentLead?.classList.remove('arrive')
            visible[0].classList.remove('arrive')
            void visible[0].offsetWidth
            visible[0].classList.add('arrive')
        }
        currentLead = visible[0]

        empty.hidden = visible.length > 0
        lead.hidden = visible.length === 0
        feed.hidden = visible.length < 2
        rest.hidden = visible.length <= 1 + SIDE
        cue.hidden = visible.length < 2
        cueCount.textContent = String(Math.max(visible.length - 1, 0))
        for (const a of document.querySelectorAll<HTMLAnchorElement>('.index [data-filter-tag]')) {
            const current = a.dataset.filterTag!.toLowerCase() === filters.tag.toLowerCase()
            a.toggleAttribute('aria-current', current)
            // 标签栏可以横向捲动，选中的标签要捲进看得到的地方
            if (current) a.scrollIntoView({ block: 'nearest', inline: 'nearest' })
        }

        const parts = [
            filters.source && `出处：${sourceNames.get(filters.source) ?? filters.source}`,
            filters.tag && `标签：${filters.tag}`,
        ].filter(Boolean)
        status.hidden = parts.length === 0
        statusText.textContent = `${parts.join(' · ')} · ${visible.length} 句`
        onRender(visible)
    }

    function scrollToQuote(el: HTMLElement, instant: boolean) {
        const behavior = instant || reduced.matches ? 'instant' : 'smooth'
        // 比视窗还高的句子从开头看起，其余捲到视窗正中间
        el.scrollIntoView({ behavior, block: el.offsetHeight > innerHeight ? 'start' : 'center' })
    }

    document.addEventListener('click', (e) => {
        const a = (e.target as Element).closest<HTMLAnchorElement>(
            '[data-filter-source], [data-filter-tag], .clear',
        )
        if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return
        e.preventDefault()
        if (a.classList.contains('clear')) filters = { source: '', tag: '' }
        else if (a.dataset.filterSource !== undefined) {
            const s = a.dataset.filterSource
            filters = { ...filters, source: filters.source === s ? '' : s }
        } else {
            const t = a.dataset.filterTag!
            filters = { ...filters, tag: filters.tag.toLowerCase() === t.toLowerCase() ? '' : t }
        }
        writeFilters(filters)
        // 「清除筛选」按下去之后自己会藏起来，焦点移到新的头条，不掉回 <body>
        const refocus = a.classList.contains('clear')
        // 换了筛选就回到顶端，从新的头条开始读；转场时直接跳，让新画面就是顶端
        render('navigate', (transition) => {
            if (refocus) lead.querySelector<HTMLElement>('.quote')?.focus({ preventScroll: true })
            scrollTo({ top: 0, behavior: transition ? 'instant' : 'auto' })
        })
    })

    addEventListener('popstate', () => {
        filters = readFilters()
        render('navigate')
    })

    render('load')
    // <head> 里的内嵌 script 在网址带筛选时先把内容藏起来，免得先画出全部再跳动（CLS）
    document.documentElement.classList.remove('pending')

    // 搜索面板选了一句：被目前的筛选藏起来的话先清掉筛选，再捲过去，并标出搜索字
    return function show(el: HTMLElement, q: string) {
        function land(instant: boolean) {
            highlight(el, q)
            marked = el
            // 焦点跟着到那一句，下一个 Tab 从这里接着走
            el.focus({ preventScroll: true })
            scrollToQuote(el, instant)
        }
        if (!el.hidden) return land(false)
        filters = { source: '', tag: '' }
        writeFilters(filters)
        render('navigate', land)
    }
}
