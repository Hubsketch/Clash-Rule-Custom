# Clash-Rule-Custom

面向 **Clash（mihomo）** 与 **Concord（[FlClash](https://github.com/concord-net/FlClash)）** 双内核的代理分流配置与覆写脚本仓库，提供防泄漏加密 DNS、精细化业务分流与策略组管理。

> [!IMPORTANT]
>
> - 使用覆写脚本或完整配置时，请关闭客户端自带的 DNS 覆写功能，以确保解析与分流正常。
> - 覆写脚本（`.js`）仅适用于机场提供的节点平铺订阅，请勿用于覆写自行编写的完整配置。
> - FlClash 新版使用 **Concord** 内核，请选择 Concord 版；Clash Verge Rev、Clash Party 等 mihomo 内核客户端请选择 Clash 版。
> - 桌面端与移动端建议开启 `TUN` 与 `strict-route`（严格路由）；Windows 另可关闭系统「智能多宿主名称解析」以降低 DNS 泄漏风险。

---

## 特色功能

- **精细化业务分流**：内置 AI、YouTube、Google、Telegram、Steam、TV、Spotify、GitHub、PayPal、TikTok、X、Apple、Microsoft 共 13 个常用业务分组；`Apple` 与 `Microsoft` 默认直连，`AI` 默认指向 `美国`（无美国节点时回退至 `代理`）。
- **地区与全局优选**：内置自定义 `GLOBAL`、隐藏顶部标签栏的全局 `⚡ 智能选择`（地区组保持可见）与 `📦 静态` 组；全部策略组与地区组（`GLOBAL` 除外）同时配备 Emoji 前缀与远程 `icon` PNG 图标，在标签页、卡片与列表视图下均可显示图标；覆写脚本按订阅自动识别至多 23 个国家/地区并过滤流量、到期等提示节点，完整配置内置五区优选组。
- **Concord 原生 `smart` 策略**：Concord 版默认使用 `smart` 策略与 `policy-priority` 倍率权重，偏好 `0.x` / `低倍` 节点（`1.2`）并降低 `3x+` / `10x+` / `高倍` 节点权重（`0.5`），脚本版可切换为 `url-test`。
- **防泄漏 DNS 与分组出口一致**：采用 Fake-IP 模式与国内外加密 DNS 分流，11 个代理默认业务组域名 DoH 解析绑定至同名策略组出口（`#组名`），`Apple` 与 `Microsoft` 不绑定。
- **直连协议切换与广告控制**：`直连` 组提供 `双栈` / `IPv4优先` / `IPv6优先` / `仅IPv4` / `仅IPv6` 五档切换并使用 `https://captive.apple.com` 进行双栈探测；`AdBlock` 组提供 `REJECT` / `REJECT-DROP` / `PASS` 三档切换。
- **节点整理与高级能力**：覆写脚本支持剥离节点名零宽/不可见字符、重名冲突与失效引用清理、自定义节点与链式代理、境外 `QUIC` 阻断及 DNS 层广告拒答。
- **轻量 `.mrs` 规则集**：引用 [kanwox/Proxy-Rule](https://github.com/kanwox/Proxy-Rule/tree/rules) 的 `rules` 分支每日编译的 `.mrs` 二进制规则集，广告规则每日更新，其余规则每周更新。

---

## 使用方法

两个内核均提供**覆写脚本（`.js`）**与**完整配置（`.yaml`）**两种并行格式，点击对应说明页可查看全部参数与细节：

- [Clash 使用说明](./clients/Clash/README.md) — 适用 Clash Verge Rev、Clash Party 等 mihomo 内核（覆写脚本推荐 `1.19.35+`，完整配置最低 `1.19.29`）
- [Concord 使用说明](./clients/Concord/README.md) — 适用 FlClash 等 Concord 内核（默认原生 `smart` 策略）

### 覆写脚本（`.js`）

适用于支持 JavaScript 覆写且使用节点平铺订阅的客户端。导入时粘贴下方任一固定链接（或复制文件内容到本地脚本），绑定至订阅后刷新即可。

#### Clash（mihomo）

```text
CDN（国内推荐）  https://cdn.jsdmirror.com/gh/Hubsketch/Clash-Rule-Custom@main/clients/Clash/ClashRule.js
Raw（即时更新）  https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/Clash/ClashRule.js
```

#### Concord（FlClash）

```text
CDN（国内推荐）  https://cdn.jsdmirror.com/gh/Hubsketch/Clash-Rule-Custom@main/clients/Concord/ConcordRule.js
Raw（即时更新）  https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/Concord/ConcordRule.js
```

#### 脚本可配置项

改为本地脚本后，可直接在文件顶部调整对应常量：

| 分类 | 主要参数与能力 |
| :--- | :--- |
| 策略组 | `ENABLE_GLOBAL_SMART`（全局隐藏优选组）、`REGION_GROUP_TYPE`（Concord 切换 `smart` / `url-test`）、`SMART_POLICY_PRIORITY`（倍率权重）、`REGION_MIN_NODES`（地区建组门槛） |
| 测速与协议 | `DEFAULT_IP_VERSION`（`dual` / `ipv6-prefer` / `ipv4-prefer`）、`TEST_URL_PROXY`（代理测速地址）、`TEST_URL_DIRECT`（直连双栈测速地址） |
| DNS 与拦截 | `CN_DNS_DOH` / `CN_DNS_PLAIN`、`DNS_LISTEN`、`ENABLE_GROUP_DNS_POLICY`（分组 DoH 出口一致）、`ENABLE_DNS_AD_BLOCK`（DNS 层拒答广告）、`INHERIT_SUB_DNS` |
| 网络与连接 | `TCP_CONCURRENT`（多 IP 并发建连）、`PREFER_H3`（DoH 尝试 HTTP/3）、`BLOCK_QUIC`（仅阻断境外 UDP/443） |
| 链式与扩展 | `CUSTOM_PROXIES`（自定义节点）、`ENABLE_CHAIN_PROXY`、`DIALER_PROXY_NAME`（链式中转目标） |
| 资源更新 | `CDN_PREFIX`（规则集与图标镜像前缀）、`RS_INTERVAL`（常规规则 7 天）、`ADS_INTERVAL`（广告规则 1 天） |

完整默认值与说明见 [Clash 参数表](./clients/Clash/README.md) 与 [Concord 参数表](./clients/Concord/README.md)。

### 完整配置（`.yaml`）

适用于直接导入完整配置或命令行启动（`mihomo -f ClashRule.yaml` / `concord run -c ConcordRule.yaml`）。下载后将 `proxy-providers.All.url` 中的 `订阅链接填写处` 替换为真实订阅链接即可使用。

#### Clash（mihomo）

```text
CDN（国内推荐）  https://cdn.jsdmirror.com/gh/Hubsketch/Clash-Rule-Custom@main/clients/Clash/ClashRule.yaml
Raw（即时更新）  https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/Clash/ClashRule.yaml
```

#### Concord（FlClash）

```text
CDN（国内推荐）  https://cdn.jsdmirror.com/gh/Hubsketch/Clash-Rule-Custom@main/clients/Concord/ConcordRule.yaml
Raw（即时更新）  https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/Concord/ConcordRule.yaml
```

#### 静态 YAML 与动态脚本的差异

- 内置香港、日本、新加坡、台湾、美国五区固定优选组，不按订阅动态增删地区组；若订阅不含香港或美国节点，请在面板手动切换 `代理` 或 `AI` 出口。
- 不提供顶部常量开关，如需调整规则镜像或 `external-controller` 请直接编辑 YAML 字段。
- Clash 静态配置通过 `override-expr` 条件补全 `ip-version` 与 `client-fingerprint`；Concord 静态配置不使用 `override-expr`，REALITY / TLS 节点需订阅自带 `client-fingerprint`。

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

了解仓库结构与双内核能力差异，见 [工作原理](./docs/architecture.md) 与 [内核能力与约定](./docs/client-capability-matrix.md)；独立规则集目录见 [规则集目录](./rules/README.md) 与 [自定义补丁](./rules/custom/README.md)。

---

## 常见问题

<details>
<summary>为什么推送后客户端拉到的还是旧脚本或配置？</summary>
<br />

`cdn.jsdmirror.com` 对 `@main` 存在后台刷新缓存窗口（`stale-while-revalidate=86400`），推送后最长约 24 小时才完成边缘刷新。需要即时获取最新内容时，请使用上方 GitHub Raw 原链（`/main/`）。

</details>

<details>
<summary>`直连` 测速超时或只显示一项、`AdBlock` 显示失败正常吗？</summary>
<br />

- **`直连` 测速**：在 `代理` 标签页触发测速会使用境外地址（`gstatic.com`），可能因直连无法访问而超时，客户端启用隐藏超时节点后会仅保留当前选中项。请在 `直连` 标签页内测速，此时会使用支持双栈的 `https://captive.apple.com`。
- **`AdBlock` 显示失败**：`AdBlock` 默认选中 `REJECT`（拦截），测速请求被拦截后显示失败或超时属于正常现象；临时放行广告时切换为 `PASS`。

</details>

<details>
<summary>首次启动拉取较慢、`403` 或部分地区组为空怎么办？</summary>
<br />

- **拉取超时或 `403`**：`cdn.jsdmirror.com` 偶发并发限流，稍后重试即可；覆写脚本可修改顶部 `CDN_PREFIX`，完整配置可批量替换规则与图标链接前缀。
- **地区组为空**：脚本默认同地区至少 2 个有效节点才建组（已过滤流量、到期等提示节点）；完整配置若订阅缺少对应地区节点，请在面板手动切换出口。

</details>

---

## 致谢与协议

感谢以下上游项目及资源作者：

- [kanwox/Proxy-Rule](https://github.com/kanwox/Proxy-Rule) — 基础架构与每日编译 `.mrs` 规则集
- [AIsouler/MyClash](https://github.com/AIsouler/MyClash) — 交互设计与兼容性参考
- [Koolson/Qure](https://github.com/Koolson/Qure) — 策略组图标

以 [MIT License](./LICENSE) 开源 · 上游规则与图标版权归原作者所有 · 仅供网络路由测试与技术交流，不提供任何节点，请遵守当地法律法规。
