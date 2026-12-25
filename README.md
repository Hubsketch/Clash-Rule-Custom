# Proxy Rule

> 多客户端同源代理分流配置与自托管规则仓库。每日从固定上游编译六种原生格式，覆盖九款客户端。

---

## 支持客户端

点击名称查看说明与导入链接。Clash 与 Concord 同时提供覆写脚本（`.js`）与完整配置（`.yaml`）两种格式；其余客户端提供完整配置（Shadowrocket 可直接远程导入，其余按说明替换订阅链接）。

- [Clash](./clients/Clash/README.md) — 适用 Clash Verge Rev、Clash Party 等 mihomo 内核，提供覆写脚本（`.js`）与完整配置（`.yaml`），支持自定义 `GLOBAL`、隐藏式全局 `智能选择`、5 档 `直连`、`AdBlock`（支持 `PASS`）、链式代理与分组 DoH 出口一致
- [Concord](./clients/Concord/README.md) — 适用 FlClash 等 Concord 内核，提供覆写脚本（`.js`）与完整配置（`.yaml`），默认原生 `smart` 与倍率权重，支持自定义 `GLOBAL`、隐藏式全局 `智能选择`、5 档 `直连`、`AdBlock`（支持 `PASS`）、链式代理与分组 DoH 出口一致
- [Shadowrocket](./clients/Shadowrocket/README.md) — 免改配置直接导入，使用 `DOMAIN-SET` 与多路加密 DNS（DNS 预匹配拦截广告）
- [Surge](./clients/Surge/README.md) — 内置隐藏式全局 `智能选择` 与五区 `smart` 优选（含倍率权重），兼容 Surge 5 / Surge 6
- [Stash](./clients/Stash/README.md) — 使用 `.mrs` 二进制规则集，内置隐藏式全局 `智能选择` 与 DNS 层广告拦截
- [Loon](./clients/Loon/README.md) — 国内外域名与 IP 分流全部使用原生规则（客户端不支持隐藏策略组）
- [Quantumult X](./clients/QuantumultX/README.md) — 远程规则均为原生格式直读（`opt-parser=false`，客户端不支持隐藏策略组）
- [Egern](./clients/Egern/README.md) — 原生 YAML 配置与专属规则集，内置隐藏式全局 `智能选择` 与五区 `smart` 倍率权重，国内外 DNS 独立分流
- [Surfboard](./clients/Surfboard/README.md) — 适用 Android，使用 `DOMAIN-SET` 规则集与加密 DNS，内置隐藏式全局 `智能选择`

<details>
<summary>展开复制全部客户端链接（国内 CDN / GitHub Raw）</summary>
<br />

```text
Clash (脚本 CDN)    https://cdn.jsdmirror.com/gh/Hubsketch/Clash-Rule-Custom@main/clients/Clash/ClashRule.js
Clash (配置 CDN)    https://cdn.jsdmirror.com/gh/Hubsketch/Clash-Rule-Custom@main/clients/Clash/ClashRule.yaml
Concord (脚本 CDN)  https://cdn.jsdmirror.com/gh/Hubsketch/Clash-Rule-Custom@main/clients/Concord/ConcordRule.js
Concord (配置 CDN)  https://cdn.jsdmirror.com/gh/Hubsketch/Clash-Rule-Custom@main/clients/Concord/ConcordRule.yaml
Clash (脚本 Raw)    https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/Clash/ClashRule.js
Clash (配置 Raw)    https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/Clash/ClashRule.yaml
Concord (脚本 Raw)  https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/Concord/ConcordRule.js
Concord (配置 Raw)  https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/Concord/ConcordRule.yaml
Shadowrocket        https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/Shadowrocket/Shadowrocket.conf
Surge               https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/Surge/Surge.conf
Stash               https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/Stash/Stash.yaml
Loon                https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/Loon/Loon.conf
Quantumult X        https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/QuantumultX/QuantumultX.conf
Egern               https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/Egern/Egern.yaml
Surfboard           https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/Surfboard/Surfboard.conf
```

</details>

---

## Clash / Concord 增强功能

以下交互与 DNS 能力面向 Clash 与 Concord 双格式（`.js` 覆写脚本与 `.yaml` 完整配置）；其余 7 款客户端为原生静态配置格式（受各端内核能力限制，不提供 JS 覆写脚本，维持各自原生配置与默认 DNS 层去广告策略）：

- **自定义 `GLOBAL` 策略组**：显式排序全局入口，按 `代理` → `智能选择` → `静态` → 业务组 → 地区组 → `兜底` → `直连` 排列；`dialer-proxy`、`listeners` 与 DNS `#target` 校验中排除 `GLOBAL` 以防异常引用。
- **隐藏式全局 `智能选择` 组**：在地区优选组之外提供包含全部有效订阅节点的全局自动优选组（Concord 为原生 `smart`，Clash 为 `url-test`），默认隐藏（`hidden: true`）不占用顶部标签页，可在 `GLOBAL`、`代理` 及各业务组中直接选中；地区组保持可见便于手动切线。脚本可通过 `ENABLE_GLOBAL_SMART` 开关。
- **Concord `smart` 权重调优**：默认设置 `SMART_POLICY_PRIORITY` 轻微偏好低倍率节点（`0.1` / `0.2` / `0.5` 倍因子 `1.2`）并降低高倍率节点优先级（`3`–`9` 倍因子 `0.5`），留空可关闭。
- **`直连` 多 IP 协议切换**：面板内置 `双栈`、`IPv4优先`、`IPv6优先`、`仅IPv4`、`仅IPv6` 五档直连出站，国内直连规则（`cn-domain`、`cn-ip`、`synology`、国内分发集）统一路由至 `直连` 组；防回环、局域网、Captive Portal 与 NTP 固定为 `DIRECT`。
- **规则层 `AdBlock` 一键 `PASS`**：提供 `REJECT` / `REJECT-DROP` / `PASS` 策略组，误拦时可在面板一键切 `PASS` 放行；覆写脚本默认关闭 DNS 层拒答（`ENABLE_DNS_AD_BLOCK = false`），按需开启 `true` 可切回 DNS 层 `rcode://name_error` 拦截。
- **分组 DNS 出口与业务一致**：非直连默认业务组（`YouTube`、`X`、`TikTok`、`Telegram`、`Spotify`、`AI`、`GitHub`、`Steam`、`PayPal`、`TV`、`Google`）的域名 DoH 解析默认绑定至同名分组出口（`#组名`），排在国内分发直连集之后、`cn-domain` 之前；默认直连的 `Apple` 与 `Microsoft` 不绑定海外分组 DoH。脚本可通过 `ENABLE_GROUP_DNS_POLICY` 开关。
- **链式代理（覆写脚本）**：通过脚本顶部 `CUSTOM_PROXIES`、`ENABLE_CHAIN_PROXY` 与 `DIALER_PROXY_NAME` 将自定义节点作为 `链式落地` 经 `链式中转` 出站，自定义节点跳过 `excludeFilter` 与 `hosts` 展开。

---

## 分流设计

全部客户端共享同一套五层路由优先级：

```text
DNS 解析（加密 DNS + 真实 IP 白名单；Clash / Concord 默认启用分组 DoH 出口一致，其余支持端在解析层拦截广告）
  ├─ 1. 防回环、局域网与系统对时 ──→ DIRECT
  ├─ 2. 广告拦截（每日同步上游与补丁）──→ REJECT / AdBlock
  ├─ 3. 13 个业务分组 ──→ AI / 流媒体 / 常用海外服务
  ├─ 4. 中国大陆域名与 IP（默认开启 IPv6）──→ DIRECT / 直连
  └─ 5. 其余境外流量 ──→ 代理（地区优选、全局智能选择或经静态组直选节点）
```

- **策略分组**：内置 `代理`、`静态`（已过滤流量/到期提示，包含全部有效订阅节点）与 `直连`；完整配置内置香港 / 日本 / 新加坡 / 台湾 / 美国五区自动优选，覆写脚本按订阅动态建组（至多 23 个地区）；13 个业务分组与 `兜底` 仅平铺未被地区组收录的剩余节点。
- **自托管规则**：锁定 MetaCubeX 与 AWAvenue 上游并叠加本地补丁，`.mrs` 规则集通过 `kanwox/Proxy-Rule` 的 `rules` 分支获取，任一规则集条目骤降超 50% 自动中止发布。
- **默认兼容**：全端默认启用加密 DNS、真实 IP 白名单与 IPv6，兼容局域网访问、公共 Wi-Fi 登录门户与系统对时。

了解仓库结构与各端能力差异，见 [工作原理](./docs/architecture.md) 与 [客户端支持说明](./docs/client-capability-matrix.md)。

---

## 独立规则集

如需自建配置或用于 sing-box 等客户端，可直接从 `rules` 分支按需订阅单条规则。仓库每日输出 **29 组规则（26 域名 + 3 IP）**，涵盖 `mrs`、`sing-box`、`domain-set`、`surge`、`quantumult-x`、`egern` 六种原生格式（其中 `mrs` 与 `sing-box` 按 `domain` / `ip` 分目录，其余格式位于各自目录下）：

```text
https://raw.githubusercontent.com/kanwox/Proxy-Rule/rules/mrs/domain/ai.mrs
https://raw.githubusercontent.com/kanwox/Proxy-Rule/rules/surge/ai.list
```

完整规则 ID 与路径说明见 [规则集目录](./rules/README.md)，通过补丁增删规则见 [自定义补丁](./rules/custom/README.md)。

---

## 常见问题

<details>
<summary>首次启动拉取较慢或部分地区组为空怎么办？</summary>
<br />

1. **拉取超时**：各客户端说明页均附有镜像与 GitHub 链接；覆写脚本可修改顶部的 `CDN_PREFIX`，完整配置可批量替换规则与图标链接前缀。
2. **地区组为空**：配置与脚本会自动剔除“剩余流量 / 到期”等提示项；覆写脚本默认同地区存在 2 个及以上有效节点才建组，完整配置若订阅不含对应地区节点，可按客户端说明切换出口或调整地区组。

</details>

---

以 [MIT License](./LICENSE) 开源 · 上游规则与图标版权归原作者所有 · 仅供网络路由测试与技术交流，不提供任何节点，请遵守当地法律法规。
