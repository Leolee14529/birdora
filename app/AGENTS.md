# AGENTS.md - Birdora Frontend Engineering Rules

本文件是 Birdora 前端项目的长期工程协作规则。所有 Agent 和开发者在修改本前端仓库代码前，都必须先阅读并遵守本文件。

当前本地路径通常为：

```text
G:/birdora/app/
```

但规则作用范围以本文件所在的前端仓库为准，而不是固定绑定某一个本地绝对路径。

本文件只适用于 Birdora 前端仓库，不适用于 `birdora-server`。后端规则应单独写在后端仓库的 `AGENTS.md` 中。

如果当前任务说明与本文件发生冲突，Agent 必须先指出冲突点，并等待用户确认后再执行；不要自行忽略本文件，也不要自行覆盖用户本次任务目标。

本文件只放长期工程协作规则，不放某一次具体功能任务。具体功能需求、页面设计、接口计划和迭代目标，应写在 Codex 主对话的任务说明中。

## 1. Core Goal / 核心目标

Birdora 前端必须长期保持：

- 组件化
- 模块化
- 低耦合
- 可复用
- 可维护
- 可渐进扩展

不要把页面、接口、UI、数据转换、业务逻辑混在一起。短期这样写看起来快，长期会让每次设计迭代、接口变化和功能复用都变得困难。

这些原则用于避免混乱和强耦合，不代表每个小功能都必须过度拆分。简单功能可以保持简单；只有当逻辑会复用、接口会变化、状态较复杂或页面会扩展时，才需要进一步拆分。

## 2. Project Scope / 项目范围

当前文件只约束前端项目：

```text
G:/birdora/app/
```

主要技术栈包括：

- uni-app
- Vue 单文件组件
- HBuilderX
- 微信小程序

本文件不约束后端项目、数据库结构、服务器部署和后端 API 内部实现。涉及后端时，只能约束前端如何调用接口、如何处理数据、如何做 fallback 和如何保持前后端低耦合。

## 3. Layering Rules / 分层规则

页面文件只负责页面编排：

- 组合组件
- 调用页面级方法
- 管理少量页面状态
- 处理跳转
- 处理生命周期

页面文件不应该直接写：

- 接口完整地址
- 大段业务逻辑
- 后端字段兼容逻辑
- 大段 mock/fallback 数据
- 复杂列表转换逻辑

推荐分层：

```text
pages/              主包页面，只做页面编排
subpackages/        分包页面，只做页面编排
components/         UI 展示组件
common/             跨功能通用能力，例如请求封装、本地存储、日期格式化等
features/           复杂功能优先按功能模块组织
```

复杂功能自己的 `api`、`mapper`、`fallback`、`components` 优先放在 `features/<feature-name>/` 中。`common/` 不应长期承载具体业务模块的复杂逻辑。

新功能优先沿用现有结构。只有功能明显变复杂时，再引入 `features/<feature-name>/`。

不要为了规范而大面积搬目录，也不要把明显复杂的新功能继续塞进页面文件。

## 4. ViewModel Naming and Mapper Rules / ViewModel 命名与 mapper 规则

后端原始数据和前端展示数据必须分开命名。

命名规则：

- 后端原始数据命名为 `XxxApiDTO` 或 `XxxDTO`
- 前端页面/组件使用的数据命名为 `XxxViewModel`
- mapper 文件负责从 DTO 转换为 ViewModel
- 页面和 UI 组件禁止直接依赖 DTO
- 如果后端字段变化，优先只修改 API 层或 mapper 层

你可以这样理解：DTO 是“后端给我的原材料”，ViewModel 是“页面真正要展示的成品”。mapper 就是中间的翻译员。

示例：

```js
// recommend.mapper.js
export function mapPostDTOToViewModel(dto = {}) {
  return {
    id: String(dto.id || dto.post_id || ''),
    title: dto.title || '',
    content: dto.content || '',
    coverUrl: dto.coverUrl || dto.cover_url || '',
    authorName: dto.author?.name || dto.authorName || dto.author_name || '',
    avatarUrl: dto.author?.avatar || dto.avatarUrl || dto.avatar_url || '',
    speciesName: dto.speciesName || dto.species_name || '',
    locationName: dto.locationName || dto.location_name || '',
    likeCount: Number(dto.likeCount || dto.like_count || 0),
    createdAt: dto.createdAt || dto.created_at || '',
    imageRatio: Number(dto.imageRatio || dto.image_ratio || 1.25)
  }
}
```

页面应该消费整理后的 ViewModel，不应该在模板和页面逻辑里到处写 `post_id || id`、`cover_url || coverUrl` 这类后端字段兼容代码。

## 5. Component Reuse Rules / 组件复用规则

组件应优先通过 `props` 接收数据，通过 `emit` 向外通知事件。

通用 UI 组件不要：

- 直接请求接口
- 直接写死页面跳转路径
- 直接依赖某个单一页面的状态
- 混入复杂业务流程
- 消费后端 DTO 原始字段

卡片、标签、头像、空状态、加载状态、错误状态等，都应尽量做成可复用组件。

示例：

- `PostCard` 只负责展示笔记卡片
- `PostCard` 可以触发 `@click` 或 `@select`
- 由页面决定点击后跳转到哪里

推荐：

```vue
<PostCard :post="postViewModel" @select="openPostDetail" />
```

不推荐：

```vue
<PostCard :post-dto="postDTO" />
```

也不推荐在通用组件内部直接写固定跳转路径。除非该组件本身就是页面级容器组件，并且已经说明原因。

## 6. File Responsibility Boundaries / 文件职责边界

不同文件必须有清晰职责。

`api.js`：

- 只负责请求接口
- 可以处理基础请求参数
- 不处理复杂 UI 状态
- 不拼页面展示字段

`mapper.js`：

- 只负责字段转换、默认值、兼容后端字段变化
- 不请求接口
- 不操作页面跳转

`fallback.js`：

- 只放本地兜底数据
- 不写页面逻辑
- 不请求接口

`components/`：

- 只放可复用展示组件
- 通过 props / emit 和外部通信
- 不直接依赖后端 DTO

`pages/`：

- 只负责页面编排、生命周期、跳转和少量页面状态
- 不直接写死接口地址
- 不堆复杂业务逻辑

`subpackages/`：

- 和 `pages/` 一样，分包页面也只负责页面编排
- 复杂逻辑应抽到对应功能模块中

`features/<feature-name>/`：

- 放复杂功能自己的 `api.js`、`mapper.js`、`fallback.js`、`components/` 等
- 用于把同一功能的接口、数据转换、兜底和组件组织在一起

`utils/` 或 `common/`：

- 只放跨功能通用工具
- 例如请求封装、本地存储工具、日期格式化等
- 不长期承载某个具体业务功能的复杂逻辑

## 7. State and Error Handling / 状态与容错规则

每个涉及接口的页面都应该考虑四种状态：

- `loading`：加载中
- `success`：成功显示数据
- `empty`：成功但没有数据
- `error`：接口失败或数据异常

页面不能只考虑成功状态。

如果是首页、推荐流、识鸟入口等核心页面，必须有 fallback 或友好的错误展示，不能白屏。

基本原则：

- 接口慢：显示 loading
- 接口成功但空：显示 empty
- 接口失败：显示 error 或 fallback
- 核心页面失败：不能阻塞页面基础展示

你可以这样理解：用户看到“暂无内容”或“稍后再试”是可接受的；用户看到白屏，会以为整个产品坏了。

## 8. Change Boundary and Safety Rules / 修改边界与安全规则

不要为了完成一个小功能大面积重构项目。

对于不改变结构的小范围修复，可以直接按任务执行。对于跨页面、跨模块、全局配置或目录结构级修改，必须先说明风险并等待确认。

不要随意修改：

- 全局配置
- 底部导航
- 路由
- 构建配置
- `manifest.json`
- `pages.json`
- 全局样式
- 请求封装
- 登录鉴权逻辑

除非任务明确需要。

修改以下文件或逻辑时，必须先说明风险：

- `pages.json`
- `manifest.json`
- `App.vue` 全局样式
- 请求封装
- 登录鉴权逻辑
- 底部导航
- 构建配置
- 分包结构

删除文件前必须说明原因。

对现有稳定功能采用最小侵入式修改：

- 优先小步修改
- 优先局部修复
- 不改无关文件
- 不回退用户已有改动
- 不修改编译产物 `dist/`、`unpackage/`

如果确实需要重构，必须先说明为什么必须重构、会影响哪些页面、如何验证、如果失败如何回退，并获得用户确认。

## 9. Required Task Output Format / 每次任务输出格式

除非用户明确要求直接小修，否则每次涉及新增功能、结构调整、接口接入、页面跳转或全局配置修改前，Codex 必须先输出：

```md
## Implementation Plan

### Files to Add
- ...

### Files to Modify
- ...

### Architecture Notes
- ...

### Risks
- ...

### Verification Plan
- ...
```

每次改完代码后，Codex 必须输出：

```md
## Change Summary
- ...

## Verification Result
- ...

## Remaining TODO
- ...
```

如果只是样式微调，也要说明修改哪个组件、是否影响业务逻辑、如何验证视觉效果、是否已编译。

## 10. Explanation Style for Design Students / 面向设计学生的解释方式

用户是交互设计学生，代码能力有限，但希望理解项目如何长期变好。

Agent 必须：

- 用清晰中文解释专业术语
- 不要只给代码
- 不要只说“最佳实践”
- 每次引入 mapper、ViewModel、fallback、feature module 时，都要简短说明它们解决什么问题
- 说明它对未来设计迭代、页面复用、后端变化有什么帮助

不要只说：

```md
这是最佳实践。
```

要说清楚：

```md
这样做的好处是：以后你改卡片设计时，只需要看组件和 ViewModel；后端字段变化时，只需要改 mapper，不会牵连整个页面。
```

## 11. API, Mock, and Fallback Rules / API、mock 与 fallback 规则

本节是对第 6 节中文件职责的进一步约束，重点针对接口、mock 和 fallback。

接口地址、mock 数据、fallback 数据、字段转换逻辑不要写死在页面里。

推荐：

```text
common/request.js
common/storage.js
common/date.js
features/<feature>/api.js
features/<feature>/mapper.js
features/<feature>/fallback.js
```

不推荐：

```js
// pages/home/index.vue
const url = 'https://api.xxx.com/api/posts'
const fallbackList = [...]
const title = item.post_title || item.title
```

核心原则：

- 请求放请求层
- 转换放 mapper
- 兜底放 fallback
- 页面只拿整理好的数据
- 具体业务功能的复杂逻辑优先放 `features/<feature-name>/`
- `common/` 只放跨功能通用能力

## 12. Feature-Based Module Rules / 功能模块组织规则

新功能应尽量采用 feature-based 思路组织。

当一个功能同时包含接口、mapper、fallback、多个组件和多个页面时，应考虑建立功能模块。

示例：

```text
features/recognition/
  api.js
  mapper.js
  fallback.js
  components/
```

但不要为了很小的功能强行新建复杂目录。目录结构服务于可维护性，不是为了显得复杂。

判断标准：

- 只有一个简单组件：放 `components/<module>/`
- 只有跨功能通用能力：放 `common/`
- 有接口 + mapper + fallback + 多个组件：考虑 `features/<feature>/`

## 13. Existing Project Conventions / 当前项目约定

当前项目已有结构：

```text
pages/
subpackages/
components/
common/
static/
App.vue
pages.json
manifest.json
```

应优先沿用现有写法：

- Vue 单文件组件
- 选项式 API
- rpx 单位
- HBuilderX 编译
- 微信小程序自定义导航
- 页面通过 `pages.json` 注册

不要随意引入：

- 第三方 npm 包
- Vuex / Pinia
- 新 UI 框架
- 大型状态管理方案

除非先说明必要性并获得确认。

## 14. Verification Rules / 验证规则

当前常用编译命令示例：

```powershell
G:/HBuilderX/cli.exe launch mp-weixin --project G:/birdora/app --compile true --continue-on-error false
```

如果本地 HBuilderX 路径不同，应根据实际安装路径调整命令；不要因为路径不同就修改项目代码。

每次修改后应尽量验证：

- 是否能编译
- 是否影响首页
- 是否影响底部导航
- 是否影响登录
- 是否影响相关页面跳转
- 接口失败时是否有兜底
- 空数据时是否有展示
- 旧功能是否还能打开

如果无法验证，必须明确说明原因。

## 15. Relationship with HANDOFF.md / 和 HANDOFF.md 的关系

`AGENTS.md` 是长期工程规则。

`HANDOFF.md` 是项目交接记录，记录当前状态、历史问题、环境信息和近期目标。

你可以这样理解：

- `AGENTS.md` 是项目家规
- `HANDOFF.md` 是项目日记

Agent 接手顺序：

1. 阅读 `AGENTS.md`
2. 如果存在 `HANDOFF.md`，则阅读；如果不存在，跳过这一步，不要因此阻塞任务
3. 检查 `git status`
4. 再开始分析任务

## 16. Final Reminder / 最后提醒

Birdora 是一个会长期迭代的设计与开发项目。

每次代码修改都要优先考虑：

- 以后设计改版是否容易
- 后端字段变化是否容易适配
- 页面是否还能复用组件
- 新人是否能看懂文件职责
- 接口失败时用户是否还能看到友好的界面

不要只追求“这次能跑”，要让下一次也好改。
