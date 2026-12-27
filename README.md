# Resolution Ratio Grid

Stable Diffusion WebUI Forge Neo 的分辨率比例网格。文生图和图生图各自保留独立的选择，加载时不会覆盖原有宽高。图生图仅在 **Resize to** 模式显示网格。

## 安装与升级

在 Forge Neo 的 `extensions` 目录执行以下命令，然后重启 WebUI。

```sh
git clone https://github.com/ZL1417896412/sd-webui-resolution-ratio-grid.git
```

已安装 Quick Resolution Presets 的用户可直接更新原仓库。如果之前禁用了旧目录，请在扩展管理中重新启用。只需安装一份。

## 使用

1. 选择基准尺寸，或按 64 的步长输入 512 到 2880 之间的数值。
2. 选择标准比例、旧版比例，或填写自定义比例，例如 `16:10`。
3. 选择 64、32、16 或 8 像素对齐。点击 ⇄ 可反转宽高比。

网格以基准尺寸的平方为目标面积，按比例算出宽高，再分别取最近的对齐值。例如选择 **4K**（基准 2880）、**16:9** 和 **÷8**，结果为 3840 × 2160。

每个页面沿用 Forge 原有的宽高限制。计算结果超出范围时，网格会显示提示并保留当前宽高。图生图的 **Resize by** 模式使用缩放倍数。
