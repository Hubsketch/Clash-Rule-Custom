import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {
    ROOT,
    check,
    readRaw,
    readUtf8,
    toJsRegex,
    sliceSection,
    assertNoPolicyGroupCycle,
    assertNoLegacyThirdPartySources,
    assertMrsRuleSets,
    assertAIBeforeGithub,
    assertSnifferSkipDstAddress
} from "./shared.mjs";
import {
    YAML_TARGETS,
    CORE_REGIONS,
    PLACEHOLDER_SUB_URL,
    buildStaticConfigObject,
    renderStaticYaml
} from "../build-yaml.mjs";

const excludeSamples = {
    shouldExclude: [
        "剩余流量：120.5 GB",
        "到期时间：2026-12-31",
        "官网地址 example.com",
        "套餐到期: 2026-01-01",
        "已用流量 50GB / 100GB",
        "重置时间 15天",
        "加入TG群获取最新地址",
        "QQ群: 123456",
        "官方群 | 防失联",
        "客服联系",
        "订阅更新通知",
        "Expire: 30 Days",
        "Traffic Reset: 100GB",
        "Data: 100GB",
        "Remain 12.5 TB",
        "50GB / 100GB",
        "永久地址发布的通知",
        "防走丢备用链接",
        "Used: 500 MB",
        "Remain 500MB",
        "Remaining: 256.5 MB",
        "500MB / 100GB",
        "1.30 G | 200.00 G",
        "Used: 12.5 G",
        "Data: 500MB",
        "维护公告 | 请更新",
        "售后工单支持",
        "使用教程",
        "续费通道",
        "发布页",
        "失联导航",
        "最新域名: a.com",
        "TG频道 @example",
        "频道: example",
        "交流群",
        "群: 12345",
        "群 | 讨论",
        "进群领福利",
        "Renew: 2026",
        "Expiration: 7 Days"
    ],
    shouldKeep: [
        "法罗群岛 01",
        "香港 | 集群 01",
        "香港 | 节点集群 | 01",
        "新加坡 | 机群 02",
        "台湾 | 機群 03",
        "群晖 NAS 01",
        "香港 | 无限流量 CN2 GIA",
        "美国 | 不限流量",
        "新加坡 | IPLC | 500GB",
        "日本 东京 1Gbps",
        "1000Mbps HK 01",
        "100M JP 01",
        "香港 BGP 01",
        "流量倍率 2x SG",
        "新加坡 2x",
        "500MB HK 01",
        "100MB/s US 01",
        "100M / 1000M TW",
        "台湾 台北 原生IP",
        "加拿大 Ontario 02",
        "Priority Transit US",
        "时间序列节点 DE",
        "有效载荷 HK 01",
        "防止拥塞 SG 01",
        "加入VIP专线 JP 01",
        "静态地址 US 01",
        "群友专线 TW 01",
        "香港 | 30DaysVPS"
    ]
};

function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function runStaticConfigChecks() {
    const utf8Decoder = new TextDecoder("utf-8", { fatal: true });
    const BINARY_EXT_RE = /\.(?:png|jpe?g|webp|ico|mrs|srs|mmdb)$/i;

    let cachedRepoTextFiles = null;

    function listRepoTextFiles() {
        if (cachedRepoTextFiles) return cachedRepoTextFiles;
        if (fs.existsSync(path.join(ROOT, ".git"))) {
            try {
                cachedRepoTextFiles = execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" })
                    .split(/\r?\n/)
                    .map(s => s.trim())
                    .filter(f => f && !BINARY_EXT_RE.test(f));
                return cachedRepoTextFiles;
            } catch {
                // 非 git 归档或无 git 命令时回退到目录遍历
            }
        }
        const walk = dir =>
            fs.readdirSync(dir, { withFileTypes: true }).flatMap(ent => {
                if (ent.name === ".git" || ent.name === ".tmp") return [];
                const full = path.join(dir, ent.name);
                if (ent.isDirectory()) return walk(full);
                const rel = path.relative(ROOT, full).replace(/\\/g, "/");
                return BINARY_EXT_RE.test(rel) ? [] : [rel];
            });
        cachedRepoTextFiles = walk(ROOT);
        return cachedRepoTextFiles;
    }

    check("encoding-and-lf: 全部文本文件为严格 UTF-8 无 BOM、LF 换行、零 Tab、非 Markdown 无尾随空格且末尾含换行符", () => {
        const textFiles = listRepoTextFiles();
        assert.ok(textFiles.length > 0, "应至少扫描到一个文本文件");
        for (const rel of textFiles) {
            if (!fs.existsSync(path.join(ROOT, rel))) continue;
            const buf = readRaw(rel);
            assert.ok(
                !(buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf),
                `${rel} 包含 UTF-8 BOM`
            );
            let decoded = "";
            try {
                decoded = utf8Decoder.decode(buf);
            } catch (err) {
                assert.fail(`${rel} 包含非法 UTF-8 字节序列: ${err instanceof Error ? err.message : String(err)}`);
            }
            const crIdx = buf.indexOf(0x0d);
            assert.equal(crIdx, -1, `${rel} 包含 CR/CRLF 字节（首个偏移 ${crIdx}）`);
            const tabIdx = buf.indexOf(0x09);
            assert.equal(tabIdx, -1, `${rel} 包含 Tab 制表符（首个偏移 ${tabIdx}）`);
            assert.ok(buf.length > 0 && buf[buf.length - 1] === 0x0a, `${rel} 缺少末尾 LF 换行符`);
            if (!/\.md$/i.test(rel)) {
                const lines = decoded.split("\n");
                for (let i = 0; i < lines.length; i++) {
                    assert.ok(!/[ \t]+$/.test(lines[i]), `${rel}:${i + 1} 存在尾随空格`);
                }
            }
        }
    });

    check("clash-concord-yaml: ClashRule.yaml 与 ConcordRule.yaml 一致性、override-expr、YAML 锚点、sniffer 与 Concord 合规", () => {
        const allowedTopKeys = new Set([
            "mixed-port",
            "allow-lan",
            "mode",
            "log-level",
            "ipv6",
            "unified-delay",
            "tcp-concurrent",
            "find-process-mode",
            "geo-auto-update",
            "keep-alive-idle",
            "keep-alive-interval",
            "profile",
            "sniffer",
            "dns",
            "proxies",
            "proxy-providers",
            "proxy-groups",
            "rule-providers",
            "rules"
        ]);
        const concordForbiddenKeys = [
            "external-controller",
            "external-controller-tls",
            "external-controller-unix",
            "external-controller-pipe",
            "external-ui-url",
            "global-client-fingerprint",
            "bbr3",
            "sub-rules"
        ];
        const builtins = new Set(["DIRECT", "REJECT", "REJECT-DROP", "PASS"]);

        assert.equal(YAML_TARGETS.length, 2, "应包含 Clash 与 Concord 两个 YAML 目标");
        for (const target of YAML_TARGETS) {
            const disk = readUtf8(target.outputRel);
            const cfg = buildStaticConfigObject(target);
            const expected = renderStaticYaml(target, cfg);
            assert.equal(
                disk,
                expected,
                `${target.outputRel} 与 ${target.sourceRel} 不一致，请运行 node scripts/build-yaml.mjs 同步`
            );
            const firstLine = disk.split("\n")[0];
            assert.match(firstLine, /^# 使用说明：.*订阅链接填写处/, `${target.outputRel} 头部应包含使用说明注释`);
            for (const buildTrace of ["自动生成", "build-yaml.mjs", "请勿直接手改", "单一事实源"]) {
                assert.ok(!disk.includes(buildTrace), `${target.outputRel} 不应包含构建过程痕迹: ${buildTrace}`);
            }
            assertNoLegacyThirdPartySources(disk, target.outputRel);

            for (const key of Object.keys(cfg)) {
                assert.ok(allowedTopKeys.has(key), `${target.outputRel} 包含未预期顶层键: ${key}`);
            }
            assert.equal(cfg["global-client-fingerprint"], undefined);
            assert.ok(!/^\s*global-client-fingerprint\s*:/m.test(disk));
            assertSnifferSkipDstAddress(cfg.sniffer, target.outputRel);

            const provider = cfg["proxy-providers"]?.All;
            assert.ok(provider, `${target.outputRel} 缺少 proxy-providers.All`);
            assert.equal(provider.type, "http");
            assert.equal(provider.url, PLACEHOLDER_SUB_URL);
            if (target.id === "clash") {
                assert.equal(provider.override?.["ip-version"], undefined);
                const overrideExpr = provider.override?.["override-expr"];
                assert.ok(Array.isArray(overrideExpr) && overrideExpr.length >= 2);
                assert.ok(overrideExpr.some(e => e.includes(".ip-version")));
                assert.ok(overrideExpr.some(e => e.includes(".client-fingerprint")));
            } else if (target.id === "concord") {
                assert.equal(provider.override, undefined, `${target.outputRel} 不应输出 proxy-providers.All.override`);
            }
            assert.equal(provider["health-check"]?.enable, true);

            const excludeRe = toJsRegex(provider["exclude-filter"]);
            for (const sample of excludeSamples.shouldExclude) {
                assert.equal(excludeRe.test(sample), true, `${target.outputRel} exclude-filter 未过滤: ${sample}`);
            }
            for (const sample of excludeSamples.shouldKeep) {
                assert.equal(excludeRe.test(sample), false, `${target.outputRel} exclude-filter 误杀: ${sample}`);
            }

            const proxyNames = new Set((cfg.proxies || []).map(p => p.name));
            const groupNames = new Set();
            const groupEdges = new Map();
            for (const g of cfg["proxy-groups"]) {
                assert.ok(!groupNames.has(g.name), `${target.outputRel} 存在重复策略组: ${g.name}`);
                groupNames.add(g.name);
                groupEdges.set(g.name, []);
            }
            for (const g of cfg["proxy-groups"]) {
                for (const member of g.proxies || []) {
                    assert.ok(
                        groupNames.has(member) || proxyNames.has(member) || builtins.has(member),
                        `${target.outputRel} 组 ${g.name} 引用了不存在成员: ${member}`
                    );
                    if (groupNames.has(member)) groupEdges.get(g.name).push(member);
                }
            }
            assertNoPolicyGroupCycle(groupEdges, target.outputRel);

            assert.equal(cfg["proxy-groups"][0].name, "GLOBAL");
            assert.equal(cfg["proxy-groups"][1].name, "🚀 代理");
            assert.equal(cfg["proxy-groups"][2].name, "⚡ 智能选择");
            assert.equal(cfg["proxy-groups"][2].hidden, true);
            assert.equal(cfg["proxy-groups"][3].name, "📦 静态");
            const directGroup = cfg["proxy-groups"].find(g => g.name === "🎯 直连");
            assert.equal(directGroup?.url, "https://captive.apple.com");
            assert.equal(directGroup?.proxies?.length, 5);

            for (const region of CORE_REGIONS) {
                const g = cfg["proxy-groups"].find(item => item.name === region);
                assert.ok(g, `${target.outputRel} 缺少核心地区组: ${region}`);
                assert.equal(g.type, target.expectedRegionType);
                assert.equal(g.hidden, undefined, `${target.outputRel} 地区组 ${region} 不应隐藏`);
                assert.equal(g["include-all"], true);
                assert.ok(typeof g.filter === "string" && g.filter.length > 0);
                if (target.id === "concord") {
                    assert.ok(typeof g["policy-priority"] === "string" && g["policy-priority"].length > 0);
                }
            }

            const ruleProviders = new Set(Object.keys(cfg["rule-providers"]));
            assertMrsRuleSets(ruleProviders, cfg.rules, target.outputRel);
            assertAIBeforeGithub(cfg.rules, target.outputRel);
            assert.equal(cfg["rule-providers"]["ads-domain"].interval, 86400);

            for (const [cnRule, mainRule] of [
                ["RULE-SET,games-download-cn-domain,🎯 直连", "RULE-SET,steam-domain,🎮 Steam"],
                ["RULE-SET,apple-cn-domain,🎯 直连", "RULE-SET,apple-domain,🍎 Apple"],
                ["RULE-SET,microsoft-cn-domain,🎯 直连", "RULE-SET,microsoft-domain,🪟 Microsoft"]
            ]) {
                const cnIdx = cfg.rules.indexOf(cnRule);
                const mainIdx = cfg.rules.indexOf(mainRule);
                assert.ok(cnIdx !== -1 && mainIdx !== -1 && cnIdx < mainIdx);
            }

            const appleGroup = cfg["proxy-groups"].find(g => g.name === "🍎 Apple");
            const msGroup = cfg["proxy-groups"].find(g => g.name === "🪟 Microsoft");
            assert.equal(appleGroup?.["default-selected"], "🎯 直连");
            assert.equal(msGroup?.["default-selected"], "🎯 直连");

            assert.equal(cfg.rules[cfg.rules.length - 2], "MATCH,🐟 兜底");
            assert.equal(cfg.rules[cfg.rules.length - 1], "NETWORK,UDP,REJECT");

            for (const rule of cfg.rules) {
                for (const m of rule.matchAll(/\bRULE-SET,([^,)]+)/g)) {
                    assert.ok(ruleProviders.has(m[1].trim()), `${target.outputRel} rules 规则集缺失: ${m[1].trim()}`);
                }
                const parts = rule.split(",");
                const tail = parts.filter(part => part !== "no-resolve" && part !== "src");
                const policy = tail[tail.length - 1];
                assert.ok(groupNames.has(policy) || builtins.has(policy), `${target.outputRel} 规则目标缺失: ${policy}`);
            }

            const fif = cfg.dns["fake-ip-filter"] || [];
            for (const item of fif) {
                const m = /^RULE-SET,([^,]+),(real-ip|fake-ip)$/i.exec(item);
                if (m) {
                    assert.ok(ruleProviders.has(m[1].trim()), `${target.outputRel} fake-ip-filter 规则集缺失: ${item}`);
                }
            }
            const appleFakeIdx = fif.indexOf("RULE-SET,apple-domain,fake-ip");
            const msFakeIdx = fif.indexOf("RULE-SET,microsoft-domain,fake-ip");
            for (const [cnItem, beforeIdx] of [
                ["RULE-SET,games-download-cn-domain,real-ip", appleFakeIdx],
                ["RULE-SET,apple-cn-domain,real-ip", appleFakeIdx],
                ["RULE-SET,microsoft-cn-domain,real-ip", msFakeIdx]
            ]) {
                const idx = fif.indexOf(cnItem);
                assert.ok(idx !== -1 && beforeIdx !== -1 && idx < beforeIdx);
            }

            const nsp = cfg.dns["nameserver-policy"] || {};
            for (const key of Object.keys(nsp)) {
                if (key.startsWith("rule-set:")) {
                    for (const name of key.slice("rule-set:".length).split(",")) {
                        assert.ok(ruleProviders.has(name.trim()), `${target.outputRel} nameserver-policy 规则集缺失: ${name}`);
                    }
                }
            }
            for (const key of [
                "rule-set:games-download-cn-domain",
                "rule-set:apple-cn-domain",
                "rule-set:microsoft-cn-domain"
            ]) {
                assert.deepEqual(
                    Array.from(nsp[key] || []),
                    ["https://223.5.5.5/dns-query", "https://1.12.12.12/dns-query"]
                );
            }

            if (target.id === "concord") {
                for (const bad of concordForbiddenKeys) {
                    assert.ok(
                        !new RegExp(`(^|\\s)${escapeRegExp(bad)}\\b`, "m").test(disk),
                        `${target.outputRel} 不应包含 Concord 禁用项: ${bad}`
                    );
                }
            }
        }
    });

    check("workflows-security: .github/workflows/*.yml Action 锁定 40 位 SHA、最小 permissions、checkout persist-credentials:false 与 job timeout-minutes", () => {
        const workflowsDir = path.join(ROOT, ".github/workflows");
        const workflowFiles = fs.readdirSync(workflowsDir)
            .filter(f => /\.ya?ml$/i.test(f))
            .sort();
        assert.ok(workflowFiles.length > 0, ".github/workflows 目录不应为空");

        for (const file of workflowFiles) {
            const rel = `.github/workflows/${file}`;
            const content = readUtf8(rel);
            const lines = content.split("\n");

            assert.match(content, /^permissions:\s*(?:\n\s+[a-z-]+:\s*(?:read|write|none)\b|\{\})/m, `${rel} 缺少顶层 permissions 最小权限声明`);
            assert.ok(!/^permissions:\s*(?:write-all|read-all)\b/m.test(content), `${rel} 禁止使用宽泛 permissions`);

            let usesCount = 0;
            for (let i = 0; i < lines.length; i++) {
                const m = /^\s*(?:-\s+)?uses:\s*([^\s#]+)/.exec(lines[i]);
                if (!m) continue;
                usesCount += 1;
                const ref = m[1].replace(/^['"]|['"]$/g, "");
                assert.match(ref, /@[0-9a-f]{40}$/i, `${rel}:${i + 1} Action 未锁定 40 位 Commit SHA: ${ref}`);
                if (/^actions\/checkout@/i.test(ref)) {
                    const usesIndent = lines[i].match(/^ */)[0].length;
                    const isDashLine = /^\s*-\s+uses:/.test(lines[i]);
                    const stepKeyIndent = isDashLine ? usesIndent + 2 : usesIndent;
                    let hasPersistFalse = false;
                    for (let j = i + 1; j < lines.length; j++) {
                        const next = lines[j];
                        const nextTrim = next.trim();
                        if (!nextTrim || nextTrim.startsWith("#")) continue;
                        const nextIndent = next.match(/^ */)[0].length;
                        if (nextIndent < stepKeyIndent) break;
                        if (/^\s+persist-credentials:\s*false\b/.test(next)) {
                            hasPersistFalse = true;
                            break;
                        }
                    }
                    assert.ok(hasPersistFalse, `${rel}:${i + 1} actions/checkout 必须设置 persist-credentials: false`);
                }
            }
            assert.ok(usesCount > 0, `${rel} 应至少包含一条 uses: Action 引用`);

            const jobsSection = sliceSection(content, "\njobs:\n", null, `${rel} jobs:`);
            const jobLines = jobsSection.split("\n");
            const jobs = [];
            for (let i = 1; i < jobLines.length; i++) {
                const m = /^  ([A-Za-z0-9_-]+):\s*$/.exec(jobLines[i]);
                if (m) jobs.push({ name: m[1], lineIdx: i });
            }
            assert.ok(jobs.length > 0, `${rel} jobs: 下应至少定义一个 job`);
            for (let idx = 0; idx < jobs.length; idx++) {
                const start = jobs[idx].lineIdx + 1;
                const end = idx + 1 < jobs.length ? jobs[idx + 1].lineIdx : jobLines.length;
                const body = jobLines.slice(start, end).join("\n");
                assert.match(body, /^    timeout-minutes:\s*[1-9]\d*\s*$/m, `${rel} job ${jobs[idx].name} 缺少有效的 timeout-minutes 配置`);
            }
        }
    });

    check("markdown-internal-links: 仓库全部 Markdown 文件站内相对路径链接有效", () => {
        const mdFiles = listRepoTextFiles().filter(f => /\.md$/i.test(f));
        assert.ok(mdFiles.length > 0, "应至少扫描到一个 Markdown 文件");
        for (const rel of mdFiles) {
            const fullPath = path.join(ROOT, rel);
            if (!fs.existsSync(fullPath)) continue;
            const stripped = readUtf8(rel)
                .replace(/```[\s\S]*?```/g, "")
                .replace(/`[^`\n]+`/g, "");
            for (const m of stripped.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
                let target = m[1].trim();
                if (!target || target.startsWith("#")) continue;
                if (/^(?:https?:|mailto:|data:|tel:)/i.test(target)) continue;
                if (target.startsWith("<") && target.endsWith(">")) target = target.slice(1, -1);
                target = target.split("#")[0].split("?")[0];
                if (!target) continue;
                const resolved = path.resolve(path.dirname(fullPath), decodeURIComponent(target));
                assert.ok(fs.existsSync(resolved), `${rel} 存在失效站内链接: ${m[1]} -> ${resolved}`);
            }
        }
    });
}
