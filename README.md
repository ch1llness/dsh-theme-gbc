# dsh-theme-gbc

[![npm](https://img.shields.io/npm/v/dsh-theme-gbc)](https://www.npmjs.com/package/dsh-theme-gbc)
[![license](https://img.shields.io/github/license/ch1llness/dsh-theme-gbc)](./LICENSE)

**《Girls Band Cry / 哭泣少女乐队》（TOGENASHI TOGEARI · 无刺有刺）** DeepSeek Harness（DSH）1080p60 动态主题插件。

> **非官方同人作品声明 / Unofficial Fan-Made Disclaimer**
> 本项目为免费开源、非商业性质的粉丝自制主题插件。内置壁纸与演出动画均为粉丝向二创生成素材，**不包含**官方动画原片、官方音轨或商业版权资产；《Girls Band Cry》及相关角色版权均归原作版权方（东映动画 / Girls Band Cry 制作委员会）所有。如涉及版权异议，请联系作者立即处理或下架。

---

## 实机预览

**深色模式 · 川崎之夜（TOGENASHI TOGEARI 合体 1080p60 动态舞台）**

![GBC Theme Dark Mode](assets/screenshots/dark-stage.jpg)

**浅色模式 · 极净冰白**

![GBC Theme Light Mode](assets/screenshots/light-stage.jpg)

**设置 → GBC 主题面板（合体 + 五人切换 · 动/静壁纸 · 深/浅色全局同步）**

![GBC Theme Settings Panel](assets/screenshots/settings-panel.jpg)

---

## 特性一览

* **🎬 1080p60 专属开机动画（Startup Splash）**
  * 启动 DeepSeek Harness 时播放 7 秒 GBC 主题开机动画（竖小指 → 五人漫画格 → 全员舞台 → 五人眼神与 `DEEPSEEK HARNESS` 标题）；
  * 每次会话默认播放一次，点击屏幕或按 `ESC` / `Space` / `Enter` 可立即跳过，在设置页支持开关控制与「立即重播」。
* **🎸 6 套合体 & 五人单独 1080p60 无缝循环动态壁纸**（无声 H.264 `+faststart`，支持 HTTP 206 Range 流式加载）
  * **TOGENASHI TOGEARI · 合体舞台**：五人同台川崎 Livehouse 演出循环；
  * **井芹仁菜（Vocal）**：红色霓虹舞台主唱演出循环；
  * **河原木桃香（Guitar）**：蓝调街头与舞台电吉他演奏循环；
  * **安和昴（Drums）**：翡翠绿灯光架子鼓演奏循环；
  * **海老冢智（Keyboard）**：洋红霓虹键盘合成器演奏循环；
  * **Rupa（Bass）**：暖金琥珀舞台贝斯演奏循环。
* **⚡ 动态 / 静态壁纸一键切换**
  * 设置页提供「**动态壁纸 ｜ 静态壁纸**」分段开关：切换至静态模式时自动暂停并隐藏 `<video>` 释放解码占用，回退至高清静态原图。
* **🌗 浅色 / 深色 / 跟随系统直接联动**
  * 内置 **川崎之夜（深色）** 与 **极净冰白（浅色）** 6 套高对比度配色（WCAG AA ≥ 4.5:1），设置页自带「**浅色 ｜ 深色 ｜ 跟随系统**」切换栏，直接同步 DSH 全局主题状态。
* **🪟 100% 通透背景 + 半透明毛玻璃融合**
  * 角色与背景完整清晰展现，无厚重黑幕遮挡；支持自由调节壁纸可见度（40%–100%）与毛玻璃模糊度（0–20px）；
  * 顶部 5 色灯带 + 自定义吉他拨片导航图标，并兼容穿透 `dsh-claude-style` 画布层。
* **🎼 五色和弦代码高亮（Shiki）**
  * 关键字（仁菜红）、函数名（桃香蓝）、字符串（昴绿）、常量（智粉）、参数（Rupa 金），支持「排练室 / Livehouse」两档饱和度。
* **🎨 粉丝 DIY 本地素材导入**
  * 支持在设置页上传本地 `.mp4` / `.webm` / `.webp` / `.gif` / `.jpg` / `.png`（最大 80 MiB）替换任意预设背景，随时一键恢复内置素材。

---

## 安装方法

> 兼容 DeepSeek Harness `>= 0.2.2`（已在 `0.3.0-rc.2` Desktop 端实机验证）。

### 方式一：通过 npm 直接安装（最推荐，国内镜像秒装）
- **DSH 桌面端（Desktop）**：打开左侧 **插件 → 添加插件**，输入 **`dsh-theme-gbc`**，点击安装并启用即可；
- **DSH Web 端**：
  ```bash
  dsh plugin --profile web add dsh-theme-gbc
  ```

### 方式二：通过 DSH 插件市场（`dshmarket`）一键安装
在 DeepSeek Harness 中打开 **插件 → 插件市场 → 主题（Themes）**，搜索 `dsh-theme-gbc` 点击安装并启用。

### 方式三：通过 GitHub Release 预构建压缩包安装（免本地构建）
在桌面端 **插件 → 添加插件** 中粘贴对应版本的 `.tgz` 下载链接，或使用 CLI：

```bash
# DSH Web 端
dsh plugin --profile web add https://github.com/ch1llness/dsh-theme-gbc/releases/download/v0.5.0/dsh-theme-gbc-0.5.0.tgz
```

> **Desktop 桌面端提示**：DSH 桌面端默认使用独立管理的 `desktop` profile，建议直接在应用内的 **插件 → 添加插件** 中输入 `dsh-theme-gbc` 安装，或通过 `dshmarket` 安装。

### 方式四：本地源码开发挂载

```bash
npm install
npm run verify
dsh plugin --profile web add link:./path/to/dsh-theme-gbc
```

---

## 使用说明

1. 安装并启用后，刷新或重启 DeepSeek Harness，在左侧 **设置 → GBC 主题**（或 **插件 → `dsh-theme-gbc` 详情页**）即可进入完整面板；
2. 可随时切换合体 / 五人预设、动态 / 静态壁纸、浅色 / 深色 / 跟随系统、开机动画开关与重播、壁纸可见度与毛玻璃模糊度；
3. 如同时启用了 `dsh-claude-style` 等外观插件，建议在主题冲突时优先关闭其他主题或在 `dsh-claude-style` 中选择跟随宿主，以获得最通透的动态背景效果。

---

## English Overview

**dsh-theme-gbc** is an unofficial, free, non-commercial fan-made live-video animated theme plugin for **DeepSeek Harness (DSH >= 0.2.2)** inspired by *Girls Band Cry (TOGENASHI TOGEARI)*.

- **7 Bundled 1080p60 Loops**: 1 skippable startup splash video + 6 seamless band & member live performance wallpapers (Band, Nina, Momoka, Subaru, Tomo, Rupa), streamed cleanly via HTTP 206 Range requests.
- **Dynamic / Static Wallpaper Switch**: Instantly toggle between 1080p60 video playback and crisp static artwork (pauses and hides `<video>` in static mode to save resources).
- **Light / Dark / System Mode**: 6 WCAG AA compliant light & dark color palettes synced directly with DSH's global `ctx.theme` service.
- **Frosted Glass UI & Five-Member Chord Syntax Highlighting**: Translucent panels, configurable opacity/blur, top 5-color Togenashi accent bar, and custom local `.mp4`/`.webm`/image upload (up to 80 MiB).

**Quick Install (npm):** open **Plugins → Add plugin** in DSH Desktop and enter `dsh-theme-gbc`, or run `dsh plugin --profile web add dsh-theme-gbc`.

---

## 开发与打包（Development）

```bash
npm install
npm run verify   # TypeScript 检查 + 产物与哈希资源构建 + 自动化测试（4/4）
npm pack         # 自动运行 verify 并生成可发布的预构建 .tgz 压缩包
```

## License

[MIT](./LICENSE)
