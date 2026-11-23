# Coding 规则

写 code 时遵守以下规则。

## 1. 函数写法

### 具名函数用 function declaration

模块里的函数都用 `function` 声明，不用 `const x = () => {}`；函数里面的具名小函数也一样。lint 的 `func-style` 会挡。

```ts
// ✅
function formatDate(date: Date) {
    return date.toISOString().slice(0, 10)
}

// ❌
const formatDate = (date: Date) => date.toISOString().slice(0, 10)
```

### Arrow function 只用在 callback

传进另一个函数、当场执行的匿名函数（`map`、`filter`、`addEventListener` 等）用 arrow function。

```ts
// ✅
quotes.map((quote) => quote.content)
input.addEventListener('input', () => render())
```

### Object 的 method 用 method 简写

```ts
// ✅
const storage = {
    get(key: string) {
        return localStorage.getItem(key)
    },
}
```

## 2. 类型

- **只用 `type`，不用 `interface`**；Astro component 的 props 也写成 `type Props = { ... }`。
- 一个档案只有一个 component / function 时，type 直接叫 `Props`。
- 资料的型别从 content collection 的 schema 推出来（`Quote` 来自 `loadQuotes()` 的回传型别），不要另外手写一份。

## 3. Astro 与页面

- **能在 build 时做的就在 build 时做**：资料读取、排序、分组、计数都在 `.astro` 的 frontmatter 或 `src/lib/` 完成；浏览器里的 script 只负责筛选、搜索与网址同步。
- **资料规则放在 schema**：单一档案内的规则写在 `src/content.config.ts` 的 zod schema；需要看到所有档案的规则写在 `src/lib/quotes.ts` 的 `loadQuotes()`，违规就 `throw`，让 build 失败。错误讯息用中文，写出哪个档案、要怎么改。
- **zod 从 `zod` import**：写 `import * as z from 'zod'`，不用 `astro/zod`。eslint-plugin-zod 只认得 `zod`，用 `astro/zod` 的话 zod 规则就不会检查。schema 变数名以 `Schema` 结尾（`quoteSchema`）。`zod` 版本要跟 astro 用的一样，`pnpm why zod` 应该只看到一个版本。
- **不加 UI 框架**（React 等）；互动用原生 TypeScript。
- **import 一律用 `@/` 绝对路径**（`@/lib/quotes`），不用 `./`、`../`，lint 会挡。`@/` 对应 `src/`，由 `tsconfig.json` 的 `paths` 解析。

## 4. 样式

样式用 Tailwind CSS v4：写成元素 class 上的 utility，Tailwind 写不出来的才写进 `src/styles/global.css`。

- 改 UI 外观前先看 [design.md](./design.md)。
- **先用 utility**：版面、间距、字级、颜色、状态（`hover:`、`focus-visible:`、`data-[state=done]:`、`open:`、`backdrop:`、`starting:`、`motion-safe:`、`print:`）都写在 class 上。一次性的值用 arbitrary value（`max-w-[min(41rem,76svh)]`）或 arbitrary property（`[counter-reset:quote]`）。
- **global.css 只放这些**：`@theme` 的 token、`@custom-variant`、`@utility`、`@keyframes`、全站的 `:focus-visible`，以及 utility 写不出来的规则（view transition 的伪元素、`animation-timeline` 捲动驱动的动画、scroll spy 直条的淡出遮罩）。
- **颜色只用 `@theme` 的 token**（`bg-ground`、`text-mute`、`border-line-strong`、`text-accent`…）。不写死色码，也不用 `/N` 透明度修饰（`bg-white/20`）：Tailwind 用 color-mix 混色，跟原本的颜色差一点点；要新的透明度就加一个 token。Tailwind 预设的调色盘已经关掉。青色只用在 design.md 列出的地方。
- **字级用 px 命名**：`text-12` 是 0.75rem、`text-15` 是 0.9375rem，名句是 `text-quote` / `text-lead`。这些 token 不带行高，行高用 `leading-[1.6]` 这种写法另外给。
- **只能固定像素的地方写 `[2px]`**：带鱼屏的根字级会放大到 125%、150%，`h-0.5` 这类 rem 值会跟着变大。进度线、scroll spy 的格线这种要固定粗细的，写成 `h-[2px]`、`w-[6px]`。
- **名句的样式跟着位置变**：issue.ts 会把名句搬到头条、侧栏或下方，所以用 global.css 定义的 variant：`lead:`（在头条里）、`feed:`（在往下的句子里）、`right:` / `center:`（48rem 以上三句一轮的靠右、置中）、`arrived:`（头条换人）、`pending:`（网址带筛选、还没筛好）、`current:`（`aria-current`）。
- **class 要写成完整字串**：Tailwind 只扫 `src/pages`、`src/components`、`src/scripts` 的原始码找 class，用字串拼出来的 class（`` `col-start-${n}` ``）扫不到。script 产生的元素把 class 写成常数（palette.ts 的 `RESULT`、paint.ts 的 `MARK`）。
- **语意 class 留着**：`quote`、`content`、`spy-list`、`palette-results` 这些名字没有样式，是 script 与 E2E 测试找元素用的，写在 utility 前面，不要删。
- 不写 `style="…"` 属性：CSP 只放行 Astro 算过 hash 的内嵌样式，属性上的样式会被挡。要动态的值就在 script 里用 `style.setProperty('--x', …)` 设 CSS 变数，class 上用 `translate-y-[calc(var(--y,0px)-50%)]` 这样读。
- 卡片、阴影、毛玻璃只用在 design.md 列出的浮动元件（标签栏、scroll spy、提示框、搜索框、复制按钮）；名句本身不加底色块。
- 新的版面规则先写手机，再用 `md:`（48rem 以上，唯一的断点）往上加。

## 5. 格式与 lint

- 格式交给 oxfmt（4 格缩进、每行 100 字元、不加分号、单引号），不要手动排版；提交前跑 `pnpm fmt` 与 `pnpm lint`。
