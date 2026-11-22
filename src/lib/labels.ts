import type { Quote } from '@/lib/quotes'

// 剧和书是作品，用书名号；现实生活与其他是情境，不加
export function sourceName(source: Quote['source']) {
    return source.type === 'drama' || source.type === 'book' ? `《${source.title}》` : source.title
}

export function formatDate(date: Date) {
    return `${date.getUTCFullYear()} 年 ${date.getUTCMonth() + 1} 月 ${date.getUTCDate()} 日`
}

// 页边的日期：只写月日，年份另外小字标
export function monthDay(date: Date) {
    return `${date.getUTCMonth() + 1}月${date.getUTCDate()}日`
}

export function isoDate(date: Date) {
    return date.toISOString().slice(0, 10)
}

const KIND: Record<Quote['source']['type'], string> = {
    drama: 'DRAMA',
    book: 'BOOK',
    real_life: 'LIFE',
    other: 'OTHER',
}

export function kindLabel(source: Quote['source']) {
    return KIND[source.type]
}

// 出处名称的第一个字，放在名句旁边的圆里
export function initial(source: Quote['source']) {
    return [...source.title][0] ?? ''
}
