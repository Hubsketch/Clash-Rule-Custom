#!/usr/bin/env node
// 检查 .github/upstream-state.json 中记录的上游仓库更新；加 --issue 时同步维护单个追踪 Issue
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STATE_PATH = path.join(ROOT, ".github/upstream-state.json");
const ISSUE_TITLE = "Upstream Updates Tracker";
const ISSUE_MARKER = "<!-- upstream-updates-tracker -->";
const MAX_COMMITS_SHOWN = 20;

const args = new Set(process.argv.slice(2));
const syncIssue = args.has("--issue");
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";
const repository = process.env.GITHUB_REPOSITORY || "";

function buildHeaders() {
    const headers = {
        Accept: "application/vnd.github+json",
        "User-Agent": "Clash-Rule-Custom-upstream-checker",
        "X-GitHub-Api-Version": "2022-11-28"
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
}

async function githubRequest(url, options = {}) {
    const res = await fetch(url, {
        ...options,
        headers: { ...buildHeaders(), ...(options.headers || {}) },
        signal: AbortSignal.timeout(20000)
    });
    if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`GitHub API ${res.status} ${url}: ${text.slice(0, 300)}`);
    }
    return res.status === 204 ? null : res.json();
}

function formatCommitLine(commit) {
    const sha = commit.sha.slice(0, 7);
    const date = (commit.commit?.committer?.date || commit.commit?.author?.date || "").slice(0, 10);
    const rawMsg = (commit.commit?.message || "").split("\n")[0].trim();
    const title = rawMsg.replace(/\|/g, "\\|");
    const link = commit.html_url;
    return `- [\`${sha}\`](${link}) (${date}) ${title}`;
}

async function checkUpstream(entry) {
    const { repo, branch, baseSha } = entry;
    if (!repo || !branch || !baseSha) {
        throw new Error(`Invalid upstream entry: ${JSON.stringify(entry)}`);
    }

    const compareUrl = `https://api.github.com/repos/${repo}/compare/${baseSha}...${encodeURIComponent(branch)}`;
    let headSha = "";
    let status = "";
    let aheadBy = 0;
    let commits = [];
    let htmlUrl = `https://github.com/${repo}/compare/${baseSha}...${branch}`;

    try {
        const data = await githubRequest(compareUrl);
        status = data.status;
        aheadBy = data.ahead_by || 0;
        commits = Array.isArray(data.commits) ? data.commits : [];
        headSha = data.merge_base_commit?.sha === baseSha && commits.length > 0
            ? commits[commits.length - 1].sha
            : (data.commits?.length ? data.commits[data.commits.length - 1].sha : baseSha);
        if (data.html_url) htmlUrl = data.html_url;
        if (commits.length === 0 && (status === "ahead" || status === "diverged")) {
            const branchData = await githubRequest(`https://api.github.com/repos/${repo}/branches/${encodeURIComponent(branch)}`);
            headSha = branchData.commit?.sha || headSha;
        }
    } catch (err) {
        if (!String(err.message).includes(" 404 ")) throw err;
        const recent = await githubRequest(
            `https://api.github.com/repos/${repo}/commits?sha=${encodeURIComponent(branch)}&per_page=10`
        );
        status = "base-not-found";
        commits = Array.isArray(recent) ? recent.reverse() : [];
        aheadBy = commits.length;
        headSha = commits.length > 0 ? commits[commits.length - 1].sha : baseSha;
        htmlUrl = `https://github.com/${repo}/commits/${branch}`;
    }

    const hasUpdates = commits.length > 0 || (status !== "identical" && status !== "behind" && headSha !== baseSha);
    return { repo, branch, baseSha, headSha, status, aheadBy, commits, htmlUrl, hasUpdates };
}

function renderReport(results) {
    const sections = results.map(r => {
        const header = `### [${r.repo}](https://github.com/${r.repo}) (\`${r.branch}\`)`;
        if (!r.hasUpdates) {
            return `${header}\n\n- 无新提交（基准：\`${r.baseSha.slice(0, 7)}\`）`;
        }
        const ordered = [...r.commits].reverse();
        const shown = ordered.slice(0, MAX_COMMITS_SHOWN).map(formatCommitLine).join("\n");
        const overflow = ordered.length > MAX_COMMITS_SHOWN
            ? `\n- …… 其余 ${ordered.length - MAX_COMMITS_SHOWN} 条提交见对比链接`
            : "";
        return [
            header,
            "",
            `- 基线：\`${r.baseSha.slice(0, 7)}\` → 最新：\`${r.headSha.slice(0, 7)}\`（状态：\`${r.status}\`，领先 ${r.aheadBy} 条）`,
            `- 完整对比：[查看差异](${r.htmlUrl})`,
            "",
            shown + overflow
        ].join("\n");
    });

    const fingerprint = results
        .map(r => `${r.repo}@${r.branch}:${r.baseSha.slice(0, 7)}->${r.headSha.slice(0, 7)}`)
        .join(" | ");

    return {
        fingerprint,
        body: [
            ISSUE_MARKER,
            `<!-- fingerprint: ${fingerprint} -->`,
            "",
            "以下上游仓库相对 `.github/upstream-state.json` 基线存在新提交，按需筛选合入并同步更新基线 SHA：",
            "",
            sections.join("\n\n---\n\n")
        ].join("\n")
    };
}

async function findTrackerIssue() {
    const url = `https://api.github.com/repos/${repository}/issues?state=open&per_page=100`;
    const issues = await githubRequest(url);
    return issues.find(
        issue => !issue.pull_request && (issue.body?.includes(ISSUE_MARKER) || issue.title === ISSUE_TITLE)
    ) || null;
}

async function syncTrackerIssue(results) {
    if (!token || !repository) {
        throw new Error("--issue 模式需要设置 GITHUB_TOKEN 与 GITHUB_REPOSITORY");
    }
    const anyUpdates = results.some(r => r.hasUpdates);
    const existing = await findTrackerIssue();

    if (!anyUpdates) {
        if (existing) {
            await githubRequest(`https://api.github.com/repos/${repository}/issues/${existing.number}/comments`, {
                method: "POST",
                body: JSON.stringify({ body: "上游基线已与最新提交对齐，自动关闭追踪 Issue。" })
            });
            await githubRequest(`https://api.github.com/repos/${repository}/issues/${existing.number}`, {
                method: "PATCH",
                body: JSON.stringify({ state: "closed" })
            });
            console.log(`[check-upstream] 无新提交，已关闭 Issue #${existing.number}`);
        } else {
            console.log("[check-upstream] 全部上游均无新提交");
        }
        return;
    }

    const { fingerprint, body } = renderReport(results);
    const fpTag = `<!-- fingerprint: ${fingerprint} -->`;

    if (!existing) {
        const created = await githubRequest(`https://api.github.com/repos/${repository}/issues`, {
            method: "POST",
            body: JSON.stringify({ title: ISSUE_TITLE, body })
        });
        console.log(`[check-upstream] 已创建追踪 Issue #${created.number}: ${created.html_url}`);
        return;
    }

    if (existing.body?.includes(fpTag)) {
        console.log(`[check-upstream] 追踪 Issue #${existing.number} 已是最新（${fingerprint}），跳过写入`);
        return;
    }

    await githubRequest(`https://api.github.com/repos/${repository}/issues/${existing.number}`, {
        method: "PATCH",
        body: JSON.stringify({ title: ISSUE_TITLE, body })
    });
    await githubRequest(`https://api.github.com/repos/${repository}/issues/${existing.number}/comments`, {
        method: "POST",
        body: JSON.stringify({ body: `检测到上游新提交：\n\`${fingerprint}\`` })
    });
    console.log(`[check-upstream] 已更新追踪 Issue #${existing.number}: ${existing.html_url}`);
}

async function main() {
    const state = JSON.parse(fs.readFileSync(STATE_PATH, "utf8"));
    if (!Array.isArray(state.upstreams) || state.upstreams.length === 0) {
        throw new Error(".github/upstream-state.json 缺少有效的 upstreams 数组");
    }

    const results = [];
    for (const entry of state.upstreams) {
        results.push(await checkUpstream(entry));
    }

    const { body } = renderReport(results);
    console.log(body);
    console.log("");

    if (syncIssue) {
        await syncTrackerIssue(results);
    } else {
        const updated = results.filter(r => r.hasUpdates).length;
        console.log(`[check-upstream] 检查完成：${updated}/${results.length} 个上游存在新提交（干跑模式，未写入 Issue）`);
    }
}

main().catch(err => {
    console.error(`[check-upstream] FAIL: ${err.message}`);
    process.exit(1);
});
