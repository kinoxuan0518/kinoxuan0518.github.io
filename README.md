# 漂流的舱 · The Drifting Cabin

Kino Xuan 的个人主页：一艘靠自转产生重力的飞船里的一节舱，漂在黑洞边上。舱里的东西都可以点开：录像机、唱机、书桌上的笔记本、望远镜、攀岩墙、小杏仁、舱门，还有一块地毯。

The home page of Kino Xuan: one cabin in a spinning ship drifting by a black hole. Everything in it opens up.

- 仍是单页 `index.html`，房间用 WebGL2 实时光线步进绘制。点击攀岩墙时在原页加载 `wall/scene.js` 和本地 Three.js。中文 / English 可切换。
- 在本机运行 `npm run build && python3 -m http.server 8051 --bind 127.0.0.1 --directory dist`，打开 http://127.0.0.1:8051/ 。
- 打开或刷新后，镜头自动从舱外穿过舷窗。点击画面、「跳过」或按 Esc 可略过，系统设置「减少动态效果」会直接进入。唱机尝试播放《原野追逐》。若浏览器拦截，点「开声」或与舱景交互可接续，顶部可以暂停和静音。其余音频在选曲或插带后加载。
- 点录像机不换页面：镜头从舱里一直推到电视前（`openSet`、`setStand`），快到时由 `av.js` 用同一个视角把这一角细画一遍，叠在舱景上。两边共用一套尺寸 `SET_LAY`（横屏一层带架，竖屏两层），改了要两边一起看：`?shot=0&view=tv` 是近景，加 `&rig=0` 是舱景自己的画面，轮廓应完全重合。按 Esc、点空白处或「退后一步」退回。
- 走近唱机和录像机时，机器由 `av.js` 用 WebGL2 单独渲染，页面上原来的按钮和滑杆变成透明热区叠在上面，键盘和读屏照常可用。唱针可以拖，也可以点唱片上任意一圈，从那里放起；唱针落下时才出声。电视有亮度、音量旋钮，录像机有快退、播放 / 暂停、快进（按住搜索）、片头曲和退带。VU 表读 `audio/vu.json`（各曲目的响度曲线，换歌要重新生成）。
- 16 盒带子的画面在 `tapes.js`，每盒是一段着色器镜头，全部由代码画出，没有外部图像或影视片段；再经 `av.js` 里的录像带信号（`SIGNAL`）和显像管（`tube`）处理。舱里的小电视放的是同一路画面。没有 WebGL2 或显卡上下文丢失时，退回 CSS 机身和 `reels.js` 的二维动画。本地可用 `?shot=0&view=tv&tape=0&tt=18`（第几盒、第几秒）和 `?shot=0&view=rec&r=0&at=0.3` 出静帧。
- 带脊和带面的印刷由 `PRINT`、`drawSpine`、`drawFace` 画出：编号、竖排思源宋体片名、一个小图形、年份，每盒一套配色。指到哪盒，左边墙上就出现它的中英片名、年份、主创、曲目和已有短评；点一下抽出来放进机器，再点 ⏏ 退带归位。画面太矮时上下拖动或滚动，在电视和带架之间移动。
- 攀岩时拖动手脚，岩点亮起时松开。也可长按 Q / W（左右手）、O / P（左右脚）摆动，再松开抓稳。拖动墙面或按左右方向键转视角，「回正」恢复正面。落垫后按空格或点成绩重来。无 WebGL2 时保留 2D 攀岩。望远镜支持双指缩放和回中。
- `wall/three.js` 由 npm 的 `three@0.186.0` 用 esbuild 0.27.2 打成浏览器 ESM，只打包场景用到的导出，许可见 `wall/THREE-LICENSE.txt`。无需 CDN。开场静帧 `entry-w.webp` 和 `entry-t.webp` 由页面 `?shot=0&pose=9&t=5&aa=16&scale=1` 导出的画布生成（宽版 2560×1600，竖版 1000×2165）。改了舱外的光或黑洞就要重新导出，否则开场图和第一帧对不上。
- 清晰度：舱体按显卡能力用较小的画面渲染，每帧错开不到一个像素，多帧叠成屏幕的完整分辨率（`RESOLVE`）。镜头移动时用上一帧的深度判断哪些地方之前看得见，看得见的细节保留，刚露出来的才重算。纹理的细腻程度由 `uFoot` 控制，停稳后按屏幕像素画。改这几处后，要在 2 倍屏上分别看静止、甩动鼠标和停下 1 秒的画面。
- 光：黑洞是主光源，灯串和台灯是小片暖光，指到哪件东西，追光就落到哪件（`index.html` 里的 `lamp`、`AT`），周围不变暗；点开近景时背景保持清晰，不虚化也不压黑；音响和小杏仁的近景会让镜头对准，使舱里那一件正好落在近景后面（`behind`），免得看见两个。舱内整体明暗调 `AMB`（环境光）和 `practical` 里灯串的系数，黑洞打进来的光调 `KEY`。电视近景的机柜和录像机颜色在 `av.js` 里单独写着，房间明暗大改后要跟着对一遍，否则推近时会看出变化。改完要按 `?shot=0&t=14&aa=16&scale=1`（1920×1200）重出 `cabin-still.webp`。
- 渲染：一帧房间切成横条分几次画完（`begin`、`paint`、`finish`），中间把上一帧按深度铺成一张网，从当前视角重新看过去（`present`、`SHEETV`）。被拉开的地方用后面的景补上（`onSheet`），所以没有破洞和重影。人站定时的轻微晃动不用网，直接在 `FINAL` 里微移。
- 流畅：房间有大、中、小三档画幅（`sets`），镜头越快、显卡越慢，用得越小（`roomStep` 里的 `gap`、`off`）；`lag` 记录实际耗时比预计长多少，电脑忙时会自动让一档。120 Hz 屏隔一次刷新画一次，每秒稳定 60 步（`rafMs`）。改这几处后，要看镜头是否每一步都在走、每秒有几张新画面，只看刷新率测不出卡顿；还要在 120 Hz 和显卡繁忙时各测一次。
- 慢显卡：开场先分条计时，算出这块显卡画一百万像素舱体要几毫秒（`unit`），据此定分辨率（`wish`，不低于页面像素的一半），并记在 `localStorage` 的 `kx.u`，下次直接从合适的大小开始。人站定后只重画窗外、开着的电视，再加其余部分的一小块（`someOf`），省下的时间用来保持清晰，不靠缩小画面。合成在小画幅上做，再由 `RESOLVE` 平滑放大、逐帧累积，画面从柔到清，不再从麻点到糊。
- 电视近景按同一个数字（`telly.gpu`）选每秒画面数和画面大小，站定后只重画屏幕，其余分条轮流刷新。带子的着色器还没编译好时屏幕保持蓝屏、计时停在 0，不放雪花；打开电视后其余带子在空闲时逐盒备好。
- 没有显卡、只能靠处理器硬算的浏览器，直接用 `cabin-still.webp` 静态舱体；有显卡但一帧要 1.5 秒以上的也一样（`tooSlow`，至少看 4 条、按中位数判断，免得电脑一时忙碌就被误判）。
- 新增首屏文案或录像带片名后，要重新生成 `fonts/noto-serif-sc-600-core.woff2` 和 `noto-serif-sc-900-core.woff2`（后者含 16 个片名），并更新对应的 `unicode-range`。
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
