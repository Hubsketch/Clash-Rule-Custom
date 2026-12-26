# Clash-Rule-Custom

> 面向 Clash（mihomo）与 Concord（FlClash）双内核的代理分流配置与覆写脚本仓库，提供防泄漏加密 DNS、精细化业务分流与策略组管理。

> [!IMPORTANT]
>
> - 使用脚本或配置时，请关闭客户端自带的 DNS 覆写功能。
> - 覆写脚本（`.js`）仅适用于机场提供的节点平铺订阅，请勿用于覆写自行编写的完整配置。
> - FlClash 新版使用 **Concord** 内核，请导入 Concord 版脚本或配置；Clash Verge Rev、Clash Party 等 mihomo 内核客户端请导入 Clash 版。
> - 桌面端与移动端建议在客户端开启 `TUN` 与 `strict-route`（严格路由）；Windows 另可关闭系统「智能多宿主名称解析」以降低 DNS 泄漏风险。

---

## 支持内核与格式

点击名称查看使用说明与可调参数。两个内核均提供覆写脚本（`.js`）与完整配置（`.yaml`）两种并行格式：

- [Clash](./clients/Clash/README.md) — 适用 Clash Verge Rev、Clash Party 等 mihomo 内核，提供覆写脚本（`ClashRule.js`）与完整配置（`ClashRule.yaml`）
- [Concord](./clients/Concord/README.md) — 适用 FlClash 等 Concord 内核，提供覆写脚本（`ConcordRule.js`）与完整配置（`ConcordRule.yaml`），默认采用原生 `smart` 策略

<details open>
<summary>展开复制导入链接（固定 `@main` / `/main/`）</summary>
<br />

**CDN 镜像（国内推荐）**

```text
Clash (脚本)   https://cdn.jsdmirror.com/gh/Hubsketch/Clash-Rule-Custom@main/clients/Clash/ClashRule.js
Clash (配置)   https://cdn.jsdmirror.com/gh/Hubsketch/Clash-Rule-Custom@main/clients/Clash/ClashRule.yaml
Concord (脚本) https://cdn.jsdmirror.com/gh/Hubsketch/Clash-Rule-Custom@main/clients/Concord/ConcordRule.js
Concord (配置) https://cdn.jsdmirror.com/gh/Hubsketch/Clash-Rule-Custom@main/clients/Concord/ConcordRule.yaml
```

**GitHub 原链（推送后即时更新）**

```text
Clash (脚本)   https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/Clash/ClashRule.js
Clash (配置)   https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/Clash/ClashRule.yaml
Concord (脚本) https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/Concord/ConcordRule.js
Concord (配置) https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/Concord/ConcordRule.yaml
```

</details>

---

## 特色功能

- **精细化分流与策略管理**：内置自定义 `GLOBAL`、全局 `智能选择`（`hidden: true` 隐藏顶部标签栏入口，地区组保留可见）、`静态` 与 13 个常用业务分组（AI、YouTube、Google、Telegram、Steam、TV、Spotify、GitHub、PayPal、TikTok、X、Apple、Microsoft）；覆写脚本按订阅自动识别至多 23 个国家/地区并过滤流量/到期提示节点，完整配置内置五区优选组。
- **防泄漏 DNS 与分组出口一致**：采用 Fake-IP 模式与国内外加密 DNS 分流，11 个代理默认业务组域名 DoH 解析绑定至同名策略组出口（`#组名`），`Apple` 与 `Microsoft` 默认直连不绑定。
- **Concord 原生 `smart` 与倍率权重**：Concord 版默认启用 `smart` 策略与 `policy-priority` 倍率权重，偏好 `0.x` / `低倍` 节点（`1.2`）并降低 `3x+` / `10x+` / `高倍` 节点权重（`0.5`）。
- **直连协议切换与规则层放行**：`直连` 组内置 `双栈` / `IPv4优先` / `IPv6优先` / `仅IPv4` / `仅IPv6` 五档切换并使用 `https://captive.apple.com` 进行双栈探测；`AdBlock` 组支持 `REJECT` / `REJECT-DROP` / `PASS` 三档切换。
- **链式代理与自定义节点**：覆写脚本支持通过 `CUSTOM_PROXIES` 与 `ENABLE_CHAIN_PROXY` 配置链式落地经中转组出站，并支持按需开启境外 `QUIC` 阻断与 DNS 层广告拒答。
- **轻量 `.mrs` 二进制规则集**：规则集引用 `kanwox/Proxy-Rule@rules` 分支每日编译的 `.mrs` 产物，广告规则每日更新，其余规则每周更新。

---

## 分流设计

两个内核共享同一套五层路由优先级：

```text
DNS 解析（加密 DNS + 真实 IP 白名单 + 分组 DoH 出口一致）
  ├─ 1. 防回环、局域网与系统对时 ──→ DIRECT
  ├─ 2. 广告拦截（AdBlock：REJECT / REJECT-DROP / PASS）──→ 拦截或放行
  ├─ 3. 13 个业务分组 ──→ AI / 流媒体 / 常用海外服务（Apple / Microsoft 默认直连）
  ├─ 4. 中国大陆域名与 IP（默认开启 IPv6）──→ 直连
  └─ 5. 其余境外流量 ──→ 兜底 / 代理（尾部保留 NETWORK,UDP,REJECT）
```

了解仓库结构与内核能力差异，见 [工作原理](./docs/architecture.md) 与 [内核能力与约定](./docs/client-capability-matrix.md)。

---

## 独立规则集

本仓库使用的 `.mrs` 二进制规则集由 [kanwox/Proxy-Rule](https://github.com/kanwox/Proxy-Rule/tree/rules) 的 `rules` 分支每日编译发布，如需单独引用规则集，可查阅 [规则集目录](./rules/README.md) 与 [自定义补丁](./rules/custom/README.md)。

---

## 常见问题

<details>
<summary>为什么推送后客户端拿到的还是旧脚本？</summary>
<br />

`cdn.jsdmirror.com` 对 `@main` 存在后台缓存窗口（`stale-while-revalidate=86400`），推送后可能最长约 24 小时才完成边缘刷新。需要即时获取最新内容时，请使用上方的 GitHub Raw 原链（`/main/`）。

</details>

<details>
<summary>`直连` 测速超时或只显示一项、`AdBlock` 显示失败正常吗？</summary>
<br />

- **`直连` 测速**：在 `代理` 标签页触发测速时会使用境外地址（`gstatic.com`），可能因直连无法访问而超时，客户端启用隐藏超时节点后会只保留当前选中项。请在 `直连` 标签页内测速，此时会使用支持双栈的 `https://captive.apple.com`。
- **`AdBlock` 显示失败**：`AdBlock` 默认选中 `REJECT`（拦截），测速请求被拦截后显示失败或超时属于预期表现；需要临时放行广告时切换为 `PASS`。

</details>

<details>
<summary>首次启动拉取较慢或部分地区组为空怎么办？</summary>
<br />

- **拉取超时或 `403`**：`cdn.jsdmirror.com` 偶发并发限流，稍后重试即可；覆写脚本可修改顶部 `CDN_PREFIX`，完整配置可批量替换规则与图标链接前缀。
- **地区组为空**：脚本默认同地区存在 2 个及以上有效节点才建组（已剔除流量/到期等提示节点）；完整配置若订阅不含香港或美国节点，请在面板中手动切换 `代理` 或 `AI` 出口。

</details>

---

以 [MIT License](./LICENSE) 开源 · 上游规则与图标版权归原作者所有 · 仅供网络路由测试与技术交流，不提供任何节点，请遵守当地法律法规。
