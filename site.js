// ============================================================
//  SISI SPARKLE — page builder
//  All words, videos, links and photos live in /content/*.json
//  and are edited through the Decap editor at /admin.
// ============================================================

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Accepts any YouTube link (watch?v=, youtu.be/, /shorts/, /embed/) or a bare video ID
function youtubeId(link) {
  const s = String(link || "").trim();
  const m = s.match(/(?:v=|youtu\.be\/|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
  return m ? m[1] : (/^[\w-]{11}$/.test(s) ? s : "");
}

// Works out where a video lives (YouTube or Instagram) and how to play it
function videoSource(link) {
  const s = String(link || "").trim();
  const ig = s.match(/instagram\.com\/(?:[\w.]+\/)?(?:p|reel|reels|tv)\/([\w-]+)/);
  if (ig) return { kind: "instagram", embed: `https://www.instagram.com/p/${ig[1]}/embed/`, thumb: "" };
  const yt = youtubeId(s);
  if (yt) return { kind: "youtube", embed: `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`, thumb: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` };
  return null;
}

async function load(name) {
  const r = await fetch(`/content/${name}.json`, { cache: "no-cache" });
  return r.json();
}

// ---------- shared chrome ----------
function renderChrome() {
  const words = ["MUSIC", "ARTS", "RADIO", "4ZZZ", "MEGAHERZZZ", "INTERVIEWS", "STORIES"];
  const run = words.map(w => `${w} <b>★</b>`).join(" ");

  document.body.insertAdjacentHTML("afterbegin", `
    <header>
      <a class="logo" href="/#top"><img class="logo-star" src="/images/sisi-star-logo.png" alt=""><span class="logo-text">SISI <span>SPARKLE</span></span></a>
      <nav>
        <a href="/#about">About Me</a>
        <a href="/#contact">Contact Me</a>
      </nav>
    </header>
    <div class="marquee" aria-hidden="true"><div>${run} ${run} ${run} ${run}</div></div>`);

  document.body.insertAdjacentHTML("beforeend", `
    <footer>
      <p class="ack">I would like to acknowledge that I create work on the unceded lands of the Turrbal and Jagera people and that sovereignty over this land was never ceded. Always was, always will be Aboriginal Land.</p>
      <a class="privacy-link" href="/privacy.html">Privacy</a>
      <a class="mark" href="/#top" aria-label="Sisi Sparkle - back to top"><img src="/images/sisi-star-logo.png" alt="Sisi Sparkle logo"></a>
    </footer>
    <div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Video player">
      <div class="lb-inner">
        <button class="lb-close" id="lb-close" aria-label="Close">✕</button>
        <iframe id="lb-frame" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>
      </div>
    </div>
    <div class="lb" id="alb" role="dialog" aria-modal="true" aria-label="Audio player">
      <div class="lb-inner alb-inner">
        <button class="lb-close" id="alb-close" aria-label="Close">✕</button>
        <div class="alb-cover" id="alb-cover"></div>
        <div class="alb-meta"><div class="t" id="alb-title"></div><div class="s" id="alb-label"></div></div>
        <audio id="alb-audio" controls preload="none"></audio>
      </div>
    </div>`);

  // lightbox players
  // videos only load after a click: YouTube via its privacy-enhanced (no-cookie) player, Instagram via its embed
  // audio plays from Sisi's own site (or the link she gives) in the browser's built-in player
  const lb = document.getElementById("lb"), fr = document.getElementById("lb-frame"), closeBtn = document.getElementById("lb-close");
  const alb = document.getElementById("alb"), au = document.getElementById("alb-audio"), aClose = document.getElementById("alb-close");
  let opener = null;
  document.addEventListener("click", e => {
    const v = e.target.closest(".vid");
    if (!v) return;
    opener = v;
    if (v.dataset.audio) {
      const cover = v.dataset.cover;
      document.getElementById("alb-cover").innerHTML = cover
        ? `<img src="${esc(cover)}" alt="">`
        : `<div class="ph-star" aria-hidden="true"><span>★</span><em>Listen</em></div>`;
      document.getElementById("alb-title").textContent = v.querySelector(".t")?.textContent || "";
      document.getElementById("alb-label").textContent = v.querySelector(".s")?.textContent || "";
      au.src = v.dataset.audio;
      alb.classList.add("open");
      au.play().catch(() => {});   // starts straight away where the browser allows it
      aClose.focus();
      return;
    }
    fr.src = v.dataset.embed;
    lb.classList.toggle("portrait", v.dataset.kind === "instagram");   // Instagram reels are tall
    fr.title = "Video: " + (v.querySelector(".t")?.textContent || "interview");
    lb.classList.add("open");
    closeBtn.focus();
  });
  const close = () => {
    if (lb.classList.contains("open")) { lb.classList.remove("open"); fr.src = ""; }
    else if (alb.classList.contains("open")) { alb.classList.remove("open"); au.pause(); au.removeAttribute("src"); au.load(); }
    else return;
    if (opener) opener.focus();
  };
  closeBtn.onclick = close;
  aClose.onclick = close;
  [lb, alb].forEach(box => box.addEventListener("click", e => { if (e.target === box) close(); }));
  document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
}

// ---------- pieces ----------
function vidCard(v) {
  const src = videoSource(v.youtube);
  if (!src) return "";
  const thumb = v.thumbnail || src.thumb;
  return `
    <button class="vid${src.kind === "instagram" ? " ig" : ""}" data-kind="${src.kind}" data-embed="${esc(src.embed)}">
      <div class="thumb">${thumb
        ? `<img loading="lazy" src="${esc(thumb)}" alt="">`
        : `<div class="ph-star" aria-hidden="true"><span>★</span><em>Instagram</em></div>`}</div>
      <div class="t">${esc(v.name)}</div>
      ${v.label ? `<div class="s">${esc(v.label)}</div>` : ""}
    </button>`;
}

// a square tile for a recorded (audio) interview
function audioCard(a) {
  const src = a.audio || a.audio_link;
  if (!src) return "";
  return `
    <button class="vid aud" data-audio="${esc(src)}" data-cover="${esc(a.cover || "")}">
      <div class="thumb square">${a.cover
        ? `<img loading="lazy" src="${esc(a.cover)}" alt="">`
        : `<div class="ph-star" aria-hidden="true"><span>★</span><em>Listen</em></div>`}</div>
      <div class="t">${esc(a.name)}</div>
      ${a.label ? `<div class="s">${esc(a.label)}</div>` : ""}
    </button>`;
}

function card(c) {
  const inner = `
    ${c.publication ? `<span class="pub">${esc(c.publication)}</span>` : ""}
    <h5>${esc(c.title)}</h5>
    ${(c.text || []).map((t, i) => `<p${i ? ' style="margin-top:8px"' : ""}>${esc(t)}</p>`).join("")}
    ${c.link ? `<div class="go">${esc(c.link_text || "See More.")} ↗</div>` : ""}`;
  return c.link
    ? `<a class="card" href="${esc(c.link)}"${c.link.startsWith("/") ? "" : ' target="_blank" rel="noopener"'}>${inner}</a>`
    : `<div class="card">${inner}</div>`;
}

function section(heading, body) {
  return `
    <div class="series">
      ${heading ? `<div class="series-head"><h4>${esc(heading)}</h4></div>` : ""}
      ${body}
    </div>`;
}

// one video series: heading, description and its grid of videos
function seriesBlock(s) {
  return `
    <div class="series">
      <div class="series-head">
        <h4>${esc(s.title)}</h4>
        ${s.subtitle ? `<span class="more">${esc(s.subtitle)}</span>` : ""}
      </div>
      ${s.blurb ? `<p>${esc(s.blurb)}</p>` : ""}
      <div class="grid">${(s.videos || []).map(vidCard).join("")}</div>
    </div>`;
}

const seeMore = (href, text) => `<a class="see-more" href="${href}">${esc(text)} <span aria-hidden="true">→</span></a>`;

// ---------- stories (blog posts) ----------
const slugify = s => String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// newest first, each with a stable web address (slug)
function sortedPosts(stories) {
  const seen = {};
  return (stories.posts || [])
    .slice()
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
    .map((p, i) => {
      let slug = slugify(p.title) || "story-" + (i + 1);
      if (seen[slug]) slug += "-" + (++seen[slug]); else seen[slug] = 1;
      return { ...p, slug };
    });
}

function niceDate(d) {
  const m = String(d || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return "";
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
}

function postCard(p) {
  return `
    <a class="card post-card" href="/stories/?p=${encodeURIComponent(p.slug)}">
      ${p.cover ? `<div class="post-cover"><img loading="lazy" src="${esc(p.cover)}" alt="${esc(p.cover_alt || "")}"></div>` : ""}
      ${p.date ? `<span class="pub">${esc(niceDate(p.date))}</span>` : ""}
      <h5>${esc(p.title)}</h5>
      ${p.summary ? `<p>${esc(p.summary)}</p>` : ""}
      <div class="go">Read story ↗</div>
    </a>`;
}

// Small Markdown reader for story text written in the editor
// (headings, bold, italic, links, images, lists, quotes, lines)
function markdown(src) {
  const safeUrl = u => /^(https?:\/\/|mailto:|\/)/i.test(u) ? u : "";
  const inline = text => {
    const keep = [];
    const hold = html => `\u0000${keep.push(html) - 1}\u0000`;
    let s = esc(text);
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;[^)]*&quot;)?\)/g, (_, alt, url) =>
      safeUrl(url) ? hold(`<img src="${url}" alt="${alt}" loading="lazy">`) : "");
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;[^)]*&quot;)?\)/g, (_, t, url) =>
      safeUrl(url) ? hold(`<a href="${url}"${/^https?:/i.test(url) ? ' target="_blank" rel="noopener"' : ""}>${t}</a>`) : t);
    s = s.replace(/\*\*(.+?)\*\*|__(.+?)__/g, (_, a, b) => `<strong>${a || b}</strong>`)
         .replace(/\*(.+?)\*|(?<![\w])_(.+?)_(?![\w])/g, (_, a, b) => `<em>${a || b}</em>`)
         .replace(/\\$/gm, "<br>").replace(/ {2,}$/gm, "<br>");
    return s.replace(/\u0000(\d+)\u0000/g, (_, i) => keep[i]);
  };
  return String(src || "").replace(/\r/g, "").split(/\n{2,}/).map(block => {
    const lines = block.split("\n").filter(l => l.trim());
    if (!lines.length) return "";
    const h = lines[0].match(/^(#{1,4})\s+(.*)/);
    if (h && lines.length === 1) { const n = Math.min(h[1].length + 1, 4); return `<h${n}>${inline(h[2])}</h${n}>`; }
    if (lines.length === 1 && /^(-{3,}|\*{3,})$/.test(lines[0].trim())) return "<hr>";
    if (lines.every(l => /^\s*[-*+]\s+/.test(l))) return `<ul>${lines.map(l => `<li>${inline(l.replace(/^\s*[-*+]\s+/, ""))}</li>`).join("")}</ul>`;
    if (lines.every(l => /^\s*\d+[.)]\s+/.test(l))) return `<ol>${lines.map(l => `<li>${inline(l.replace(/^\s*\d+[.)]\s+/, ""))}</li>`).join("")}</ol>`;
    if (lines.every(l => /^>\s?/.test(l))) return `<blockquote>${markdown(lines.map(l => l.replace(/^>\s?/, "")).join("\n"))}</blockquote>`;
    if (lines.length === 1 && /^!\[[^\]]*\]\([^)]+\)$/.test(lines[0].trim())) return `<figure>${inline(lines[0].trim())}</figure>`;
    return `<p>${inline(lines.join("\n")).replace(/\n/g, " ")}</p>`;
  }).join("\n");
}

// ---------- fill the page from /content ----------
async function renderContent() {
  const [home, videos, music, stories, about, contact] = await Promise.all(
    ["home", "videos", "music", "stories", "about", "contact"].map(load));

  // hero
  document.getElementById("tagline").textContent = home.tagline || "";
  document.getElementById("intro-text").innerHTML = (home.intro || []).map(p => `<p>${esc(p)}</p>`).join("");
  const [left, right] = document.querySelectorAll(".shot img");
  left.src = home.photo_left;  left.alt = home.photo_left_alt || "";
  right.src = home.photo_right; right.alt = home.photo_right_alt || "";

  // video interviews: series switched on for the home page, the rest live on /videos/
  const allSeries = videos.series || [];
  const homeSeries = allSeries.filter(s => s.featured !== false);
  document.getElementById("panel-video").innerHTML = homeSeries.map(seriesBlock).join("") +
    (homeSeries.length < allSeries.length ? seeMore("/videos/", "See more videos") : "");

  // music publications
  document.getElementById("panel-music").innerHTML = (music.sections || []).map(sec =>
    section(sec.heading, `<div class="cards">${(sec.cards || []).map(card).join("")}</div>`)).join("");

  // my stories: the newest three, then a button to the full stories page
  const posts = sortedPosts(stories);
  document.getElementById("panel-stories").innerHTML = posts.length
    ? section("", `<div class="cards">${posts.slice(0, 3).map(postCard).join("")}</div>`) + seeMore("/stories/", "See all stories")
    : `<div class="empty"><span>${esc(stories.empty_text || "Coming soon")}</span></div>`;

  // about + contact
  document.getElementById("about-text").innerHTML = (about.paragraphs || []).map(p => `<p>${esc(p)}</p>`).join("");
  document.getElementById("contact-links").innerHTML =
    (contact.email ? `<li><a href="mailto:${esc(contact.email)}">Email ↗</a></li>` : "") +
    (contact.links || []).map(l => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a></li>`).join("");
}

// ---------- boxes, scrolling, back-up arrows ----------
function wireUp() {
  document.querySelectorAll(".panel").forEach(p => p.insertAdjacentHTML("beforeend", `
    <button class="up" aria-label="Back to the top of this section">
      <span class="up-arrow">↑</span>
    </button>`));

  const boxes = document.querySelectorAll(".box");
  const headerH = () => document.querySelector("header").offsetHeight;
  const smooth = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  const scrollToEl = el => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - headerH() - 20, behavior: smooth });

  boxes.forEach(b => b.addEventListener("click", () => {
    // clicking the already-open box closes it again
    const opening = !b.classList.contains("active");
    boxes.forEach(x => { const on = opening && x === b; x.classList.toggle("active", on); x.setAttribute("aria-selected", on); });
    document.querySelectorAll(".panel").forEach(p => p.classList.toggle("open", opening && p.id === "panel-" + b.dataset.panel));
    if (opening) scrollToEl(document.getElementById("panel-" + b.dataset.panel));
  }));

  document.querySelectorAll(".up").forEach(u => u.addEventListener("click", () => scrollToEl(document.getElementById("work"))));
}

// ---------- /videos/ : the series not shown on the home page ----------
async function renderVideosPage() {
  const videos = await load("videos");
  const rest = (videos.series || []).filter(s => s.featured === false);
  document.getElementById("more-videos").innerHTML = rest.length
    ? rest.map(seriesBlock).join("")
    : `<div class="empty"><span>Nothing here yet</span></div>`;
}

// ---------- /stories/ : every story, or one story when ?p= is set ----------
async function renderStoriesPage() {
  const stories = await load("stories");
  const posts = sortedPosts(stories);
  const box = document.getElementById("stories");
  const slug = new URLSearchParams(location.search).get("p");

  if (slug) {
    const p = posts.find(x => x.slug === slug);
    if (!p) {
      box.innerHTML = `<p class="back"><a href="/stories/">← All stories</a></p><div class="empty"><span>Story not found</span></div>`;
      return;
    }
    document.title = `${p.title} — SISI SPARKLE`;
    box.innerHTML = `
      <article class="post">
        <p class="back"><a href="/stories/">← All stories</a></p>
        ${p.date ? `<span class="post-date">${esc(niceDate(p.date))}</span>` : ""}
        <h1>${esc(p.title)}</h1>
        ${p.cover ? `<figure class="post-hero"><img src="${esc(p.cover)}" alt="${esc(p.cover_alt || "")}"></figure>` : ""}
        <div class="post-body">${markdown(p.body)}</div>
        <p class="back"><a href="/stories/">← All stories</a></p>
      </article>`;
    window.scrollTo(0, 0);
    return;
  }

  box.innerHTML = `
    <p class="back"><a href="/#work">← Back to home</a></p>
    <h1 class="page-title">My <em>Stories</em></h1>
    ${posts.length
      ? `<div class="cards">${posts.map(postCard).join("")}</div>`
      : `<div class="empty"><span>${esc(stories.empty_text || "Coming soon")}</span></div>`}`;
}

renderChrome();
// ---------- /interviews/ : long form (audio) interviews ----------
async function renderAudioPage() {
  const audio = await load("audio");
  const list = audio.interviews || [];
  document.getElementById("audio-intro").textContent = audio.intro || "";
  document.getElementById("audio-list").innerHTML = list.length
    ? `<div class="grid">${list.map(audioCard).join("")}</div>`
    : `<div class="empty"><span>Coming soon</span></div>`;
  document.getElementById("audio-more").innerHTML = audio.more_link
    ? `<a class="see-more" href="${esc(audio.more_link)}" target="_blank" rel="noopener">${esc(audio.more_link_text || "More episodes")} <span aria-hidden="true">↗</span></a>`
    : "";
}

const pageBuilders = {
  interviews: renderAudioPage,
  home: () => renderContent().catch(err => console.error("Could not load site content", err)).finally(wireUp),
  videos: renderVideosPage,
  stories: renderStoriesPage,
};
const build = pageBuilders[document.body.dataset.page];
if (build) Promise.resolve().then(build).catch(err => console.error("Could not load site content", err));
