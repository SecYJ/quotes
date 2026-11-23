import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'

export default defineConfig({
    // 样式整份内嵌进 HTML：慢网路上少一个来回才画得出第一屏。
    // 内嵌的样式由 security.csp 产生 hash，写进页面的 CSP <meta>；
    // 脚本仍然输出成独立档案（assetsInlineLimit: 0），public/_headers 的 script-src 'self' 就够
    build: { inlineStylesheets: 'always' },
    // <head> 里那行防跳动的内嵌 script（is:inline，Astro 不会替它算 hash）内容固定，hash 写死在这里与 _headers
    security: {
        csp: {
            scriptDirective: { hashes: ['sha256-zzITp/Lc3YIHb4aO0uelSxeGxB/S0L9XiubrJQevwxk='] },
        },
    },
    // 站上没有 Markdown；关掉 Shiki，它的内嵌样式与 CSP 不相容，build 会一直警告
    markdown: { syntaxHighlight: false },
    vite: { plugins: [tailwindcss()], build: { assetsInlineLimit: 0 } },
})
