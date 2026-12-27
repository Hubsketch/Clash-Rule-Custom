[← 返回首页](../README.md) · [内核能力与约定](./client-capability-matrix.md) · [规则集目录](../rules/README.md)

# 工作原理

本仓库面向 Clash（mihomo）与 Concord（FlClash）双内核，将配置、校验脚本与规则清单分目录维护，规则集（`.mrs`）复用 `kanwox/Proxy-Rule@rules` 分支每日编译发布的产物。

## 仓库结构

```text
├── clients/
│   ├── Clash/{ClashRule.js,ClashRule.yaml,README.md}
│   └── Concord/{ConcordRule.js,ConcordRule.yaml,README.md}
├── rules/
│   ├── manifest.json                # 规则集来源与格式清单
│   └── custom/                      # 本地增补（extra）与白名单排除（exclude）
├── scripts/
│   ├── rules/                       # 解析、编译、校验与同步脚本
│   ├── verify/                      # 静态配置、双内核运行时与规则管线校验模块
│   ├── build-yaml.mjs               # Clash 与 Concord 配置格式同步与一致性校验
│   ├── verify.mjs                   # 离线全量校验入口
│   ├── check-upstream.mjs           # 上游仓库更新检查与追踪 Issue 同步
│   └── check-urls.mjs               # 外链巡检入口
├── docs/                            # 工作原理与内核能力说明
└── .github/workflows/               # 离线校验、双内核校验、规则同步、上游巡检与外链巡检
```

## 自动化与离线检查

仓库内所有脚本仅使用 Node.js 内置模块，零第三方 npm 依赖；GitHub Actions 均锁定完整 Commit SHA 并声明最小权限：

- **离线回归与内核校验（`.github/workflows/verify.yml`）**：每次提交与 PR 自动运行 `node scripts/verify.mjs`，离线验证编码格式、YAML 一致性、Clash 与 Concord 脚本运行时逻辑及分流结构一致性；并行拉取官方 `mihomo` 与 `concord-net/concord` 最新 Release 二进制对 `ClashRule.yaml`、`ClashRule.js` 输出、`ConcordRule.yaml` 与 `ConcordRule.js` 输出执行真实内核校验（Concord 含 `--android`）。
- **规则构建与发布（`.github/workflows/sync-rules.yml`）**：保留完整规则编译管线与校验逻辑。
- **每周上游巡检（`.github/workflows/check-upstream.yml`）**：每周一 `UTC 03:45` 对比 `.github/upstream-state.json` 基线检查上游 `kanwox/Proxy-Rule` 与 `AIsouler/MyClash` 新提交，存在更新时维护单个追踪 Issue。
- **每周外链巡检（`.github/workflows/check-urls.yml`）**：每周一 `UTC 03:23` 检查上游规则源、图标与加密 DNS 可用性。

## 本地校验命令

```bash
node scripts/build-yaml.mjs --check
node scripts/verify.mjs
node scripts/rules/sync.mjs --out .tmp/rules-smoke --skip-binary
node scripts/check-urls.mjs
```
