const ENDPOINTS = window.METING_API_ENDPOINTS || [];

const AUTH = {
  public: { label: "公开", tip: "无需认证" },
  login: { label: "登录", tip: "authMiddleware：后台登录会话或 API Token；普通登录用户也可访问" },
  admin: { label: "管理员", tip: "authMiddleware + adminMiddleware：管理员会话或 API Token" },
  api: { label: "API Token", tip: "apiTokenMiddleware：只接受 Authorization: Bearer <API Token>" },
  qver: { label: "能力凭证", tip: "qishuiVerifyAuth：管理员会话/API Token，或汽水扫码会话 key/token" }
};

const GROUPS = [
  { id: "music", label: "音乐 API", kicker: "MUSIC", desc: "音乐聚合、汽水音频代理与房间私有账号接口。" },
  { id: "auth", label: "管理员认证与 2FA", kicker: "AUTH", desc: "登录、退出、会话校验与 TOTP 双因素认证。" },
  { id: "users", label: "用户与 API Token", kicker: "USERS", desc: "后台用户管理和程序访问令牌。" },
  { id: "cookies", label: "Cookie 与共享池", kicker: "COOKIES", desc: "Cookie 增删改查、在线验证、QQ 滑块验证与共享池。" },
  { id: "qr", label: "扫码登录", kicker: "QR LOGIN", desc: "四个平台的二维码登录会话与汽水二次验证桥接。" },
  { id: "monitor", label: "监测与配置", kicker: "MONITOR", desc: "Cookie 定时监测、Webhook、汽水签名服务与后台路径。" },
  { id: "logs", label: "日志", kicker: "LOGS", desc: "接口请求日志与后台操作日志。" },
  { id: "pages", label: "页面入口", kicker: "PAGES", desc: "首页与需要 API Token 的在线测试页面。" }
];

const staticLinks = [
  { id: "overview", label: "概览" },
  { id: "auth-guide", label: "接入与认证" },
  { id: "capabilities", label: "音乐能力矩阵" }
];

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[ch]);
const codeCard = (label, code, extraClass = "") => `
  <div class="code-card ${extraClass}">
    <div class="code-head"><span>${esc(label)}</span><button class="copy-btn" type="button" data-copy-code>复制</button></div>
    <pre><code>${esc(code)}</code></pre>
  </div>`;
const paramsTable = params => {
  if (!params || !params.length) return "";
  const rows = params.map(p => `
    <tr>
      <td><span class="param-name">${esc(p.name)}</span></td>
      <td><span class="loc ${esc(p.in)}">${esc(p.in)}</span></td>
      <td><span class="param-type">${esc(p.type)}</span></td>
      <td><span class="required ${p.required ? "yes" : "no"}">${p.required ? "必填" : "可选"}</span></td>
      <td class="param-desc">${esc(p.desc)}</td>
    </tr>`).join("");
  return `<div class="subblock"><h4>请求参数</h4><div class="params-wrap"><table class="params-table">
    <thead><tr><th>参数</th><th>位置</th><th>类型</th><th>必填</th><th>说明</th></tr></thead>
    <tbody>${rows}</tbody></table></div></div>`;
};
const authBadge = authKey => {
  const auth = AUTH[authKey] || AUTH.public;
  return `<span class="auth-badge auth-${esc(authKey)}" title="${esc(auth.tip)}">${esc(auth.label)}</span>`;
};

const searchTextOf = e => [
  e.id, e.method, e.path, e.title, e.auth, AUTH[e.auth]?.label || "", e.summary,
  e.typeName || "", ...(e.notes || []), ...(e.responses || []).map(r => r.label),
  ...(e.params || []).flatMap(p => [p.name, p.in, p.type, p.desc])
].join(" ").toLowerCase();

const renderEndpoint = e => {
  const params = paramsTable(e.params);
  const typeCard = e.typeCode
    ? codeCard("TypeScript · " + e.typeName, e.typeCode, "type-card")
    : "";
  const notes = e.notes && e.notes.length
    ? `<ul class="notes">${e.notes.map(n => `<li>${esc(n)}</li>`).join("")}</ul>`
    : "";
  const responses = (e.responses || []).map(r => codeCard(r.label || "响应", r.code)).join("");
  const curl = e.curl ? codeCard("cURL 示例", e.curl) : "";
  return `<details class="endpoint" id="ep-${esc(e.id)}" data-method="${esc(e.method)}" data-group="${esc(e.group)}" data-search="${esc(searchTextOf(e))}"${e.open ? " open" : ""}>
    <summary>
      <span class="summary-main">
        <span class="method ${esc(e.method)}">${esc(e.method)}</span>
        <code class="endpoint-path">${esc(e.path)}</code>
        <span class="ep-title">${esc(e.title)}</span>
      </span>
      <span class="summary-meta">${authBadge(e.auth)}<span class="chevron" aria-hidden="true">⌄</span></span>
    </summary>
    <div class="endpoint-body">
      <p class="ep-summary">${esc(e.summary)}</p>
      ${notes}
      ${typeCard}
      ${params}
      <div class="subblock"><h4>响应示例</h4>${responses}</div>
      ${curl}
    </div>
  </details>`;
};

const groupNav = $("#groupNav");
groupNav.innerHTML = GROUPS.map(group => {
  const count = ENDPOINTS.filter(e => e.group === group.id).length;
  return `<a class="toc-link" href="#group-${esc(group.id)}"><span>${esc(group.label)}</span><span class="toc-count">${count}</span></a>`;
}).join("");

const endpointGroups = $("#endpointGroups");
endpointGroups.innerHTML = GROUPS.map(group => {
  const list = ENDPOINTS.filter(e => e.group === group.id);
  return `<section class="api-group" id="group-${esc(group.id)}" aria-labelledby="group-${esc(group.id)}-title">
    <div class="group-head">
      <div>
        <p class="eyebrow">${esc(group.kicker)}</p>
        <h2 id="group-${esc(group.id)}-title">${esc(group.label)}</h2>
        <p>${esc(group.desc)}</p>
      </div>
      <span class="group-count">${list.length} 个接口</span>
    </div>
    <div class="group-cards">${list.map(renderEndpoint).join("")}</div>
  </section>`;
}).join("");

const mobileToc = $("#mobileToc");
mobileToc.innerHTML = `<option value="">跳转到…</option>` + staticLinks.map(link =>
  `<option value="${link.id}">${esc(link.label)}</option>`
).join("") + GROUPS.map(group =>
  `<option value="group-${group.id}">${esc(group.label)}</option>`
).join("");

const searchInput = $("#searchInput");
const cards = $$("details.endpoint");
const groups = $$("section.api-group");
const resultCount = $("#resultCount");
const noResults = $("#noResults");
let currentMethod = "ALL";

const applyFilters = () => {
  const query = searchInput.value.trim().toLowerCase();
  let visible = 0;
  cards.forEach(card => {
    const matchMethod = currentMethod === "ALL" || card.dataset.method === currentMethod;
    const matchQuery = !query || card.dataset.search.includes(query);
    const show = matchMethod && matchQuery;
    card.hidden = !show;
    if (show) {
      visible += 1;
      if (query) card.open = true;
    }
  });
  groups.forEach(group => {
    const hasVisible = $$("details.endpoint", group).some(card => !card.hidden);
    group.hidden = !hasVisible;
  });
  resultCount.textContent = `显示 ${visible} / ${ENDPOINTS.length} 个接口`;
  noResults.hidden = visible !== 0;
};

$$(".filter-chip").forEach(button => {
  button.addEventListener("click", () => {
    currentMethod = button.dataset.method;
    $$(".filter-chip").forEach(item => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    applyFilters();
  });
});

searchInput.addEventListener("input", applyFilters);
searchInput.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    searchInput.value = "";
    searchInput.blur();
    applyFilters();
  }
});
document.addEventListener("keydown", event => {
  if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
  const tag = (event.target.tagName || "").toLowerCase();
  if (["input", "textarea", "select"].includes(tag)) return;
  event.preventDefault();
  searchInput.focus();
  searchInput.select();
});

$("#expandAll").addEventListener("click", () => cards.forEach(card => { if (!card.hidden) card.open = true; }));
$("#collapseAll").addEventListener("click", () => cards.forEach(card => { card.open = false; }));

mobileToc.addEventListener("change", () => {
  const id = mobileToc.value;
  if (!id) return;
  const target = document.getElementById(id);
  if (target) {
    try { history.replaceState(null, "", "#" + id); } catch (_) {}
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  mobileToc.value = "";
});

const openHashTarget = () => {
  if (!location.hash) return;
  const id = decodeURIComponent(location.hash.slice(1));
  const target = document.getElementById(id);
  if (target && target.tagName === "DETAILS") {
    target.open = true;
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
};
window.addEventListener("hashchange", openHashTarget);

const themeToggle = $("#themeToggle");
const root = document.documentElement;
const setTheme = (theme, persist = true) => {
  root.dataset.theme = theme;
  if (persist) {
    try { localStorage.setItem("meting-docs-theme", theme); } catch (_) {}
  }
  themeToggle.textContent = theme === "dark" ? "☀" : "☾";
  themeToggle.title = theme === "dark" ? "切换到浅色主题" : "切换到深色主题";
  themeToggle.setAttribute("aria-label", themeToggle.title);
};
setTheme(root.dataset.theme === "dark" ? "dark" : "light", false);
themeToggle.addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark"));

let toastTimer = null;
const showToast = message => {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 1800);
};
const copyText = async text => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    throw new Error("clipboard unavailable");
  } catch (_) {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
    document.body.appendChild(area);
    area.select();
    let copied = false;
    try { copied = document.execCommand("copy"); } catch (_) {}
    area.remove();
    return copied;
  }
};
document.addEventListener("click", async event => {
  const direct = event.target.closest("[data-copy-text]");
  if (direct) {
    const ok = await copyText(direct.dataset.copyText || "");
    showToast(ok ? "已复制" : "复制失败，请手动选择文本");
    return;
  }
  const button = event.target.closest("[data-copy-code]");
  if (!button) return;
  const code = button.closest(".code-card")?.querySelector("pre code")?.textContent || "";
  const ok = await copyText(code);
  showToast(ok ? "已复制" : "复制失败，请手动选择文本");
});

const sections = [
  ...$$("#overview, #auth-guide, #capabilities"),
  ...groups
];
const tocLinks = $$(".toc-link");
const progress = $("#scrollProgress");
const backToTop = $("#backToTop");

const updateOnScroll = () => {
  const scrollTop = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollTop / max) : 0})`;
  backToTop.hidden = scrollTop < 600;
  let current = "overview";
  for (const section of sections) {
    if (section.hidden) continue;
    if (section.getBoundingClientRect().top <= 140) current = section.id;
    else break;
  }
  tocLinks.forEach(link => {
    link.classList.toggle("active", link.getAttribute("href") === "#" + current);
  });
};
let scrollFrame = 0;
window.addEventListener("scroll", () => {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = 0;
    updateOnScroll();
  });
}, { passive: true });
backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

$("#statEndpoints").textContent = String(ENDPOINTS.length);
$("#statBodyTypes").textContent = String(ENDPOINTS.filter(e => e.typeCode).length);
applyFilters();
updateOnScroll();
openHashTarget();
