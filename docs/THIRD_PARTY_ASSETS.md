# 第三方视觉资产

## Phosphor Icons

- 用途：Birdora 小程序自绘底部 Dock、“我的”页功能菜单、认证表单、设备信息、首页快捷入口和通用导航控件。
- 上游：Phosphor Icons Core 的 Regular weight，固定提交 [`2b75f3ad12b420c9504ef05df8d2564a28f8500e`](https://github.com/phosphor-icons/core/tree/2b75f3ad12b420c9504ef05df8d2564a28f8500e/assets/regular)。
- 修改：将上游 `fill="currentColor"` 替换为 Birdora 主题色，部分文件按用途重命名；画布与几何路径保持不变。
- 许可：MIT License；Copyright (c) 2023 Phosphor Icons。完整版权与许可声明见 `docs/licenses/PHOSPHOR-ICONS-LICENSE.txt`。

本轮补充或继续使用的图标：

| 本地文件 | Phosphor 图标名 | 使用场景 |
| --- | --- | --- |
| `app/static/birdora/icons/arrow-circle-up.svg` | `arrow-circle-up` | 设备固件更新 |
| `app/static/birdora/icons/binoculars.svg` | `binoculars` | 首页及日记识鸟入口 |
| `app/static/birdora/icons/caret-down-light.svg` | `caret-down` | 日期选择月份指示 |
| `app/static/birdora/icons/caret-left-white.svg` | `caret-left` | 返回与日历翻页 |
| `app/static/birdora/icons/code.svg` | `code` | 设备固件版本 |
| `app/static/birdora/icons/device-mobile.svg` | `device-mobile` | 首页设备入口 |
| `app/static/birdora/icons/envelope.svg` | `envelope` | 邮箱输入 |
| `app/static/birdora/icons/eye.svg` | `eye` | 显示密码 |
| `app/static/birdora/icons/eye-slash.svg` | `eye-slash` | 隐藏密码 |
| `app/static/birdora/icons/hard-drives.svg` | `hard-drives` | 设备存储信息 |
| `app/static/birdora/icons/lock-key.svg` | `lock-key` | 密码输入与私人状态 |

自绘 Dock 的 `home`、`bird`、`notebook`、`profile` 普通态与选中态 SVG 位于 `app/static/birdora/nav/`；“我的”页同族图标位于 `app/static/birdora/profile/`。这些图标只对应四个私人观鸟主任务，不映射任何社区或社交功能。

## 栅格图片与发布门禁

- `home-shrike.jpg`、`home-kingfisher.jpg`、`home-egret.jpg` 的物种对应关系已经核对；无可靠对应图时，客户端使用 Birdora 自有中性剪影，不按数组下标错配照片。
- 仓库目前没有为上述三张照片保留完整的作品页、作者和授权证据；首页 hero、认证背景、设备图、复盘图及头像占位等其他活跃栅格素材也尚无完整来源清单。
- “仅用于课程、作品集或学习展示”不等同于已经取得第三方素材授权。正式发布或商业使用前，内容/版权负责人必须逐项补齐来源、作者和许可证明。
- 隔离工作中的 `SpeciesPhoto` schema、迁移和导入器不属于本次交付，也没有在生产数据副本验证；不得把它们随本版本部署。
