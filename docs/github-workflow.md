# GitHub 协作流程

## 分支

- `main`：稳定分支。
- `feature/*`：新功能。
- `fix/*`：修复。
- `docs/*`：文档。

## Pull Request

第一阶段要求：

- Require a pull request before merging
- Require status checks to pass before merging
- Block force pushes

多人协作稳定后，再开启强制 review。

## 上传前检查

先运行：

```powershell
scripts/preflight.ps1 -Phase FileSystem
scripts/scan-secrets.ps1
```

`git add` 后、`commit` 前再运行：

```powershell
scripts/preflight.ps1 -Phase Staged
scripts/scan-secrets.ps1
```
