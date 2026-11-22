---
name: 拾句
description: 45° 网格：近黑的底，远处一片转了 45° 的透视网格，句子用很粗的黑体，标点是青色
colors:
    ground: '#07070a'
    ink: '#f4f4f6'
    soft: '#c9cad1'
    mute: '#8b8d98'
    accent: '#5eead4'
    line: 'rgb(255 255 255 / 0.08)'
    line-strong: 'rgb(255 255 255 / 0.14)'
typography:
    lead-quote:
        fontFamily: "'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans CJK SC', system-ui, sans-serif"
        fontSize: 'clamp(2.25rem, 0.9rem + 5.6vw, 6.25rem)'
        fontWeight: 900
        lineHeight: 1.18
    quote:
        fontFamily: "'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans CJK SC', system-ui, sans-serif"
        fontSize: 'clamp(1.875rem, 0.9rem + 4vw, 4.25rem)'
        fontWeight: 900
        lineHeight: 1.28
    label:
        fontFamily: "ui-monospace, 'SFMono-Regular', 'JetBrains Mono', Menlo, Consolas, monospace"
        fontSize: '0.75rem'
        letterSpacing: '0.16em'
        fontFeature: '"tnum"'
rounded:
    pill: '999px'
    tip: '1rem'
spacing:
    gutter: 'clamp(1rem, 3.5vw, 3rem)'
    page: '75rem'
---

# Design System: 拾句

## Overview

**来源**：claude.ai 上的设计稿「名句 app 阅读页 prototype」里的 **v4 首页 · 45° 菱形网格**（2026-11-23 套用；之前是「夜里的摘抄本」）。

一页近黑的底，远处铺着一片透视地板网格，转了 45°，看起来是菱形格子，往四周淡进黑暗里；几格偶尔浮起来、发一点青光又落回去。上面是很大、很粗的黑体句子，一句占一段，慢慢往下读。个性来自三样东西：45° 网格、900 字重的句子、青色的标点。

**Key Characteristics:**

- 最新一句是头条，几乎占满第一屏；其余一句一段，三句一轮靠左、靠右、置中交错。
- 标点（，。；：！？、…）一律青色，这是句子里唯一的颜色。
- 标注（号码、类型、日期、标签、句数）用等宽字、大写、加宽字距。
- 控件是浮在网格上的毛玻璃药丸：搜索框、底部标签栏、复制按钮、scroll spy。

## Colors

- **Ground `#07070a`**：整页底色，也是 `theme-color`。
- **Ink `#f4f4f6`**：句子、站名、出处。
- **Soft `#c9cad1`**：笔记、状态列、控件上的字。
- **Mute `#8b8d98`**：标注、标签、出处细节、句数。对底色约 6:1。
- **Line**：`rgb(255 255 255 / 0.08)` 句与句之间的线；`0.14` 控件的边框与网格线。
- **Accent `#5eead4`（青）**：见下面的规则。

**The Accent Rule.** 青色只用在：句子里的标点、号码（`01`）、目前的阅读位置（进度线、scroll spy 的那一格、提示框的号码）、「最后写下」那一行的点、搜索命中的淡底、复制成功、「清除筛选」、焦点框与文字选取，以及网格里浮起来的少数几格。标签、出处、日期都不用青色。

## Typography

只用系统字体，不下载网页字体（慢网路上第一屏不必等字体）。

- **黑体**（PingFang SC / 微软雅黑 / Noto Sans CJK）：句子 900，站名 800，出处 700。系统没有 900 的字重时浏览器会用最粗的那一档。
- **等宽**（ui-monospace / SF Mono / JetBrains Mono）：所有标注，`tabular-nums`。
- 字级：头条 2.25–6.25rem → 一般句子 1.875–4.25rem → 站名 1.0625rem → 出处 1rem → 标注 0.625–0.8125rem。
- 头条只在标点后换行（`word-break: keep-all` 加 `text-wrap: balance`）；其余 `text-wrap: pretty`，太长的字串可以从中间断（`overflow-wrap: anywhere`）。

## Layout

- 页面最宽 75rem，左右留 `clamp(1rem, 3.5vw, 3rem)`；48rem 以上右边多留 2.5rem 给 scroll spy。
- 刊头：左边 logo + 「拾句 / QUOTES」，右边搜索框（药丸，内含总句数）。下面一行「● 最后写下 … ——— N 句 · M 个出处」。
- 头条：48rem 以上至少 `min(41rem, 76svh)` 高，垂直置中；下面是「往下滑 · 还有 N 句」与一条会流动的细线。
- 往下：每句一段，48rem 以上至少 `min(37.5rem, 80svh)` 高，句与句之间一条 Line；三句一轮靠左、靠右、置中。每段后面有一个只有描边的大号码（18.75rem，`-webkit-text-stroke`）。
- 手机（窄于 48rem）：全部靠左，没有描边号码，没有 scroll spy。
- 带鱼屏：140rem 以上根字级 125%，200rem 以上 150%。

## Elevation & Depth

深度只有两层：最底下的 3D 网格（固定在视窗上，不随页面卷动），以及浮在上面的控件（毛玻璃 + 大阴影）。句子本身是平的。

## Components

- **Logo**：Gemini 设计的「」括号框住一格青色 45° 菱形（`src/assets/logo.svg`）；favicon 是同一个图形加深色圆角底（`public/favicon.svg`）。
- **搜索框**：药丸形，聚焦时边框变淡青。搜句子、说话人与出处。
- **状态列**：有筛选或搜索时出现，写出条件与句数，附「清除筛选」。
- **名句**：等宽标注（号码 —— 类型 日期）→ 句子 → 出处名称第一个字的圆 + `说话人 · 出处 出处细节`（出处是筛选连结）→ 笔记（前面一个 NOTE 标注）→ `#标签`（筛选连结）与复制按钮。
- **复制按钮**：44px 的毛玻璃圆，只有图标，`aria-label` 是「复制这句名句」；成功时变青色的勾，1.6 秒后恢复，失败时换成叉；结果写进 `aria-live` 区域。
- **标签栏**（索引）：固定在底部中间的药丸，「全部」加每个标签与句数，太多时横向卷动；目前的标签是白底黑字，并自动卷进看得到的地方。
- **Scroll spy**：固定在右边中间的直条，上面是目前的号码，下面每句一格。格子占满直条的宽度、高度固定、一格接一格没有空隙（指针移动时不会掉进空隙）；句子多时格子变矮（整条最多约 60vh，一格最矮 2px），目前那格是在自己格子里拉长的青色短线。只有滑鼠悬停会出现提示框，手指点一下就是跳过去；Esc 关掉提示框。悬停或用键盘聚焦时，左边出现**一个**提示框（号码 · 类型、句子、出处）：第一次出现时直接出现在那格旁边，之后在格子之间移动时只是滑过去、换内容，不会每一格各自淡出淡入。点格子会卷到那一句，网址不变。
- **进度线**：视窗最上方 2px 的青线，长度是读到第几句。
- **空状态**：虚线框，「这里没有符合的句子。」加「清除筛选」。

## Motion

- 网格浮起的格子：transform + opacity，5–12 秒一轮。
- 往下的句子：支援 `animation-timeline: view()` 的浏览器在卷进来时淡入上移；不支援就直接显示；列印时不做（不然没卷到的句子会印成空白）。
- 头条换人（筛选后）：从模糊淡入 0.6s。
- 提示框：出现 0.15s 淡入，移动 0.22s `cubic-bezier(0.2, 0.8, 0.2, 1)`。
- `prefers-reduced-motion` 时关掉网格、提示线、头条的动画与平滑卷动。
- 第一次载入时不做任何进场动画：开头就是不透明的字，FCP 不必等动画。

## Do's and Don'ts

- **Do** 让每句名句都带出处；出处与标签永远可以点。
- **Do** 悬停时只把底线或字色调亮；出处连结悬停是底线变白，不变青色。
- **Do** 新的强调用字级、字重或明暗，不用新颜色。
- **Don't** 把青色用在 The Accent Rule 以外的地方。
- **Don't** 写 `style="…"` 属性（CSP 会挡），动态的值用 CSS 变数。
- **Don't** 加网页字体或外部资源；第一屏要能只靠一个 HTML 档画出来。
- **Don't** 加设计稿里有、但 docs/init.md 没列的功能（自动换句、无限轮播、阅读页、类型筛选）。
