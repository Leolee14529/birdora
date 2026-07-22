# 鸟种图片离线导入与生产部署

本文说明如何把已核验授权的鸟种图片离线归一化为 WebP，写入 MinIO，并把来源与许可信息 upsert 到 `SpeciesPhoto`。导入脚本默认是 dry-run；只有显式传入 `--apply` 才会连接数据库和 MinIO。

## 安全边界与数据契约

- 工具：`server/scripts/import-species-photos.js`
- 清单模板：`server/prisma/species-photos/manifest.example.json`
- 默认工作清单：`server/prisma/species-photos/manifest.json`（不要提交真实素材，除非许可与仓库策略明确允许）
- 本地图片必须位于工作清单所在目录或其子目录。绝对路径、`..` 越界和指向目录外的符号链接都会被拒绝。
- 输入仅接受内容与扩展名匹配的 JPEG、PNG 或 WebP；单文件最大 15 MiB，动画图和异常尺寸会被拒绝。
- 输出统一为最长边不超过 1600 px、质量 82 的 sRGB WebP，并移除输入元数据。输出最大 5 MiB。
- 内容哈希是归一化后 WebP 的 SHA-256。对象键固定为 `species/<speciesCode>/<contentHash>.webp`。
- `--apply` 先上传 MinIO，再按 `speciesId` 执行 Prisma `upsert`。若物种换图，旧对象只会被报告并保留，不会自动删除。

每条清单记录必须包含：

| 字段 | 规则 |
| --- | --- |
| `speciesCode` | 数据库已有的小写 eBird 风格物种码，2–24 位小写字母或数字 |
| `file` | 相对清单目录的图片路径 |
| `sourceUrl` | 原始作品或文件详情页的 HTTPS URL，不能只填站点首页 |
| `author` | 来源页标示的作者/创作者原文 |
| `licenseCode` | 支持的标准许可代码 |
| `licenseUrl` | 对应许可正文的 HTTPS URL |

支持的 `licenseCode`：`CC0-1.0`、`PDM-1.0`、`CC-BY-2.0/2.5/3.0/4.0`、`CC-BY-SA-2.0/2.5/3.0/4.0`。`licenseUrl` 必须与代码映射到的 `https://creativecommons.org/` 官方 canonical URL 完全一致；不导入版权状态不明、仅限非商业使用或禁止演绎的图片。

## 当前电脑可以完成的工作

当前电脑可以整理素材、校验清单、解码图片、生成 WebP 与内容哈希。默认 dry-run 不读取 `DATABASE_URL`，也不会连接或写入 MinIO。

在仓库根目录执行：

```powershell
Copy-Item server\prisma\species-photos\manifest.example.json server\prisma\species-photos\manifest.json
New-Item -ItemType Directory -Force server\prisma\species-photos\images
```

把原图放入 `images/`，逐项核对准确的物种码、原始详情页、作者、许可代码和许可链接，再替换模板中的 `REPLACE_WITH_*`。模板故意包含占位符，未替换时 dry-run 必须失败，避免把示例署名写入生产库。

先做语法和离线校验：

```powershell
node --check server\scripts\import-species-photos.js
npm --prefix server run species:photos -- --manifest prisma/species-photos/manifest.json
```

成功时输出每张图的尺寸、WebP 字节数和目标对象键，并以 `No database or MinIO writes were performed` 结束。检查输出后，将清单和 `images/` 作为受控部署输入传到服务器；不要在当前电脑执行 `--apply`。

## 必须在 SSH 服务器执行的步骤

下列命令中的 `/srv/birdora/current` 和备份目录需要替换为真实部署路径。先用 `pwd`、`git rev-parse --show-toplevel` 与 `git rev-parse --short HEAD` 核对目标版本，且生产 `.env` 已由部署系统提供；不能把凭据写入命令、清单、日志或 Git。本章节只是交接说明，当前电脑不执行这些命令。

### 1. 备份与放置素材

在数据库主机或具备访问权限的运维机先做可恢复备份。建议由运维预先配置权限为 `0600` 的 PostgreSQL service/密码文件；不要把包含密码的 `DATABASE_URL` 展开到进程参数：

```bash
set -euo pipefail
umask 077
install -d -m 700 /srv/birdora/backups
BIRDORA_BACKUP_ID="$(date -u +%Y%m%dT%H%M%SZ)"
BIRDORA_BACKUP_FILE="/srv/birdora/backups/pre-species-photos-${BIRDORA_BACKUP_ID}.dump"
PGSERVICE=birdora-production pg_dump --format=custom --file="$BIRDORA_BACKUP_FILE"
pg_restore --list "$BIRDORA_BACKUP_FILE" >/dev/null
```

若服务器尚未配置 `PGSERVICE=birdora-production`，先由运维按实际数据库环境建立受控凭据文件，再继续；不要临时把密码拼入命令行。记录唯一备份路径、大小、校验值和恢复负责人。

将经过本地 dry-run 的 `manifest.json` 与 `images/` 上传到服务器的临时目录，再在服务器核对真实路径。推荐目标结构：

```text
/srv/birdora/imports/species-photos-YYYYMMDD/
├── manifest.json
└── images/
    ├── litegr-original.jpg
    └── ...
```

导入目录应只对部署用户可写；清单和图片不是运行时可上传目录。

### 2. 部署迁移并重新生成 Prisma Client

```bash
cd /srv/birdora/current/server
npm ci --omit=dev
npx prisma migrate deploy
npx prisma generate
```

`migrate deploy` 必须在生产 SSH 环境运行，因为它修改生产数据库；不要用 `prisma migrate dev`。必须先完成迁移与 Client 生成，再重启或放量新 API 代码，否则列表、热门和详情查询会因照片表尚不存在而失败。迁移成功后确认 `SpeciesPhoto` delegate 可用，再继续。

### 3. 服务器再次 dry-run

```bash
node scripts/import-species-photos.js \
  --manifest /srv/birdora/imports/species-photos-YYYYMMDD/manifest.json
```

这一步仍不连接数据库和 MinIO，目的是确认上传过程没有损坏文件、路径没有变化。对照本地输出，尺寸、哈希和对象键必须一致。

### 4. 显式执行 apply

确认维护窗口、数据库备份、迁移状态和 MinIO 配置后再执行：

```bash
set -euo pipefail
umask 077
BIRDORA_IMPORT_ID="$(date -u +%Y%m%dT%H%M%SZ)"
BIRDORA_IMPORT_LOG="/srv/birdora/backups/species-photo-import-${BIRDORA_IMPORT_ID}.log"
NODE_ENV=production node scripts/import-species-photos.js \
  --manifest /srv/birdora/imports/species-photos-YYYYMMDD/manifest.json \
  --apply 2>&1 | tee "$BIRDORA_IMPORT_LOG"
```

`pipefail` 确保 Node 失败不会被 `tee` 的成功状态掩盖，`umask 077` 则使日志默认不可被其他系统用户读取。脚本会分别打印 `uploaded:` 与 `applied:`；只有出现 `applied:` 的物种才已完成数据库 upsert。失败后先按日志确定实际完成范围，不要把预检阶段打印的对象键误当作已落库。

脚本在首次写入前会检查：

1. Prisma Client 存在 `speciesPhoto.upsert`；
2. 清单中所有 `speciesCode` 均存在于 `BirdSpecies`；
3. 显式配置的 MinIO bucket 已存在且可访问；脚本不会因拼写错误自动创建新 bucket；
4. 所有本地文件已通过路径、大小与格式检查。

此外，整批图片会在打开写入流程前完成第一次解码、WebP 归一化和哈希计算。apply 阶段逐张重新归一化并与预检摘要核对；这样既阻止第 N 张坏图造成常规部分批次，又不把最多 1000 张 WebP Buffer 同时留在内存。若导入期间文件被改动，摘要不一致会立即停止后续写入。

apply 可按同一清单安全重跑：相同归一化内容使用相同对象键，数据库按 `speciesId` 更新。若某次执行在上传后、数据库 upsert 前失败，可能留下未引用对象；脚本不会擅自清理。

### 5. 受控重启与健康检查

导入成功后，按服务器实际进程管理方式二选一重启 API，不要同时执行：

```bash
pm2 reload birdora-api --update-env
# 或：sudo systemctl restart birdora-api
```

随后检查进程日志和 `curl --fail https://api.birdai-glasses.com/api/health`。健康检查失败时停止验收与放量，保留备份和导入日志，按下方回滚步骤处理。

## MinIO、域名与 TLS

生产 `.env` 至少要正确配置：

```dotenv
DATABASE_URL=postgresql://...
NODE_ENV=production
MINIO_ENDPOINT=minio-internal
MINIO_PORT=9000
MINIO_USE_SSL=false
MINIO_ACCESS_KEY=...
MINIO_SECRET_KEY=...
MINIO_BUCKET=birdora
```

- `MINIO_ENDPOINT` 是服务端写对象使用的内网地址；不要为了签名改成公网地址。
- `--apply` 会拒绝缺失变量、示例/默认 MinIO 凭据、非法端口/布尔值，以及非 `production` 的 `NODE_ENV`；错误信息只列变量名，不打印凭据值。
- bucket 默认保持私有。当前鸟种图片接口由 API 读取 MinIO 对象并返回，不需要把 bucket 改成匿名公开。
- 当前前端只访问 API 的 `/api/species/:id/photo`，因此只需确保 API 使用可被微信访问的正式 HTTPS 域名，并加入 request 合法域名；无需为本功能配置 `MINIO_PUBLIC_ENDPOINT` 或公开图片 bucket。
- 若以后改为 MinIO 预签名直链，再单独评审公网图片域名、downloadFile 合法域名、TLS 与跨域策略。

## 验收清单

apply 后从外部网络和微信开发者工具分别验收：

1. `GET /api/species?size=20`：有图记录返回 `hasPhoto: true`、非空 `imageUrl` 和完整 `imageAttribution`。
2. `GET /api/species/<id>`：作者、`sourceUrl`、`licenseCode`、`licenseUrl` 与清单一致。
3. `GET /api/species/<id>/photo`：状态 200，`Content-Type: image/webp`，`Content-Length` 与数据库 `size` 一致，ETag/内容哈希稳定。
4. 首页热门鸟种、百科列表和详情页都能显示真实鸟图；无图鸟种继续显示占位图，不出现破图。
5. 微信真机上 API 域名无“不在合法域名列表”或 TLS 错误；开发者工具应重新开启合法域名校验，不能以本机 `urlCheck: false` 作为通过依据。
6. MinIO 中对象键与导入日志一致，数据库 `objectKey` 指向存在的对象。
7. 抽查页面署名与许可信息无缺失，并在浏览器中验证来源 URL、许可 URL 可访问且与清单一致。

建议保留导入清单、dry-run 输出、apply 日志、迁移日志和数据库备份，作为每批图片的来源审计证据。

## 回滚与故障恢复

### 仅回滚某张图片

1. 从 apply 日志找到该物种的新旧对象键。
2. 把 `species_photos` 行重新指向已确认存在的旧对象及其原署名、许可数据，或删除该行以恢复占位图。
3. 调用图片接口和物种详情完成复验。
4. 新对象先保留，确认没有数据库或缓存引用后，才由运维人员用 MinIO 客户端人工删除。

脚本不会自动删除旧对象，因此正常换图具备可回指的对象副本。但数据库 upsert 会覆盖旧署名字段，回滚前必须依赖数据库备份、旧清单或变更记录恢复完整元数据。

### 回滚整批导入

- 优先在维护窗口恢复 apply 前数据库备份，或按保存的旧清单做一次受控回写。
- 数据库恢复后，逐项确认所有 `objectKey` 均存在，再恢复流量。
- 对象存储不随数据库回滚自动变化。根据 apply 日志列出新对象，确认未引用后再人工删除；不要对 `species/` 前缀执行递归删除。

### 回滚数据库迁移

Prisma Migrate 没有自动 down migration。若迁移本身需要撤销，优先恢复迁移前数据库备份，或创建经过评审的向前修复迁移。不要在仍存在 `species_photos` 数据时手工删除表，也不要仅修改 Prisma migration 状态来伪造回滚。
