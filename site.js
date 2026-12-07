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
      <a class="logo" href="/#top"><img class="logo-star" src="/images/sisi-star-logo.png" alt="">SISI <span>SPARKLE</span></a>
      <nav>
        <a href="/#about">About Me</a>
        <a href="/#contact">Contact Me</a>
      </nav>
    </header>
    <div class="marquee" aria-hidden="true"><div>${run} ${run} ${run} ${run}</div></div>`);

  document.body.insertAdjacentHTML("beforeend", `
    <footer>
      <p class="ack">I would like to acknowledge that I am creating work on the unceded lands of the Turrbal and Jagera people and that sovereignty over this land was never ceded. Always was, always will be Aboriginal Land.</p>
      <a class="privacy-link" href="/privacy.html">Privacy</a>
      <a class="mark" href="/#top" aria-label="Sisi Sparkle - back to top"><img src="/images/sisi-star-logo.png" alt="Sisi Sparkle logo"></a>
    </footer>
    <div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="Video player">
      <div class="lb-inner">
        <button class="lb-close" id="lb-close" aria-label="Close">✕</button>
        <iframe id="lb-frame" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>
      </div>
    </div>`);

  // lightbox player
  // videos only load after a click: YouTube via its privacy-enhanced (no-cookie) player, Instagram via its embed
  const lb = document.getElementById("lb"), fr = document.getElementById("lb-frame"), closeBtn = document.getElementById("lb-close");
  let opener = null;
  document.addEventListener("click", e => {
    const v = e.target.closest(".vid");
    if (v) {
      opener = v;
      fr.src = v.dataset.embed;
      lb.classList.toggle("portrait", v.dataset.kind === "instagram");   // Instagram reels are tall
      fr.title = "Video: " + (v.querySelector(".t")?.textContent || "interview");
      lb.classList.add("open");
      closeBtn.focus();
    }
  });
  const close = () => {
    if (!lb.classList.contains("open")) return;
    lb.classList.remove("open"); fr.src = "";
    if (opener) opener.focus();
  };
  closeBtn.onclick = close;
  lb.addEventListener("click", e => { if (e.target === lb) close(); });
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

function card(c) {
  const inner = `
    ${c.publication ? `<span class="pub">${esc(c.publication)}</span>` : ""}
    <h5>${esc(c.title)}</h5>
    ${(c.text || []).map((t, i) => `<p${i ? ' style="margin-top:8px"' : ""}>${esc(t)}</p>`).join("")}
    ${c.link ? `<div class="go">${esc(c.link_text || "See More.")} ↗</div>` : ""}`;
  return c.link
    ? `<a class="card" href="${esc(c.link)}" target="_blank" rel="noopener">${inner}</a>`
    : `<div class="card">${inner}</div>`;
}

function section(heading, body) {
  return `
    <div class="series">
      ${heading ? `<div class="series-head"><h4>${esc(heading)}</h4></div>` : ""}
      ${body}
    </div>`;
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

  // video interviews
  document.getElementById("panel-video").innerHTML = (videos.series || []).map(s => `
    <div class="series">
      <div class="series-head">
        <h4>${esc(s.title)}</h4>
        ${s.subtitle ? `<span class="more">${esc(s.subtitle)}</span>` : ""}
      </div>
      ${s.blurb ? `<p>${esc(s.blurb)}</p>` : ""}
      <div class="grid">${(s.videos || []).map(vidCard).join("")}</div>
    </div>`).join("");

  // music publications
  document.getElementById("panel-music").innerHTML = (music.sections || []).map(sec =>
    section(sec.heading, `<div class="cards">${(sec.cards || []).map(card).join("")}</div>`)).join("");

  // my stories
  const st = stories.stories || [];
  document.getElementById("panel-stories").innerHTML = st.length
    ? section("", `<div class="cards">${st.map(card).join("")}</div>`)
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

renderChrome();
if (document.getElementById("work")) {   // home page only
  renderContent()
    .catch(err => console.error("Could not load site content", err))
    .finally(wireUp);
}
