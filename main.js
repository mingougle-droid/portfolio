"use strict";

// 作品情報は data/portfolio.json に集約。HTMLはこの関数群で生成する。
const $ = (id) => document.getElementById(id);
const text = (value) => typeof value === "string" ? value.trim() : "";
const list = (value) => Array.isArray(value) ? value : [];
const collator = new Intl.Collator("ja", { sensitivity: "base", numeric: true });
const state = { works: [], examples: false, category: "", search: "", sort: "listed" };

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = value;
  return node;
}

function localAsset(value) {
  if (!text(value)) return null;
  try {
    const url = new URL(value, document.baseURI);
    const base = new URL("./assets/", document.baseURI);
    return url.origin === base.origin && url.pathname.startsWith(base.pathname) ? url.href : null;
  } catch { return null; }
}

function externalUrl(value) {
  if (!text(value)) return null;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : null;
  } catch { return null; }
}

function externalLink(label, url, className = "button secondary") {
  const href = externalUrl(url);
  if (!href) return null;
  const anchor = element("a", className, `${label} ↗`);
  anchor.href = href;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  return anchor;
}

function workAnchor(work) { return `work-${work.id}`; }
function displayDate(value) { return text(value) ? value.replaceAll("-", ".") : "制作年月未登録"; }
function workDate(work) { return text(work.listedAt) || text(work.createdAt); }
function metaText(work) { return [text(work.category), workDate(work) ? displayDate(workDate(work)) : ""].filter(Boolean).join("  ·  "); }

function placeholder(work, label = "画像未登録") {
  const category = text(work?.category);
  const type = category.includes("ゲーム") ? " game" : category.includes("アプリ") ? " web" : "";
  const block = element("div", `placeholder-cover${type}`);
  const icon = element("span", "placeholder-icon");
  icon.setAttribute("aria-hidden", "true");
  block.append(icon, element("span", "placeholder-text", label));
  return block;
}

function cover(work) {
  const frame = element("div", "cover");
  const src = localAsset(work?.thumbnail);
  if (!src) frame.append(placeholder(work));
  else {
    const img = element("img");
    img.src = src;
    img.alt = `${work.title} のサムネイル`;
    img.loading = "lazy";
    img.addEventListener("error", () => frame.replaceChildren(placeholder(work, "画像を読み込めません")), { once: true });
    frame.append(img);
  }
  return frame;
}

function addProfile(profile) {
  const name = text(profile.name);
  $("brand-name").textContent = name || "Portfolio";
  $("hero-name").textContent = name;
  $("hero-name").hidden = !name;
  document.title = name ? `${name} | 制作ポートフォリオ` : "制作ポートフォリオ";
  if (text(profile.title)) $("hero-title").textContent = profile.title;
  if (text(profile.intro)) $("profile-intro").textContent = profile.intro;
  $("footer-text").textContent = text(profile.footer);
  $("copyright").textContent = name ? `© ${name}` : "制作ポートフォリオ";
  const github = externalLink("GitHub", profile.githubUrl, "");
  if (github) $("profile-links").replaceChildren(github);
  const approach = list(profile.approach).filter((item) => text(item?.title) && text(item?.description));
  const target = $("approach-list");
  if (!approach.length) target.replaceChildren(element("p", "status-message", "制作方針はまだ登録されていません。"));
  else target.replaceChildren(...approach.map((item) => {
    const card = element("article", "approach-item");
    card.append(element("h3", "", item.title), element("p", "", item.description));
    return card;
  }));
}

function showFeature(work) {
  const target = $("hero-feature");
  target.replaceChildren();
  const src = localAsset(work?.thumbnail);
  if (!src || state.examples) return;
  const img = element("img");
  img.src = src;
  img.alt = "";
  img.fetchPriority = "high";
  img.addEventListener("error", () => img.remove(), { once: true });
  target.append(img);
}

function makeCard(work) {
  const card = element("a", "work-card");
  card.href = `#${workAnchor(work)}`;
  const body = element("div", "work-card-body");
  if (state.examples) body.append(element("span", "sample-label", "掲載例"));
  body.append(element("h3", "", work.title), element("p", "summary", work.summary));
  const meta = element("div", "card-meta");
  meta.append(element("span", "meta", work.category), element("span", "meta card-date", workDate(work) ? displayDate(workDate(work)) : "—"));
  const arrow = element("span", "row-arrow", "↘");
  arrow.setAttribute("aria-hidden", "true");
  card.append(body, meta, cover(work), arrow);
  return card;
}

function addTextSection(parent, title, value) {
  if (!text(value)) return;
  parent.append(element("h4", "", title), element("p", "points", value));
}

function makeDetail(work) {
  const article = element("article", "detail-card");
  article.id = workAnchor(work);
  const top = element("div", "detail-top");
  const header = element("div");
  header.append(element("p", "meta", metaText(work)), element("h3", "", work.title), element("p", "summary", work.summary));
  top.append(header);
  if (state.examples) top.append(element("span", "sample-label", "掲載例"));
  const layout = element("div", "detail-layout");
  const media = element("div", "detail-media");
  const videoSrc = localAsset(work.video);
  if (videoSrc) {
    const video = element("video");
    video.src = videoSrc;
    video.controls = true;
    video.preload = "none";
    video.playsInline = true;
    const poster = localAsset(work.thumbnail);
    if (poster) video.poster = poster;
    video.setAttribute("aria-label", `${work.title} の紹介動画`);
    video.addEventListener("error", () => video.replaceWith(cover(work), element("p", "media-caption", "紹介動画を読み込めませんでした。")), { once: true });
    media.append(video, element("p", "media-caption", "作品の紹介動画"));
  } else media.append(cover(work));

  const info = element("aside", "detail-info");
  const metadata = element("dl", "detail-meta");
  const category = element("div");
  category.append(element("dt", "", "ジャンル"), element("dd", "", work.category));
  const date = element("div");
  date.append(element("dt", "", text(work.listedAt) ? "掲載日" : "制作年月"), element("dd", "", displayDate(workDate(work))));
  metadata.append(category, date);
  info.append(metadata);
  const links = element("div", "link-row");
  for (const link of [externalLink(work.category?.includes("ゲーム") ? "ブラウザで遊ぶ" : "ブラウザで開く", work.demoUrl, "button primary"), externalLink("GitHub", work.repositoryUrl), ...list(work.links).map((item) => text(item?.label) ? externalLink(item.label, item.url) : null)]) {
    if (link) links.append(link);
  }
  if (links.childElementCount) info.append(links);
  const screenshots = element("div", "extra-media");
  list(work.screenshots).forEach((path, i) => {
    const url = localAsset(path);
    if (!url) return;
    const link = element("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const img = element("img");
    img.src = url;
    img.alt = `${work.title} のスクリーンショット ${i + 1}`;
    img.loading = "lazy";
    img.addEventListener("error", () => link.remove(), { once: true });
    link.append(img);
    screenshots.append(link);
  });
  if (screenshots.childElementCount) media.append(screenshots);

  const content = element("div", "detail-content");
  content.append(element("p", "", text(work.description) || work.summary));
  const technologies = list(work.technologies).filter(text);
  if (technologies.length) {
    const tags = element("ul", "tech-list");
    tags.append(...technologies.map((tech) => element("li", "", tech)));
    content.append(element("h4", "", "使用技術"), tags);
  }
  const highlights = list(work.highlights).filter(text);
  if (highlights.length) {
    const items = element("ul", "point-list");
    items.append(...highlights.map((point) => element("li", "", point)));
    content.append(element("h4", "", "工夫した点"), items);
  }
  addTextSection(content, "学んだこと", work.learnings);
  addTextSection(content, "今後の課題", work.nextSteps);
  layout.append(info, content);
  article.append(top, media, layout);
  return article;
}

function filteredWorks() {
  const query = state.search.toLocaleLowerCase("ja").split(/\s+/).filter(Boolean);
  const works = state.works.filter((work) => {
    if (state.category && work.category !== state.category) return false;
    const searchable = [work.title, work.summary, work.description, work.category, ...list(work.technologies)].join(" ").toLocaleLowerCase("ja");
    return query.every((word) => searchable.includes(word));
  });
  if (state.sort !== "listed") works.sort((a, b) => {
    const first = text(a.createdAt), second = text(b.createdAt);
    if (!first || !second) return first ? -1 : second ? 1 : 0;
    return (state.sort === "recent" ? -1 : 1) * collator.compare(first, second);
  });
  return works;
}

function renderWorks() {
  const works = filteredWorks();
  $("works-list").replaceChildren(...works.map(makeCard));
  $("work-details").replaceChildren(...works.map(makeDetail));
  $("details-region").hidden = !works.length;
  $("load-status").hidden = works.length > 0;
  $("load-status").textContent = state.works.length ? "条件に一致する作品がありません。" : "公開作品はまだ登録されていません。";
  $("works-note").textContent = state.examples ? `表示確認用サンプル ${works.length} 件（公開作品ではありません）` : `${works.length} 件の作品`;
}

function setupFilters() {
  $("filter-toolbar").hidden = state.works.length < 2;
  $("filters").hidden = true;
  $("filter-toggle").addEventListener("click", () => {
    const open = $("filters").hidden;
    $("filters").hidden = !open;
    $("filter-toggle").setAttribute("aria-expanded", String(open));
    $("filter-toggle").querySelector("span").textContent = open ? "−" : "＋";
  });
  const categories = [...new Set(state.works.map((work) => work.category).filter(text))].sort(collator.compare);
  const select = $("category");
  for (const category of categories) {
    const option = element("option", "", category);
    option.value = category;
    select.append(option);
  }
  $("search").addEventListener("input", (event) => { state.search = event.target.value; renderWorks(); });
  select.addEventListener("change", (event) => { state.category = event.target.value; renderWorks(); });
  $("sort").addEventListener("change", (event) => { state.sort = event.target.value; renderWorks(); });
}

function restoreAnchor() {
  // JSONの読み込み後に作品への直接リンクも正しく移動させる。
  const id = window.location.hash.slice(1);
  if (id.startsWith("work-") && $(id)) requestAnimationFrame(() => $(id).scrollIntoView({ block: "start", behavior: "instant" }));
}

async function init() {
  try {
    let data;
    const embedded = $("portfolio-data");
    if (embedded) data = JSON.parse(embedded.textContent);
    else {
      const response = await fetch("./data/portfolio.json", { cache: "no-cache" });
      if (!response.ok) throw new Error(`作品情報を読み込めません (${response.status})`);
      data = await response.json();
    }
    if (data.schemaVersion !== 1 || !Array.isArray(data.works)) throw new Error("作品情報の形式が正しくありません");
    const published = data.works.filter((work) => work?.status === "published" && /^[a-z0-9-]+$/.test(work.id) && text(work.title));
    state.examples = published.length === 0 && data.settings?.showExamplesWhenEmpty === true && list(data.examples).length > 0;
    state.works = state.examples ? data.examples : published;
    const profile = data.profile || {};
    addProfile(profile);
    $("work-count").textContent = String(published.length).padStart(2, "0");
    $("updated-date").textContent = text(profile.updatedAt) ? displayDate(profile.updatedAt) : "—";
    const featured = state.works.find((item) => item.id === data.settings?.featuredId) || state.works[0];
    showFeature(featured);
    setupFilters();
    renderWorks();
    restoreAnchor();
  } catch (error) {
    console.error(error);
    showFeature(null);
    $("load-status").textContent = location.protocol === "file:" ? "JSONを読み込むため、README.mdの手順でローカルサーバーを起動してください。" : "作品情報を読み込めませんでした。data/portfolio.json の内容と配置を確認してください。";
    $("approach-list").replaceChildren(element("p", "status-message", "作品情報の読み込みに失敗しました。"));
  }
}

init();
