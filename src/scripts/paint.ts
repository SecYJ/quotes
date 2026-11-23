// 把一段文字重画进节点：命中搜索的字包进 <mark>，名句内容里的标点包成青色
import { splitPunct } from '@/lib/punct'

const MARK = 'rounded-[2px] bg-accent-wash text-inherit shadow-[0_0_0_2px_var(--color-accent-wash)]'

function appendText(parent: Node, text: string, punct: boolean) {
    if (!punct) return parent.appendChild(document.createTextNode(text))
    for (const run of splitPunct(text)) {
        if (!run.punct) parent.appendChild(document.createTextNode(run.text))
        else {
            const span = document.createElement('span')
            span.className = 'text-accent'
            span.textContent = run.text
            parent.appendChild(span)
        }
    }
}

export function paint(node: Node, text: string, q: string, punct: boolean) {
    const lower = text.toLowerCase()
    const needle = q.toLowerCase()
    let at = 0
    if (needle)
        for (let i = lower.indexOf(needle); i !== -1; i = lower.indexOf(needle, at)) {
            appendText(node, text.slice(at, i), punct)
            const mark = document.createElement('mark')
            mark.className = MARK
            appendText(mark, text.slice(i, i + needle.length), punct)
            node.appendChild(mark)
            at = i + needle.length
        }
    appendText(node, text.slice(at), punct)
}
