[← 返回首页](../README.md) · [工作原理](./architecture.md) · [规则集目录](../rules/README.md)

# 内核能力与约定

本仓库面向 Clash（mihomo）与 Concord（FlClash）双内核，均同时提供覆写脚本（`.js`）与完整配置（`.yaml`）两种格式。

| 项目 | Clash（mihomo） | Concord（FlClash） |
| :--- | :--- | :--- |
| **适用客户端** | Clash Verge Rev、Clash Party 等 | FlClash 等 |
| **内核校验** | 官方 `mihomo` 最新 Release | 官方 `concord-net/concord` 最新 Release（含 `--android`） |
| **最低内核建议** | 脚本 `1.19.28` / 配置 `1.19.29`（推荐 `1.19.35+`） | 最新 `concord` Release |
| **规则格式** | `.mrs` 二进制规则集 | `.mrs` 二进制规则集 |
| **地区与全局优选** | `url-test` 自动测速 | 原生 `smart`（支持 `policy-priority`），脚本版可切 `url-test` |
| **静态配置条件覆写** | 支持 `override-expr` 条件注入 `ip-version` / `client-fingerprint` | 不使用 `override-expr`，需订阅自带节点指纹 |
| **去广告** | 规则层 `AdBlock` 组（`REJECT` / `REJECT-DROP` / `PASS`），脚本版可选 DNS 层拒答 | 规则层 `AdBlock` 组（`REJECT` / `REJECT-DROP` / `PASS`），脚本版可选 DNS 层拒答 |
| **直连测速** | `https://captive.apple.com`（IPv4/IPv6 双栈） | `https://captive.apple.com`（IPv4/IPv6 双栈） |
| **代理测速** | `https://www.gstatic.com/generate_204` | `https://www.gstatic.com/generate_204` |
| **QUIC 策略** | 默认放行（脚本版可开启 `BLOCK_QUIC` 阻断境外 UDP/443） | 默认放行（脚本版可开启 `BLOCK_QUIC` 阻断境外 UDP/443） |

## 通用约定

1. **防止本机流量回环**：规则顶部拦截 `127.0.0.0/8`、`0.0.0.0/32`、`::1/128`、`::/128` 并附加 `no-resolve`。
2. **策略组与隐藏优选**：自定义 `GLOBAL` 位于首位；全局 `智能选择` 设置 `hidden: true` 隐藏顶部标签栏入口，同时可在 `GLOBAL`、`代理` 及各业务组内选中；地区组保持可见。
3. **业务组默认出口**：`Apple` 与 `Microsoft` 默认指向 `直连`；`AI` 默认指向 `美国`（无美国节点时回退至 `代理`）。
4. **分组 DNS 出口一致**：11 个代理默认业务组域名 DoH 解析绑定至同名分组出口（`#组名`），`Apple` 与 `Microsoft` 不绑定。
5. **本地 `TUN + 严格路由`**：桌面端与移动端建议在客户端设置中开启 `TUN` 与 `strict-route`（Windows 另可关闭系统“智能多宿主名称解析”）。
6. **UDP 兜底**：`MATCH,兜底` 后保留 `NETWORK,UDP,REJECT`，防止非 UDP 节点跳过 `MATCH` 时回退直连。
