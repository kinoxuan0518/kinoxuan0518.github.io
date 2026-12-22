# 漂流的舱 · The Drifting Cabin

Kino Xuan 的个人主页：一艘靠自转产生重力的飞船里的一节舱，漂在黑洞边上。舱里的东西都可以点开：录像机、唱机、书桌上的笔记本、望远镜、攀岩墙、小杏仁、舱门，还有一块地毯。

The home page of Kino Xuan: one cabin in a spinning ship drifting by a black hole. Everything in it opens up.

- 仍是单页 `index.html`，房间用 WebGL2 实时光线步进绘制。点击攀岩墙时在原页加载 `wall/scene.js` 和本地 Three.js。中文 / English 可切换。
- 在本机运行 `npm run build && python3 -m http.server 8051 --bind 127.0.0.1 --directory dist`，打开 http://127.0.0.1:8051/ 。
- 打开或刷新后，镜头自动从舱外穿过舷窗。点击画面、「跳过」或按 Esc 可略过，系统设置「减少动态效果」会直接进入。唱机尝试播放《原野追逐》。若浏览器拦截，点「开声」或与舱景交互可接续，顶部可以暂停和静音。其余音频在选曲或插带后加载。
- 16 盒带子的图像由本地 `reels.js` 实时绘制。片名显示在录像机下方，点「资料」可看中英片名、年份、主创、曲目和已有短评。点击带架可直接换片，点机器上的 ⏏ 或已装入的带子可退带。
- 攀岩时拖动手脚，岩点亮起时松开。也可长按 Q / W（左右手）、O / P（左右脚）摆动，再松开抓稳。拖动墙面或按左右方向键转视角，「回正」恢复正面。落垫后按空格或点成绩重来。无 WebGL2 时保留 2D 攀岩。望远镜支持双指缩放和回中。
- `wall/three.js` 由 npm 的 `three@0.186.0` 用 esbuild 0.27.2 打成浏览器 ESM，只打包场景用到的导出，许可见 `wall/THREE-LICENSE.txt`。无需 CDN。开场静帧 `entry-w.webp` 和 `entry-t.webp` 由页面 `?shot=0&pose=9&t=5&aa=7&scale=1` 导出的画布生成。
- WebGL2 不可用时显示 `cabin-still.webp`，保留物件入口。可用 `?still=1` 在本地检查静态舱景。
- 部署：网页由 GitHub Pages 发布在 https://kinoxuan0518.github.io/ 。Vercel 只负责 `api/` 下的两个小接口（访问 Vercel 域名的首页会跳回 github.io）。
- 小杏仁（Kino 的 AI persona）：在 Claude 上那一版里借用访客自己的 Claude；在这里走 `api/chat.js`（Vercel 函数），persona 提示词放在服务端 `api/_persona.js`，模型 Key 只在 Vercel 环境变量里。persona 原文在 [`skills/kino-persona/SKILL.md`](skills/kino-persona/SKILL.md)。
- 笔记本的隐形墨水：写完字消失，内容由 `api/ink.js` 发到 Kino 的邮箱。

## 需要在 Vercel 设置的环境变量

| 变量 | 用途 |
| --- | --- |
| `DEEPSEEK_API_KEY` | 小杏仁用的 DeepSeek Key（必填） |
| `INK_TO` | 笔记本留言发到的邮箱（必填） |
| `LLM_MODEL` / `LLM_BASE_URL` | 可选，换模型或换成别家兼容 OpenAI 的接口 |
| `RESEND_API_KEY` | 可选，填了就用 Resend 发信，否则用 FormSubmit（第一次会收到一封激活邮件，点一下即可） |
- 旧版 React 主页保留在 `legacy-react-site` 分支。

字体全部自托管、按页面用到的字做了子集，不依赖任何外部字体服务：霞鹜文楷 LXGW WenKai（`fonts/OFL.txt`），Anton、Space Mono、VT323、Noto Serif SC（来自 google/fonts，`fonts/OFL-*.txt`），均为 SIL Open Font License 1.1。
