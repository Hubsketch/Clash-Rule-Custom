[← 返回首页](../README.md) · [工作原理](./architecture.md) · [规则集目录](../rules/README.md)

# Concord（FlClash）能力与约定

本仓库面向 Concord 内核（上游 `concord-net/concord`，如 FlClash 等），同时提供覆写脚本（`ConcordRule.js`）与完整配置（`ConcordRule.yaml`）。

| 项目 | 说明 |
| :--- | :--- |
| **内核** | Concord（CI 持续使用 `concord-net/concord` 最新 Release 执行校验） |
| **规则格式** | `.mrs` 二进制规则集（`kanwox/Proxy-Rule@rules/mrs/{domain,ip}/*.mrs`） |
| **策略类型** | 原生 `smart`（支持 `policy-priority`），脚本版可切 `url-test` |
| **去广告** | 默认规则层经 `AdBlock` 组拦截（`REJECT` / `REJECT-DROP` / `PASS`），脚本版可开启 DNS 层拒答 |
| **直连测速** | `https://captive.apple.com`（IPv4/IPv6 双栈） |
| **代理测速** | `https://www.gstatic.com/generate_204` |
| **QUIC 策略** | 默认放行（脚本版可开启 `BLOCK_QUIC` 仅阻断境外 UDP/443） |

## 通用约定

1. **防止本机流量回环**：规则顶部拦截 `127.0.0.0/8`、`0.0.0.0/32`、`::1/128`、`::/128` 并附加 `no-resolve`。
2. **业务组默认出口**：`Apple` 与 `Microsoft` 默认指向 `直连`；`AI` 默认指向 `美国`（无美国节点时回退至 `代理`）。
3. **分组 DNS 出口一致**：11 个代理默认业务组域名 DoH 解析绑定至同名分组出口（`#组名`），`Apple` 与 `Microsoft` 不绑定。
4. **本地 `TUN + 严格路由`**：须在 FlClash 客户端设置中手动开启 `TUN` 与 `strict-route`。
5. **UDP 兜底**：`MATCH,兜底` 后保留 `NETWORK,UDP,REJECT`，防止非 UDP 节点跳过 `MATCH` 时回退直连。
