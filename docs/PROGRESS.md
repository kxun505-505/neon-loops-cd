# 主进度（新 session 先读这一份）

更新：2026-12-04（新手引导、剧情视频条 + 提前买视频）。只写"现在是什么样、怎么接着做"。为什么这么做、用户原话、否掉的方案，按日期查 `docs/DEVLOG.md`。
规矩全文在 `AGENTS.md` 第 2 节和 `~/.kiro/steering/rotate-rings-demo.md`（每个 session 自动带上）。

## 1. 项目和用户的规矩（最要紧的几条）

- **NEON HEIST · Ring Puzzle**：圆环解扣解谜网页游戏，对标 Rotate Rings，迈阿密霓虹 + 劫案氛围，每 20 关一章，每章一个原创成年女生陪玩（右下角立绘），通关解锁剧情插画和视频。纯 HTML + Canvas + 原生 JS，无构建。
- 回复用中文，短、直白；用户不想被反复确认，自己选合理默认直接做，假设合成一句。只改用户点名的范围。
- 红线：不用 GTA/Rockstar 的任何东西；Google Play 尺度（性感可以，不露、不做性暗示姿势）；不 force push；不动 `docs/_backup/`。
- 本机 Node v20：`.tools/node/bin/node`；ffmpeg：`.tools/ffmpeg`（macOS 13，新版 Node 跑不了）。

## 2. 网址、分支、工作区

| 网址 | 用途 | 本地分支 / 工作区 | 推送 |
|---|---|---|---|
| https://kxun505-505.github.io/neon-loops-cd/ | **第三个链接，用户现在常用的测试版**，最新功能都在这里 | `pub-heist`，工作区 `.tools/wt-pub` | `git push cd pub-heist:main`（可直接推） |
| https://kxun505-505.github.io/neon-loops-staging/ | 第二个链接。**12-04 用户让把第三个链接（`b1e6a0c`，新手引导版）整份备份到这里**，没有强推：在旧的 `6102499` 上面加了一个合并提交 `bdd201a`（内容 = `b1e6a0c`），本地分支 `staging-backup-1204` | 本地 `fx-b`、`staging` 还是旧的 12-02 图标版 | 先问用户 |
| https://kxun505-505.github.io/neon-heist/ | 正式版，停在 12-02 图标那次 | `main` | 必须用户确认 |

- `pub-heist` 比 `fx-b` 多约 60 个提交，**是现在真正的开发主线**。备份：`git push origin pub-heist:pub-heist`（产品主仓库的一个分支，不发布网站）。
- 主目录 `~/Desktop/rotate-rings-demo` 检出的是旧分支 `fx-100`，有很多没提交的文档改动。**正式文档以 `.tools/wt-pub/docs/` 为准**，改完复制一份到主目录 `docs/`（用户在那里看）。`.tools/wt-heist` 是被否掉的画法，别用。
- `assets-src/`（4K 母版）不进 git，主目录和 wt-pub 各有一份。

## 3. 改完怎么发第三个链接

```sh
cd ~/Desktop/rotate-rings-demo/.tools
python3 -m http.server 8131 --bind 127.0.0.1 --directory wt-pub &      # 本地看 http://127.0.0.1:8131/
NODE_PATH=$PWD/pw/node_modules PLAYWRIGHT_BROWSERS_PATH=$PWD/pw/browsers ./node/bin/node wt-pub/tools/smoke-run.js 8131 [iphone]   # 两次都要 58/58
cd wt-pub && zsh tools/stamp.sh && git add <文件> && git commit -m "…" && git push cd pub-heist:main
# 等约 90 秒，用 curl 看线上 sw.js 的 V 是不是新版本号
```

- 过关弹窗缩略图不晃：`NODE_PATH=... ./node/bin/node wt-pub/tools/win-thumb-check.js 8131`，4 关都要 OK（角度 / 位置 / 动画数全 0）。
- 冒烟：`tools/smoke-run.js` 用 WebKit 打开 `tools/smoke.html`（电脑版和 iphone 各 58 项）。
- 每次发布后在 `docs/DEVLOG.md` 末尾加一条（主目录和 wt-pub 两份都加，只追加）：做了什么、用户原话、否掉的方案和原因。

## 4. 本机出图（用户已授权，只给本项目用）

```sh
/Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex exec --skip-git-repo-check -C . --sandbox read-only \
  -c model_reasoning_effort='"low"' "$(cat prompt.txt)" --image=ref.png > log.txt
grep -o "/Users/zhanghanchao/.codex/generated_images/[^ ]*\.png" log.txt   # 出好的图
```

- 一张 1.5-3 分钟，可以 4 张并行。用用户 ChatGPT 套餐额度，不另外花钱。
- **换表情 / 眨眼不要整张重画**（人会偏）：先出 idle，裁出脸让 Codex 只改表情，再羽化贴回 idle（眨眼只贴两只眼睛），身体像素和透明通道不变。参考 `tools/blink-patch.js`。
- 立绘母版 2160×2880 → 游戏 WebP：`ffmpeg -i X.png -vf "scale=-2:1080:flags=lanczos" -c:v libwebp -quality 86 -alpha_quality 90 X.webp`（`tools/assets.sh` 在 wt-pub 里跑不起来，手动转）。

## 5. 现在的状态

| 部分 | 状态 | 细节 |
|---|---|---|
| 关卡 | 第 1-100 关已生成；第三个链接放开到第 60 关。锁扣规则 12-03 定稿 | DEVLOG 12-03「锁扣与环的规则定稿」，`docs/level-rules-v2.md` |
| 第 1 章 SUNSET COAST（1-20） | Kira，9 个表情 + 眨眼，完成 | `docs/ch1-character.md` |
| 第 2 章 TOKYO RAIN（21-40） | Mika，9 个表情 + 眨眼（12-03 重出眨眼、修了背景光跳），东京湾黄昏背景，21-40 集剧情接进游戏 | `docs/ch2-character.md` |
| 第 3 章 PARIS GOLD（41-60） | 名字已改，背景还是 2 号金色海滩，右下还是占位女生。Margaux 设定图 **v6 定稿**（金色哑光棉 T 恤 + 浅蓝高腰直筒牛仔裤，短外翻卷发贴脖子）。**12-05 41-60 集插画（40 张 + 4 段视频）已接进游戏**；**12-03 晚按用户要求重出了 9 张立绘**（取景和 Kira、Mika 一致、表情幅度小，在 `assets-src/ch3/girl-v2/final/` 和 `webp/`，等用户看过再接进游戏；旧草稿 `assets-src/ch3/girl/` 作废） | `docs/ch3-character.md`、`docs/ch3-gpt-asset-pack.md` 开头 |
| 第 4、5 章 BAYOU DUSK / MIDNIGHT RUN | 占位 | — |
| 选关（点左上关卡条） | **v5**（12-05）：不显示名字；Vivian、Nico 在球网另一边，头被网边挡一点；Kira 左下垫球，Margaux 躺椅在左边网柱下，Mika（新图，无眼镜）在右边向 Kira 要球 | `docs/beach-select-gpt.md`、`src/main.js` 的 `BV_POS` |
| 新手引导（1-3 关） | 12-04 上线第三个链接：Kira 示范、点不动和提示键、只做一次。存档键 `neonheist-guide`；老玩家、`?level=`、`?noguide`、iframe 里不触发 | DEVLOG 12-04 |
| 点右下女生（剧情视频条） | 12-04 上线第三个链接：照效果页 `tools/mockup/win-reel.html` 右图，只放视频、左右滑；最右一段黑白锁着，点了提示「通关第 N 关，或花 $X 买下」。钱包 = 首通进账总和 − 买视频花的，价格 = 那一关进账 × 3 | `docs/reel-unlock.md` |
| 引导道具 + HEIST PASS 订阅 | 12-04 上线第三个链接（网页版）：月订阅 $9.99，无限提示 + 全部剧情视频 + 免广告；手电筒数字、金币条「+」、订阅页、过章 +1。没接苹果内购，现在是测试购买。条款 `terms.html`、隐私 `privacy.html`。暂缓：原生壳、推送 | `docs/subscription.md`，DEVLOG 12-04 |
| 剧情 | **第 3 章 41-60 集已在游戏里**（分镜 `docs/ch3-storyboard-41-60.md`，插画 `assets/ch3/story/`，译文 ja/ko/pt/ru 是我翻译的）；第 1 章 1-20 集、第 2 章 21-40 集在游戏里；点右下角色打开剧情回放；断网缓存 | `docs/ch1-storyboard-06-60.md`、`docs/ch2-gpt-delivery-21-40.md`、`docs/story-reel-gpt.md` |
| 剧情气泡摆位 | 12-05 第三个链接：第 1-10 关手摆（`src/storypos.js`，百分比坐标，气泡放人物旁边空地，尾巴指脸外缘）；`src/storylayout.js` 换算和避让；第 11 关起仍是旧分区，等用户看过再摆 | DEVLOG 12-05 |
| 美术规范 | GTA 加载画面式漫画风（墨线、硬边赛璐珞、网点） | `docs/art-bible.md` |

## 6. 停着 / 待办（用户没开口前不要做）

- Margaux 9 张立绘已重出，等用户看过；通过后转进 `assets/ch3/girl/`，`src/chapters.js` 照 Mika 写 `expr`。
- 41-60 集 GPT 交付包（照 `docs/ch2-gpt-delivery-21-40.md` 格式，把分镜里的 token 展开）：用户确认分镜后再做。
- 第 3 章接 Margaux（`src/chapters.js` 照 Mika 那样写 `expr`，台词在 `docs/ch3-character.md`）。
- 选关：第 5 章女主还没位置；旧效果页 `tools/mockup/beach-select.html` 还是 v2。
- 第二个链接和正式版要不要同步第三个链接的内容：先问用户。
- 广告：只有暂定方案 `docs/ads-plan.md`，用户说「开始开发」才动代码。

## 7. 细节去哪查

- 为什么、用户原话：`docs/DEVLOG.md`（按日期，最新在末尾）。
- 代码结构、规则模型、完整发布检查：`AGENTS.md` 第 3、4 节。
- 各章人物和出图需求：`docs/chN-character.md`、`docs/chN-gpt-asset-pack.md`。
- 这里都查不到的：回 12-03 的旧 session 问。
