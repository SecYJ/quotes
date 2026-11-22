// 名句里的标点用青色标出来；build 时排版与浏览器里重画搜索标记都用这里切
const PUNCT = /[，。；：！？、…,.;:!?]/

type Run = { text: string; punct: boolean }

export function splitPunct(text: string) {
    const runs: Run[] = []
    for (const ch of text) {
        const punct = PUNCT.test(ch)
        const last = runs.at(-1)
        if (last?.punct === punct) last.text += ch
        else runs.push({ text: ch, punct })
    }
    return runs
}
