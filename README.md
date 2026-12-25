# Clash-Rule-Custom

> 面向 FlClash（Concord 内核）的代理分流配置与覆写脚本仓库。

---

## 支持格式

点击查看使用说明与参数解释。同时提供覆写脚本（`.js`）与完整配置（`.yaml`）两种并行格式：

- [Concord（FlClash）](./clients/Concord/README.md) — 适用 FlClash 等 Concord 内核客户端，提供覆写脚本（`ConcordRule.js`）与完整配置（`ConcordRule.yaml`）。

## 导入链接

**长期自动更新（固定 `@main` / `/main/`）**

```text
覆写脚本（CDN）   https://cdn.jsdmirror.com/gh/Hubsketch/Clash-Rule-Custom@main/clients/Concord/ConcordRule.js
完整配置（CDN）   https://cdn.jsdmirror.com/gh/Hubsketch/Clash-Rule-Custom@main/clients/Concord/ConcordRule.yaml
覆写脚本（Raw）   https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/Concord/ConcordRule.js
完整配置（Raw）   https://raw.githubusercontent.com/Hubsketch/Clash-Rule-Custom/main/clients/Concord/ConcordRule.yaml
```

> `cdn.jsdmirror.com` 对 `@main` 存在后台刷新缓存窗口（`stale-while-revalidate=86400`）；需要即时获取最新推送内容时优先使用 GitHub Raw 原链。

## 主要功能

- **自定义 `GLOBAL`**：置于策略组首位，统一管理全局出口选择。
- **隐藏式全局 `智能选择`**：原生 `smart` 分组（`hidden: true` 隐藏顶部标签栏），各地区组保留可见。
- **默认倍率权重（`SMART_POLICY_PRIORITY`）**：偏好 `0.x` / `低倍` 低倍率节点（因子 `1.2`），降低 `3x+` / `10x+` / `高倍` 高倍率节点权重（因子 `0.5`）。
- **5 档 `直连` IPv4/IPv6 切换**：支持 `双栈` / `IPv4优先` / `IPv6优先` / `仅IPv4` / `仅IPv6`，使用 `https://captive.apple.com` 进行直连延迟探测。
- **`AdBlock` 一键 `PASS` 放行**：提供 `REJECT` / `REJECT-DROP` / `PASS` 三档切换，默认关闭 DNS 层拒答以保障面板放行即时生效。
- **链式代理与分组 DoH 出口一致**：支持通过 `CUSTOM_PROXIES` 与 `ENABLE_CHAIN_PROXY` 配置链式落地；11 个代理默认业务组（`YouTube`、`X`、`TikTok`、`Telegram`、`Spotify`、`AI`、`GitHub`、`Steam`、`PayPal`、`TV`、`Google`）的域名 DoH 解析绑定至同名策略组出口。

## 相关文档

- [Concord（FlClash）使用说明](./clients/Concord/README.md)
- [工作原理](./docs/architecture.md)
- [内核能力与约定](./docs/client-capability-matrix.md)
- [规则集目录](./rules/README.md)
