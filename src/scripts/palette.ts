// 搜索面板：刊头的按钮或 Ctrl / ⌘ + K 打开。打字时只更新面板里的结果，页面不动；
// 点一句或按 Enter 才关掉面板、跳到那一句（交给 issue.ts 的 show()）
import { paint } from '@/scripts/paint'

const LIMIT = 8
const RESULT =
    'flex min-h-13 items-center justify-between gap-4 rounded-xl px-3 hover:bg-wash focus-visible:bg-wash focus-visible:-outline-offset-2'

type Show = (el: HTMLElement, q: string) => void

export function startPalette(show: Show) {
    const dialog = document.querySelector<HTMLDialogElement>('.palette')!
    const input = dialog.querySelector<HTMLInputElement>('#q')!
    const list = dialog.querySelector<HTMLElement>('.palette-results')!
    const label = dialog.querySelector<HTMLElement>('.palette-label')!
    const announce = dialog.querySelector<HTMLElement>('.palette-announce')!
    const trigger = document.querySelector<HTMLButtonElement>('.search-open')!
    const kbd = trigger.querySelector<HTMLElement>('.search-kbd')!
    const items = [...document.querySelectorAll<HTMLElement>('.quote')]

    if (/Mac|iPhone|iPad/.test(navigator.userAgent)) kbd.textContent = '⌘ K'

    let found: HTMLElement[] = []
    let announceTimer: ReturnType<typeof setTimeout> | undefined

    function query() {
        return input.value.trim()
    }

    function results() {
        return [...list.querySelectorAll<HTMLAnchorElement>('a')]
    }

    function byline(el: HTMLElement) {
        return [...el.querySelectorAll('.who > *')]
            .map((n) => n.textContent?.trim())
            .filter(Boolean)
            .join(' ')
    }

    function draw() {
        const q = query()
        const needle = q.toLowerCase()
        found = items.filter((el) => el.dataset.search?.includes(needle))
        label.textContent = q ? `找到 ${found.length} 句` : '全部句子'
        // 读屏软件只在停下来打字之后念一次结果数，不是每个字都念
        clearTimeout(announceTimer)
        announceTimer = setTimeout(() => (announce.textContent = label.textContent), 600)
        list.replaceChildren(
            ...found.slice(0, LIMIT).map((el) => {
                const a = document.createElement('a')
                a.className = RESULT
                a.href = `#${el.id}`
                const text = document.createElement('span')
                text.className = 'palette-text min-w-0 truncate text-15 font-semibold'
                const content = el.querySelector<HTMLElement>('.content')!
                // 跳过去的那一句可能已经标了字，原文以 data-text 为准
                paint(text, content.dataset.text ?? content.textContent ?? '', q, true)
                const source = document.createElement('span')
                source.className = 'palette-source flex-none text-12 text-mute'
                paint(source, byline(el), q, false)
                a.append(text, source)
                const li = document.createElement('li')
                li.append(a)
                return li
            }),
        )
    }

    function open() {
        if (!dialog.open) {
            draw()
            dialog.showModal()
        }
        input.select()
    }

    function pick(el: HTMLElement | undefined) {
        dialog.close()
        if (el) show(el, query())
    }

    trigger.addEventListener('click', open)
    dialog.querySelector('.palette-close')!.addEventListener('click', () => dialog.close())

    // closedby="any" 让浏览器自己处理点面板外面关闭；还不支援的浏览器（Safari）看指标位置，
    // 按下与放开都在面板外面才关，在搜索框拖选文字、放开在外面时不会误关
    if (!('closedBy' in HTMLDialogElement.prototype)) {
        function outside(e: PointerEvent) {
            const r = dialog.getBoundingClientRect()
            return (
                e.clientX < r.left ||
                e.clientX > r.right ||
                e.clientY < r.top ||
                e.clientY > r.bottom
            )
        }
        let pressedOutside = false
        dialog.addEventListener('pointerdown', (e) => (pressedOutside = outside(e)))
        dialog.addEventListener('pointerup', (e) => {
            if (pressedOutside && outside(e)) dialog.close()
        })
    }

    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault()
            open()
        }
    })

    input.addEventListener('input', draw)
    input.addEventListener('keydown', (e) => {
        // 中文输入法组字时的 Esc、方向键、Enter 是给输入法的（Safari 组字时 keyCode 是 229）
        if (e.isComposing || e.keyCode === 229) return
        // type="search" 按 Esc 会先清空输入；这里只关面板，下次打开搜索字还在
        if (e.key === 'Escape') {
            e.preventDefault()
            dialog.close()
        } else if (e.key === 'ArrowDown') {
            e.preventDefault()
            results()[0]?.focus()
        }
    })
    input.form!.addEventListener('submit', (e) => {
        e.preventDefault()
        pick(found[0])
    })

    list.addEventListener('keydown', (e) => {
        const links = results()
        const i = links.indexOf(document.activeElement as HTMLAnchorElement)
        if (e.key === 'ArrowDown') {
            e.preventDefault()
            links[Math.min(i + 1, links.length - 1)]?.focus()
        } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            if (i <= 0) input.focus()
            else links[i - 1]?.focus()
        }
    })
    list.addEventListener('click', (e) => {
        const a = (e.target as Element).closest<HTMLAnchorElement>('a')
        if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return
        e.preventDefault()
        pick(document.getElementById(a.hash.slice(1)) ?? undefined)
    })

    // 旧的分享网址带 ?q=：打开面板、填好搜索字，网址里的 q 拿掉（筛选条件留着）
    const params = new URLSearchParams(location.search)
    const shared = params.get('q')
    if (shared !== null) {
        params.delete('q')
        history.replaceState(null, '', params.size ? `?${params}` : location.pathname)
        input.value = shared
        open()
    }
}
