# 漂流的舱 · The Drifting Cabin

Kino Xuan 的个人主页：一艘靠自转产生重力的飞船里的一节舱，漂在黑洞边上。舱里的东西都可以点开：录像机、唱机、书桌上的笔记本、望远镜、攀岩墙、小杏仁、舱门，还有一块地毯。

The home page of Kino Xuan: one cabin in a spinning ship drifting by a black hole. Everything in it opens up.

- 仍是单页 `index.html`，没有外部依赖和 CDN，中文 / English 可切换。舱和里面的东西在 Blender 里建模，来回反射的光用 Cycles 算好、烘成贴图，都放在 `room/`；页面用 WebGL2 实时画（`room/room.js`），射进窗的阳光、影子、反光、黑洞和能动的东西现场算。Blender 工程和脚本不在这个仓库里。
- 在本机运行 `npm run build && python3 -m http.server 8051 --bind 127.0.0.1 --directory dist`，打开 http://127.0.0.1:8051/ 。
- 打开或刷新后，镜头自动从舱外穿过舷窗。点击画面、「跳过」或按 Esc 可略过，系统设置「减少动态效果」会直接进入。唱机尝试播放《原野追逐》。若浏览器拦截，点「开声」或与舱景交互可接续，顶部可以暂停和静音。其余音频在选曲或插带后加载。
- 点录像机不换页面，也不另画一遍：镜头走到舱里那台电视前停下（`setStand`），按钮和滑杆是透明的热区，由 `setFit` 摆到实物上，键盘和读屏照常可用。尺寸都在 `SET_LAY`（横屏一层带架，竖屏两层）。按 Esc、点空白处或「退后一步」退回。
- 唱机也是这样（`recStand`、`recFit`）。`av.js` 管唱针、转盘、表头、电视画面和带子怎么动，由 `room/room.js` 和舱一起画出来。唱针可以拖，也可以点唱片上任意一圈，从那里放起；唱针落下时才出声。电视有亮度、音量旋钮，录像机有快退、播放 / 暂停、快进（按住搜索）、片头曲和退带。VU 表读 `audio/vu.json`（各曲目的响度曲线，换歌要重新生成）。
- 16 盒带子各有一段循环短片（`film/*.mp4`），都是为这里渲染的原创画面，没有影视片段和剧照。第一次碰到某盒带子才下载它的短片，再经 `av.js` 里的录像带信号（`SIGNAL`）和显像管处理。短片取不到时，改放 `tapes.js` 里用代码画的镜头；没有 WebGL2 或显卡上下文丢失时，退回 CSS 机身和 `reels.js` 的二维动画。本地可用 `?shot=0&view=tv&tape=0&tt=18`（第几盒、第几秒）和 `?shot=0&view=rec&r=0&at=0.3` 出静帧。
- 带脊和带面的印刷由 `PRINT`、`drawSpine`、`drawFace` 画出：编号、竖排思源宋体片名、一个小图形、年份，每盒一套配色。指到哪盒，左边墙上就出现它的中英片名、年份、主创、曲目和已有短评；点一下抽出来放进机器，再点 ⏏ 退带归位。画面太矮时上下拖动或滚动，在电视和带架之间移动。
- 攀岩就在舱里：镜头推到墙前，墙面是一条循环滚动的木板带，人往上爬，板条往下走（`room/climb.js`）。人物的姿势由 `room/pose.js` 从游戏状态算出；衣服先在 Blender 里做布料模拟，压成 `room/climber.bin` 和 `room/folds.*`，再随姿势变化。
- 攀岩时拖动手脚，岩点亮起时松开。也可长按 Q / W（左右手）、O / P（左右脚）摆动，再松开抓稳。拖动墙面或按左右方向键转视角，「回正」恢复正面。落垫后按空格或点成绩重来。没有 WebGL2 或攀岩的文件取不到时，保留 2D 攀岩。望远镜支持双指缩放和回中。
- 静帧：`entry-w.webp`（2560×1600）和 `entry-t.webp`（1000×2165）是 `?shot=0&pose=9&t=5` 的画面，加载时先显示；`cabin-still.webp`（1920×1200）是 `?shot=0&t=7`；`boot-w.webp`（1440×810）和 `boot-t.webp`（720×1560）是 `?shot=0&cam=0,1.35,1.2,0,1.3,9&t=7`。改了光、黑洞或舱外桁架后都要重新导出，否则开场图和第一帧对不上。
- 加载：先取舱外看得见的部分，镜头还在窗外时取完整个舱（`R.open`、`R.rest`）；触屏设备用 `room/s/` 里小一号的贴图。攀岩的人物在闲下来时或第一次指到墙时才取（`cragMore`）。
- 光：指到哪件东西，追光就落到哪件（`index.html` 里的 `lamp`、`AT`），周围不变暗；点开近景时背景保持清晰，不虚化也不压黑。家具位置、材质或灯变了，要回 Blender 重新烘一遍。
- 流畅：每一帧都从头画，不借用上一帧，所以没有残影，也不会从糊变清。开场时先量出这块显卡画一帧要几毫秒（`full`、`slowness`），定下画幅大小；之后只看有没有漏掉刷新，漏了就把画面缩小一点，跟上了再慢慢放大（`pace`、`fine`）。小画面也跟不上时，改成均匀地隔一次刷新画一次。站定后按完整大小画，每秒 30 张。改这里以后，要在 2 倍屏和 120 Hz 下看移动和静止的画面，还要在显卡繁忙时再看一次。
- 没有显卡、只能靠处理器硬算的浏览器，直接用 `cabin-still.webp` 静态舱体；有显卡但实在太慢的也一样（`measure`）。
- 新增首屏文案或录像带片名后，要重新生成 `fonts/noto-serif-sc-600-core.woff2` 和 `noto-serif-sc-900-core.woff2`（后者含 16 个片名），并更新对应的 `unicode-range`。两个大字库里缺的字放在 `-more` 两个文件里。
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

贴图和部分小物件来自 Poly Haven（CC0），人体来自 MakeHuman / MPFB 和 Blender 官方人体模型（CC0），短片里的马来自 Quaternius（CC0），地球贴图来自 NASA Blue Marble，其余自己建模。

字体全部自托管、按页面用到的字做了子集，不依赖任何外部字体服务：霞鹜文楷 LXGW WenKai（`fonts/OFL.txt`），Anton、Space Mono、VT323、Noto Serif SC（来自 google/fonts，`fonts/OFL-*.txt`），均为 SIL Open Font License 1.1。
