// 阅览页的筛选：所有名句已经在 HTML 里，这里只负责显示/隐藏、排版位置与网址同步
import { splitPunct } from '@/lib/punct'

const SIDE = 3

type Filters = { source: string; tag: string; q: string }

function readFilters(): Filters {
    const p = new URLSearchParams(location.search)
    return { source: p.get('source') ?? '', tag: p.get('tag') ?? '', q: p.get('q') ?? '' }
}

function writeFilters(f: Filters, push: boolean) {
    const p = new URLSearchParams()
    if (f.source) p.set('source', f.source)
    if (f.tag) p.set('tag', f.tag)
    if (f.q) p.set('q', f.q)
    const url = p.size ? `?${p}` : location.pathname
    if (push) history.pushState(null, '', url)
    else history.replaceState(null, '', url)
}

function matches(el: HTMLElement, f: Filters) {
    if (f.source && el.dataset.source !== f.source) return false
    if (f.tag) {
        const tag = f.tag.toLowerCase()
        if (!el.dataset.tags?.split('\n').some((t) => t.toLowerCase() === tag)) return false
    }
    if (f.q && !el.dataset.search?.includes(f.q.toLowerCase())) return false
    return true
}

// 名句内容里的标点是青色，所以重画时也把标点包起来
function appendText(parent: Node, text: string, punct: boolean) {
    if (!punct) return parent.appendChild(document.createTextNode(text))
    for (const run of splitPunct(text)) {
        if (!run.punct) parent.appendChild(document.createTextNode(run.text))
        else {
            const span = document.createElement('span')
            span.className = 'punct'
            span.textContent = run.text
            parent.appendChild(span)
        }
    }
}

function highlight(el: HTMLElement, q: string) {
    for (const node of el.querySelectorAll<HTMLElement>('[data-highlight]')) {
        const text = (node.dataset.text ??= node.textContent ?? '')
        // build 时已经排好没有搜索的样子，第一次不必重画
        if ((node.dataset.shown ?? '') === q) continue
        node.dataset.shown = q
        const punct = node.dataset.punct !== undefined
        node.replaceChildren()
        const lower = text.toLowerCase()
        const needle = q.toLowerCase()
        let at = 0
        if (needle)
            for (let i = lower.indexOf(needle); i !== -1; i = lower.indexOf(needle, at)) {
                appendText(node, text.slice(at, i), punct)
                const mark = document.createElement('mark')
                appendText(mark, text.slice(i, i + needle.length), punct)
                node.append(mark)
                at = i + needle.length
            }
        appendText(node, text.slice(at), punct)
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
    const input = document.querySelector<HTMLInputElement>('#q')!
    const cue = document.querySelector<HTMLElement>('.cue')!
    const cueCount = cue.querySelector<HTMLElement>('.cue-count')!
    const items = [...document.querySelectorAll<HTMLElement>('.quote')]
    // 面板只有标签，出处名称从名句卡片上读
    const sourceNames = new Map(
        [...document.querySelectorAll<HTMLElement>('.quote [data-filter-source]')].map((a) => [
            a.dataset.filterSource!,
            a.textContent?.trim() ?? '',
        ]),
    )

    let filters = readFilters()

    let currentLead: HTMLElement | undefined

    function render(animate: boolean, typing = false) {
        // 打字触发的不回写，否则打出的空白会马上被 trim 掉
        if (!typing) input.value = filters.q
        const visible = items.filter((el) => matches(el, filters))
        for (const el of items) {
            el.hidden = !visible.includes(el)
            highlight(el, filters.q)
        }
        // 按原本的顺序重新分配：第一句到头条，接着几句到侧栏，其余到下方
        visible.forEach((el, i) => (i === 0 ? lead : i <= SIDE ? side : rest).append(el))
        for (const el of items) if (el.hidden) rest.append(el)

        if (animate && visible[0] && visible[0] !== currentLead) {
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
            filters.q && `搜索：「${filters.q}」`,
        ].filter(Boolean)
        status.hidden = parts.length === 0
        statusText.textContent = `${parts.join(' · ')} · ${visible.length} 句`
        onRender(visible)
    }

    document.addEventListener('click', (e) => {
        const a = (e.target as Element).closest<HTMLAnchorElement>(
            '[data-filter-source], [data-filter-tag], .clear',
        )
        if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return
        e.preventDefault()
        if (a.classList.contains('clear')) filters = { source: '', tag: '', q: '' }
        else if (a.dataset.filterSource !== undefined) {
            const s = a.dataset.filterSource
            filters = { ...filters, source: filters.source === s ? '' : s }
        } else {
            const t = a.dataset.filterTag!
            filters = { ...filters, tag: filters.tag.toLowerCase() === t.toLowerCase() ? '' : t }
        }
        writeFilters(filters, true)
        render(true)
        // 换了筛选就回到顶端，从新的头条开始读
        scrollTo({ top: 0 })
    })

    input.addEventListener('input', () => {
        filters = { ...filters, q: input.value.trim() }
        writeFilters(filters, false)
        render(true, true)
    })
    input.form!.addEventListener('submit', (e) => e.preventDefault())

    addEventListener('popstate', () => {
        filters = readFilters()
        render(true)
    })

    render(false)
}
