(function () {
  const locale = document.documentElement.lang === "tr" ? "tr" : "en";
  const pageType = document.body.dataset.page || "home";
  const slug = document.body.dataset.slug;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let projectState = 0;
  let projectTimer = null;
  let thoughtStarted = false;

  const ui = {
    tr: {
      identity: "Let's Optimize Something",
      writing: "Yazılar",
      projects: "Projeler",
      notes: "Notlar",
      about: "Hakkında",
      latest: "Son Yazı",
      notesHome: "Notlar",
      projectsHome: "Projeler",
      heroTitle: "Fikirler, sistemler ve aralarındaki alan.",
      heroDeck: "Yazı, deney, araştırma notu ve teknik kararlar için kişisel bir yayın alanı.",
      read: "Oku",
      viewWriting: "Yazıları oku",
      empty: "Bu bölümde henüz yayın bulunmuyor.",
      archive: "Yazı arşivi",
      projectsTitle: "Projeler",
      notesTitle: "Notlar",
      aboutTitle: "Hakkında",
      aboutText: "Let's Optimize Something; yapay zeka, istatistik, yazılım, deneyler ve teknik kararlar üzerine kişisel bir journal.",
      footer: "Let's Optimize Something / teknik yazılar",
      types: { article: "yazı", project: "proje", note: "not" },
      related: "Bu projeyle ilgili yazılar"
    },
    en: {
      identity: "Let's Optimize Something",
      writing: "Writing",
      projects: "Projects",
      notes: "Notes",
      about: "About",
      latest: "Latest Writing",
      notesHome: "Notes",
      projectsHome: "Projects",
      heroTitle: "Ideas, systems, and the space between them.",
      heroDeck: "A personal publishing space for technical essays, experiments, research notes and decisions.",
      read: "Read",
      viewWriting: "Read the journal",
      empty: "No entries have been published in this section.",
      archive: "Writing archive",
      projectsTitle: "Projects",
      notesTitle: "Notes",
      aboutTitle: "About",
      aboutText: "Let's Optimize Something is a personal technical journal about artificial intelligence, statistics, software, experiments and technical decisions.",
      footer: "Let's Optimize Something / technical writing",
      types: { article: "article", project: "project", note: "note" },
      related: "Writing in this project"
    }
  };
  // Project display names by slug, from the project entries of this locale (filled once content loads).
  const projectNames = {};

  function pathFor(entry) {
    if (entry.type === "project") return `/${entry.locale}/projects/${entry.slug}/`;
    if (entry.type === "note") return `/${entry.locale}/notes/${entry.slug}/`;
    return `/${entry.locale}/writing/${entry.slug}/`;
  }

  function indexPath(targetLocale, targetPage) {
    return `/${targetLocale}/${targetPage === "home" ? "" : targetPage + "/"}`;
  }

  function formatDate(entry) {
    if (!entry.date) return entry.dateLabel && !entry.dateLabel.includes("[") ? entry.dateLabel : "";
    return new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-US", {
      year: "numeric",
      month: "long",
      day: "numeric"
    }).format(new Date(entry.date + "T12:00:00"));
  }

  async function loadContent() {
    const response = await fetch("/data/content.json");
    if (!response.ok) throw new Error("Content data failed to load");
    return response.json();
  }

  function setText(selector, value) {
    const node = document.querySelector(selector);
    if (node) node.textContent = value;
  }

  function setupNav(currentEntry) {
    const copy = ui[locale];
    setText("[data-brand-label]", copy.identity);
    setText("[data-nav-writing]", copy.writing);
    setText("[data-nav-projects]", copy.projects);
    setText("[data-nav-notes]", copy.notes);
    setText("[data-nav-about]", copy.about);
    const brand = document.querySelector("[data-brand]");
    if (brand) brand.href = `/${locale}/`;
    [
      ["[data-writing-link]", "writing"],
      ["[data-projects-link]", "projects"],
      ["[data-notes-link]", "notes"],
      ["[data-about-link]", "about"]
    ].forEach(([selector, path]) => {
      const node = document.querySelector(selector);
      if (node) node.href = indexPath(locale, path);
    });
    const switcher = document.querySelector("[data-locale-switch]");
    if (!switcher) return;
    if (currentEntry && currentEntry.translation) {
      switcher.href = pathFor({ ...currentEntry, locale: currentEntry.translation.locale, slug: currentEntry.translation.slug });
    } else {
      switcher.href = indexPath(locale === "tr" ? "en" : "tr", pageType);
    }
    switcher.textContent = locale === "tr" ? "EN" : "TR";
  }

  function splitHeadline() {
    const headline = document.querySelector("[data-animated-heading]");
    if (!headline || reducedMotion) return;
    const text = headline.textContent || "";
    headline.innerHTML = "";
    let charIndex = 0;
    text.split(" ").forEach((word, wordIndex, words) => {
      const wordSpan = document.createElement("span");
      wordSpan.className = "word";
      Array.from(word).forEach((char) => {
        const span = document.createElement("span");
        span.className = "char";
        span.style.setProperty("--char-index", charIndex);
        span.textContent = char;
        wordSpan.appendChild(span);
        charIndex += 1;
      });
      headline.appendChild(wordSpan);
      if (wordIndex < words.length - 1) headline.append(" ");
    });
  }

  function typeLabel(type) {
    return ui[locale].types[type] || type;
  }

  function entryMeta(entry) {
    return [formatDate(entry), projectNames[entry.project] || entry.project, typeLabel(entry.type), entry.reading_time].filter(Boolean).join(" / ");
  }

  function renderEntryLink(entry, className = "archive-row") {
    return `
      <a class="${className}" href="${pathFor(entry)}">
        <span class="archive-meta">${entryMeta(entry)}</span>
        <strong>${entry.title}</strong>
        <span>${entry.description}</span>
        <em>${ui[locale].read} -></em>
      </a>
    `;
  }

  function renderHome(entries) {
    const copy = ui[locale];
    setupNav();
    setText("[data-home-title]", copy.heroTitle);
    setText("[data-home-deck]", copy.heroDeck);
    setText("[data-latest-title]", copy.latest);
    setText("[data-notes-title]", copy.notesHome);
    setText("[data-projects-title]", copy.projectsHome);
    setText("[data-view-writing]", copy.viewWriting);
    setText("[data-about-title]", copy.aboutTitle);
    setText("[data-about-text]", copy.aboutText);
    setText("[data-footer-copy]", copy.footer);

    const localEntries = entries.filter((entry) => entry.locale === locale && entry.status !== "draft");
    const featured = localEntries.filter((entry) => entry.type === "article" && entry.featured).slice(0, 2);
    const notes = localEntries.filter((entry) => entry.type === "note").slice(0, 3);
    const projects = localEntries.filter((entry) => entry.type === "project").slice(0, 3);
    const preview = document.querySelector("[data-entry-list]");
    const noteList = document.querySelector("[data-home-notes-list]");
    const projectList = document.querySelector("[data-home-projects-list]");
    if (preview) preview.innerHTML = featured.map((entry) => renderEntryLink(entry, "archive-row featured-row")).join("");
    if (noteList) noteList.innerHTML = notes.map((entry) => renderEntryLink(entry, "fragment-row")).join("");
    if (projectList) projectList.innerHTML = projects.map((entry) => renderEntryLink(entry, "project-row")).join("");
  }

  function renderIndex(entries, type) {
    setupNav();
    const copy = ui[locale];
    const title = type === "project" ? copy.projectsTitle : type === "note" ? copy.notesTitle : copy.archive;
    setText("[data-index-title]", title);
    setText("[data-footer-copy]", copy.footer);
    const list = document.querySelector("[data-entry-list]");
    const published = entries.filter((entry) => entry.locale === locale && entry.type === type && entry.status !== "draft");
    if (list) list.innerHTML = published.length ? published.map((entry) => renderEntryLink(entry)).join("") : `<p class="empty-state">${copy.empty}</p>`;
  }

  function renderAbout() {
    setupNav();
    const copy = ui[locale];
    setText("[data-about-title]", copy.aboutTitle);
    setText("[data-about-text]", copy.aboutText);
    setText("[data-index-title]", copy.aboutTitle);
    setText("[data-index-description]", copy.aboutText);
    setText("[data-footer-copy]", copy.footer);
  }

  function renderBlock(block) {
    if (block.type === "paragraph") return `<p>${block.text}</p>`;
    if (block.type === "math") return `<div class="math-block" role="img" aria-label="Mathematical expression"><code>${block.latex}</code></div>`;
    if (block.type === "sourceContext") return `<aside class="source-context"><strong>Source context</strong><p>${block.text}</p></aside>`;
    if (block.type === "heading") return `<h${block.level}>${block.text}</h${block.level}>`;
    if (block.type === "list") return `<ul>${block.items.map((item) => `<li>${item}</li>`).join("")}</ul>`;
    if (block.type === "quote") return `<blockquote>${block.text}</blockquote>`;
    if (block.type === "callout") return `<aside class="technical-callout"><strong>${block.title}</strong><p>${block.text}</p></aside>`;
    if (block.type === "moves") return `<p class="move-sequence"><code>${block.text}</code></p>`;
    if (block.type === "pv") return `<p class="principal-variation"><span>PV</span><code>${block.text}</code></p>`;
    if (block.type === "code") return `<pre class="code-block"><code>${block.code}</code></pre>`;
    if (block.type === "engine") return `<div class="engine-output">${block.items.map(([key, value]) => `<div><span>${key}</span><code>${value}</code></div>`).join("")}</div>`;
    if (block.type === "table") return `<div class="table-wrap"><table><thead><tr>${block.headers.map((header) => `<th>${header}</th>`).join("")}</tr></thead><tbody>${block.rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    if (block.type === "figure") return `<figure class="article-figure"><div class="figure-scroll"><a href="${block.src}" target="_blank" rel="noopener"><img src="${block.src}" alt="${block.alt || ""}"${block.width ? ` width="${block.width}" height="${block.height}"` : ""} loading="lazy"></a></div><figcaption>${block.caption || ""}</figcaption></figure>`;
    if (block.type === "chessPosition") return `<figure class="chess-position"><div aria-hidden="true"></div><figcaption>${block.caption || "FEN diagram"}</figcaption></figure>`;
    return "";
  }

  function renderDetail(entries, type) {
    const entry = entries.find((item) => item.locale === locale && item.slug === slug && item.type === type);
    if (!entry) return;
    setupNav(entry);
    setText("[data-detail-kicker]", typeLabel(entry.type));
    setText("[data-detail-title]", entry.title);
    setText("[data-detail-description]", entry.description);
    setText("[data-detail-meta]", entryMeta(entry));
    const body = document.querySelector("[data-detail-body]");
    if (body) body.innerHTML = entry.body.map(renderBlock).join("");
    if (body && type === "project") {
      const related = entries.filter((item) => item.locale === locale && item.type === "article" && item.project === entry.slug && item.status !== "draft");
      if (related.length) body.insertAdjacentHTML("beforeend", `<h2>${ui[locale].related}</h2><div class="archive-list">${related.map((item) => renderEntryLink(item)).join("")}</div>`);
    }
    setText("[data-footer-copy]", ui[locale].footer);
  }

  function drawProjectSearchTree() {
    const svg = document.querySelector("[data-project-search-tree]");
    if (!svg) return;
    const states = [
      [["M90 210 C160 160 218 132 292 118", "pv"], ["M90 210 C174 210 238 236 312 278", "cut"], ["M292 118 C362 96 420 98 492 128", "pv"], ["M292 118 C350 148 398 184 458 232", "soft"]],
      [["M102 222 C162 238 220 242 286 226", "cut"], ["M102 222 C174 176 230 150 306 138", "pv"], ["M306 138 C370 102 430 78 506 72", "pv"], ["M306 138 C378 168 434 210 510 274", "soft"]]
    ];
    svg.innerHTML = `<title>Atropos search tree motif</title>${states[projectState % states.length].map(([d, state], index) => `<path class="tree-branch ${state}" style="--i:${index}" d="${d}"></path>`).join("")}`;
  }

  class ThoughtSpace {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.dpr = Math.min(window.devicePixelRatio || 1, 1.7);
      this.width = 0;
      this.height = 0;
      this.frame = 0;
      this.running = false;
      this.visible = true;
      this.pointer = { x: 0.62, y: 0.46, active: false };
      this.targetScroll = 0;
      this.scroll = 0;
      this.touch = window.matchMedia("(pointer: coarse)").matches;
      this.mobile = window.matchMedia("(max-width: 760px)").matches;
      this.strands = this.createStrands();
      this.samples = this.createSamples();
      this.resize = this.resize.bind(this);
      this.draw = this.draw.bind(this);
      this.onScroll = this.onScroll.bind(this);
      this.onPointerMove = this.onPointerMove.bind(this);
      this.onPointerLeave = this.onPointerLeave.bind(this);
      this.resize();
      this.bind();
    }

    createStrands() {
      const count = this.mobile ? 64 : 132;
      return Array.from({ length: count }, (_, index) => ({
        index,
        phase: index * 0.29,
        depth: index / Math.max(1, count - 1),
        drift: Math.sin(index * 2.19) * 0.5 + 0.5
      }));
    }

    createSamples() {
      const count = this.mobile ? 42 : 98;
      return Array.from({ length: count }, (_, index) => {
        const seed = Math.sin(index * 43.17) * 10000;
        const seed2 = Math.sin(index * 17.31 + 2.8) * 10000;
        return {
          x: seed - Math.floor(seed),
          y: seed2 - Math.floor(seed2),
          phase: index * 0.37,
          depth: index % 7
        };
      });
    }

    bind() {
      window.addEventListener("resize", this.resize);
      window.addEventListener("scroll", this.onScroll, { passive: true });
      if (!this.touch) {
        window.addEventListener("pointermove", this.onPointerMove, { passive: true });
        window.addEventListener("pointerleave", this.onPointerLeave);
      }
      document.addEventListener("visibilitychange", () => {
        this.visible = !document.hidden;
        if (this.visible) this.start();
      });
      const hero = document.querySelector("[data-home-scene]");
      if ("IntersectionObserver" in window && hero) {
        const observer = new IntersectionObserver(([entry]) => {
          this.visible = entry.isIntersecting;
          if (this.visible) this.start();
        }, { threshold: 0.02 });
        observer.observe(hero);
      }
      this.onScroll();
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(1, Math.floor(rect.width));
      this.height = Math.max(1, Math.floor(rect.height));
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.mobile = window.matchMedia("(max-width: 760px)").matches;
      this.strands = this.createStrands();
      this.samples = this.createSamples();
      this.drawStatic();
    }

    onScroll() {
      const scene = document.querySelector("[data-home-scene]");
      if (!scene) return;
      const rect = scene.getBoundingClientRect();
      const total = Math.max(1, rect.height - window.innerHeight);
      this.targetScroll = Math.min(1, Math.max(0, -rect.top / total));
      const s = this.targetScroll;
      const root = document.documentElement.style;
      root.setProperty("--scene-progress", s.toFixed(4));
      root.setProperty("--light-x", `${70 - s * 22}%`);
      root.setProperty("--light-y", `${42 + s * 20}%`);
      root.setProperty("--mask-x", `${62 - s * 30}%`);
      root.setProperty("--thought-opacity", (0.98 - s * 0.38).toFixed(3));
      root.setProperty("--thought-x", `${(-5 * s).toFixed(3)}vw`);
      root.setProperty("--thought-y", `${(1.8 * s).toFixed(3)}vh`);
      root.setProperty("--thought-scale", (1.02 - s * 0.035).toFixed(3));
      root.setProperty("--copy-x", `${(-1.7 * s).toFixed(3)}vw`);
      root.setProperty("--copy-y", `${(-15 * s).toFixed(3)}vh`);
      root.setProperty("--copy-scale", (1 - s * 0.055).toFixed(3));
      root.setProperty("--copy-opacity", (1 - s * 0.54).toFixed(3));
      root.setProperty("--depth-x", `${(-6 * s).toFixed(3)}vw`);
      root.setProperty("--depth-y", `${(10 * s).toFixed(3)}vh`);
      root.setProperty("--depth-rotate", `${(-9 + s * 15).toFixed(3)}deg`);
      root.setProperty("--depth-opacity", (0.8 - s * 0.28).toFixed(3));
    }

    onPointerMove(event) {
      this.pointer.x += (event.clientX / window.innerWidth - this.pointer.x) * 0.18;
      this.pointer.y += (event.clientY / window.innerHeight - this.pointer.y) * 0.18;
      this.pointer.active = true;
    }

    onPointerLeave() {
      this.pointer.active = false;
    }

    start() {
      if (this.running || reducedMotion) return;
      this.running = true;
      requestAnimationFrame(this.draw);
    }

    drawStatic() {
      this.scroll = this.targetScroll;
      this.render(0);
    }

    draw() {
      if (!this.visible) {
        this.running = false;
        return;
      }
      this.frame += 1;
      this.scroll += (this.targetScroll - this.scroll) * 0.055;
      this.render(this.frame / 60);
      requestAnimationFrame(this.draw);
    }

    render(time) {
      const ctx = this.ctx;
      const w = this.width;
      const h = this.height;
      const s = this.scroll;
      ctx.clearRect(0, 0, w, h);
      this.renderAtmosphere(ctx, w, h, s, time);
      this.renderMembrane(ctx, w, h, s, time);
      this.renderSamples(ctx, w, h, s, time);
      this.renderForeground(ctx, w, h, s, time);
    }

    renderAtmosphere(ctx, w, h, s, time) {
      const cx = w * (0.62 - s * 0.1);
      const cy = h * (0.48 + s * 0.1);
      const radius = Math.max(w, h) * (0.72 - s * 0.12);
      const glow = ctx.createRadialGradient(cx, cy, radius * 0.05, cx, cy, radius);
      glow.addColorStop(0, `rgba(194, 170, 112, ${0.18 - s * 0.07})`);
      glow.addColorStop(0.42, `rgba(120, 129, 118, ${0.075 + s * 0.035})`);
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.globalAlpha = 0.06;
      ctx.translate(w * (0.64 - s * 0.08), h * (0.48 + s * 0.05));
      ctx.rotate(-0.18 + s * 0.32 + Math.sin(time * 0.08) * 0.025);
      ctx.scale(1.1 - s * 0.16, 0.62 + s * 0.18);
      ctx.strokeStyle = "rgba(242, 235, 222, 0.32)";
      ctx.lineWidth = 1;
      for (let i = -8; i <= 8; i += 1) {
        ctx.beginPath();
        ctx.ellipse(i * w * 0.035, 0, w * 0.34, h * 0.18, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    renderMembrane(ctx, w, h, s, time) {
      const centerX = w * (this.mobile ? 0.55 : 0.66 - s * 0.14);
      const centerY = h * (0.48 + s * 0.04);
      const spread = (this.mobile ? w * 0.52 : w * 0.46) * (1 - s * 0.28);
      const compress = 1 - s * 0.55;
      const pointerX = this.pointer.active ? (this.pointer.x - 0.5) * w * 0.035 : 0;
      const pointerY = this.pointer.active ? (this.pointer.y - 0.5) * h * 0.04 : 0;

      ctx.save();
      ctx.translate(pointerX, pointerY);
      ctx.lineCap = "round";
      ctx.globalCompositeOperation = "lighter";

      this.strands.forEach((strand) => {
        const layer = strand.depth;
        const yBase = centerY + (layer - 0.5) * h * (this.mobile ? 0.82 : 0.96) * compress;
        const xStart = centerX - spread * (0.72 + layer * 0.2);
        const xEnd = centerX + spread * (0.84 - s * 0.18);
        const fold = Math.sin(layer * Math.PI * 2 + time * 0.14 + strand.phase) * h * (0.035 + strand.drift * 0.024);
        const convergence = (layer - 0.5) * h * s * -0.42;
        const alpha = 0.035 + layer * 0.07 + (strand.index % 19 === 0 ? 0.12 : 0);
        const bronze = 188 + Math.floor(layer * 38);
        const cool = 116 + Math.floor(strand.drift * 36);
        ctx.strokeStyle = strand.index % 17 === 0
          ? `rgba(${bronze}, 180, 126, ${Math.min(0.34, alpha + s * 0.09)})`
          : `rgba(${cool}, ${128 + Math.floor(layer * 44)}, ${124 + Math.floor(layer * 24)}, ${alpha})`;
        ctx.lineWidth = strand.index % 17 === 0 ? 1.35 : 0.72;
        ctx.beginPath();
        ctx.moveTo(xStart, yBase + fold * 0.24);
        ctx.bezierCurveTo(
          centerX - spread * 0.38,
          yBase - h * 0.17 * (layer - 0.48) + fold,
          centerX + spread * 0.1,
          yBase + convergence + fold * 0.62,
          xEnd,
          centerY + (layer - 0.5) * h * 0.22 + convergence * 0.35
        );
        ctx.stroke();
      });
      ctx.restore();
    }

    renderSamples(ctx, w, h, s, time) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      this.samples.forEach((sample) => {
        const drift = Math.sin(time * 0.17 + sample.phase);
        const pull = s * 0.22;
        const x = w * (0.42 + sample.x * 0.46 - pull * (sample.x - 0.52)) + drift * 7;
        const y = h * (0.17 + sample.y * 0.66 - pull * (sample.y - 0.52)) + Math.cos(time * 0.11 + sample.phase) * 5;
        const alpha = 0.05 + (sample.depth / 7) * 0.09 + s * 0.05;
        ctx.fillStyle = `rgba(241, 234, 220, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, sample.depth % 3 === 0 ? 1.35 : 0.8, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    renderForeground(ctx, w, h, s, time) {
      ctx.save();
      ctx.globalAlpha = 0.15 + s * 0.08;
      ctx.strokeStyle = "rgba(242, 235, 222, 0.28)";
      ctx.lineWidth = 1;
      ctx.translate(w * (0.2 + s * 0.08), h * (0.76 - s * 0.22));
      ctx.rotate(-0.32 + s * 0.18 + Math.sin(time * 0.05) * 0.018);
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-w * 0.14 + i * 32, i * 9);
        ctx.bezierCurveTo(w * 0.05, -h * 0.02 + i * 8, w * 0.26, h * 0.05 - i * 6, w * 0.48, -h * 0.02 + i * 3);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function startThoughtSpace() {
    if (thoughtStarted) return;
    const canvas = document.querySelector("[data-thought-space]");
    if (!canvas) return;
    thoughtStarted = true;
    const space = new ThoughtSpace(canvas);
    if (reducedMotion) {
      space.onScroll();
      space.drawStatic();
    } else {
      space.start();
    }
  }

  function startProjectMotion() {
    drawProjectSearchTree();
    if (reducedMotion || projectTimer) return;
    projectTimer = window.setInterval(() => {
      projectState += 1;
      drawProjectSearchTree();
    }, 16000);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && projectTimer) {
        window.clearInterval(projectTimer);
        projectTimer = null;
      } else if (!document.hidden && !projectTimer) {
        startProjectMotion();
      }
    });
  }

  startThoughtSpace();
  startProjectMotion();

  loadContent()
    .then(({ entries }) => {
      entries.filter((entry) => entry.type === "project" && entry.locale === locale).forEach((entry) => { projectNames[entry.slug] = entry.title; });
      if (pageType === "home") renderHome(entries);
      if (pageType === "writing") renderIndex(entries, "article");
      if (pageType === "notes") renderIndex(entries, "note");
      if (pageType === "projects") renderIndex(entries, "project");
      if (pageType === "about") renderAbout();
      if (pageType === "article") renderDetail(entries, "article");
      if (pageType === "note") renderDetail(entries, "note");
      if (pageType === "project") renderDetail(entries, "project");
      splitHeadline();
      startThoughtSpace();
      startProjectMotion();
    })
    .catch(() => {
      document.body.classList.add("data-error");
      setupNav();
      splitHeadline();
      startThoughtSpace();
      startProjectMotion();
    });
})();
