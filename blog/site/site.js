/* Let's Optimize Something: site davranışları (bağımlılık yok; KaTeX ve highlight.js varsa kullanır) */
{
  const root = document.documentElement;
  const T = (tr, en) => root.lang === 'en' ? en : tr;

  /* Tema: kayıtlı tercih > sistem tercihi. Düğme: [data-theme-toggle] */
  const store = {
    get(k){ try { return localStorage.getItem(k) } catch(e){ return null } },
    set(k,v){ try { localStorage.setItem(k,v) } catch(e){} }
  };
  const saved = store.get('los-theme');
  if (saved) root.dataset.theme = saved;
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const paintToggle = () => document.querySelectorAll('[data-theme-toggle]').forEach(b => {
    b.textContent = isDark() ? '☀' : '☾';
    b.setAttribute('aria-label', isDark() ? T('Açık tema','Light theme') : T('Koyu tema','Dark theme'));
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-theme-toggle]');
    if (!b) return;
    root.dataset.theme = isDark() ? 'light' : 'dark';
    store.set('los-theme', root.dataset.theme);
    paintToggle();
  });
  paintToggle();

  /* Matematik: $...$, $$...$$, \(...\), \[...\] */
  const renderMath = el => {
    if (!window.renderMathInElement) return;
    renderMathInElement(el, {
      delimiters: [
        {left:'$$', right:'$$', display:true},
        {left:'\\[', right:'\\]', display:true},
        {left:'$', right:'$', display:false},
        {left:'\\(', right:'\\)', display:false}
      ],
      throwOnError: false
    });
  };

  /* Kod: vurgulama + Kopyala düğmesi. Beklenen yapı: <div class="code" data-lang="python"><pre><code>..</code></pre></div>
     Düz <pre><code> blokları da otomatik sarılır. */
  const wrapCode = el => {
    el.querySelectorAll('pre > code').forEach(c => {
      const pre = c.parentElement;
      if (!pre.parentElement.classList.contains('code')) {
        const w = document.createElement('div');
        w.className = 'code';
        const m = (c.className.match(/language-(\w+)/) || [])[1];
        if (m) w.dataset.lang = m;
        pre.replaceWith(w); w.append(pre);
      }
      const box = pre.parentElement;
      if (window.hljs && !c.dataset.highlighted) hljs.highlightElement(c);
      if (box.querySelector('.bar')) return;
      const bar = document.createElement('div');
      bar.className = 'bar';
      const lang = document.createElement('span');
      lang.className = 'lg'; lang.textContent = box.dataset.lang || T('kod','code');
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'cpy'; btn.textContent = T('Kopyala','Copy');
      btn.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(c.innerText); btn.textContent = T('Kopyalandı','Copied'); }
        catch(e){ btn.textContent = T('Kopyalanamadı','Could not copy'); }
        setTimeout(() => btn.textContent = T('Kopyala','Copy'), 1600);
      });
      bar.append(lang, btn); box.prepend(bar);
    });
  };

  /* İçindekiler: .prose içindeki h2'lerden, [data-toc] listesine */
  const buildToc = el => {
    const list = document.querySelector('[data-toc]');
    if (!list) return;
    const hs = [...el.querySelectorAll('h2')].filter(h => h.offsetParent !== null);
    hs.forEach((h,i) => { if (!h.id) h.id = root.lang + '-b' + (i+1); });
    list.innerHTML = '';
    hs.forEach(h => {
      const li = document.createElement('li'), a = document.createElement('a');
      a.href = '#' + h.id; a.textContent = h.textContent; li.append(a); list.append(li);
    });
    const links = [...list.querySelectorAll('a')];
    const spy = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) links.forEach(a => a.classList.toggle('on', a.hash === '#' + en.target.id));
    }), {rootMargin:'-20% 0px -70% 0px'});
    hs.forEach(h => spy.observe(h));
  };

  /* Okuma ilerlemesi: [data-progress] */
  const bar = document.querySelector('[data-progress]');
  const onScroll = () => {
    if (!bar) return;
    const art = document.querySelector('.prose');
    if (!art || !art.offsetParent) { bar.style.width = 0; return; }
    const r = art.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
    bar.style.width = (p * 100).toFixed(1) + '%';
  };
  addEventListener('scroll', onScroll, {passive:true});

  window.LOS = {
    enhance(el = document){
      el.querySelectorAll('.prose').forEach(p => { renderMath(p); wrapCode(p); buildToc(p); });
      onScroll();
    },
    paintToggle,
    relabel(){
      paintToggle();
      document.querySelectorAll('.code .bar').forEach(b => {
        const lg = b.querySelector('.lg'), cp = b.querySelector('.cpy');
        if (lg && !b.parentElement.dataset.lang) lg.textContent = T('kod','code');
        if (cp) cp.textContent = T('Kopyala','Copy');
      });
    }
  };
  const go = () => window.LOS.enhance();
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', go) : go();
}

/* v2: denklem kopyalama, şekil büyütme, kart ışığı, kalan süre, arama (⌘K ya da /) */
{
  const $ = (s, el = document) => el.querySelector(s);
  const T = (tr, en) => document.documentElement.lang === 'en' ? en : tr;
  const pick = v => (v && typeof v === 'object') ? (v[document.documentElement.lang] || v.tr) : v;
  const make = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; };
  const copy = async (text, btn, ok = T('Kopyalandı','Copied')) => {
    const was = btn.textContent;
    try { await navigator.clipboard.writeText(text); btn.textContent = ok; } catch(e){ btn.textContent = T('Kopyalanamadı','Could not copy'); }
    setTimeout(() => btn.textContent = was, 1500);
  };

  /* Denklem: KaTeX'in sakladığı LaTeX kaynağını kopyalar */
  const eqCopy = el => el.querySelectorAll('.eq').forEach(eq => {
    if ($('.cp', eq)) return;
    const tex = $('annotation[encoding="application/x-tex"]', eq);
    if (!tex) return;
    const b = make('button', 'cp', 'LaTeX');
    b.type = 'button'; b.setAttribute('aria-label', T('Denklemin LaTeX kaynağını kopyala','Copy the LaTeX source of this equation'));
    b.addEventListener('click', () => copy(tex.textContent.trim(), b));
    eq.append(b);
  });

  /* Şekil büyütme: figure içindeki svg/img'e tıklayınca */
  let zoom;
  const zoomInit = el => el.querySelectorAll('.prose figure').forEach(f => {
    const pic = f.querySelector('svg,img');
    if (!pic || pic.classList.contains('zoomable')) return;
    pic.classList.add('zoomable'); pic.setAttribute('tabindex', '0');
    const open = () => {
      if (!zoom) {
        zoom = make('dialog', 'zoom');
        zoom.innerHTML = '<div class="box"><button class="dlg-close" type="button"></button><div class="pic"></div><p class="cap"></p></div>';
        zoom.addEventListener('click', e => { if (e.target === zoom || e.target.closest('.dlg-close')) zoom.close(); });
        document.body.append(zoom);
      }
      $('.dlg-close', zoom).textContent = T('Kapat','Close');
      const holder = $('.pic', zoom); holder.innerHTML = '';
      holder.append(pic.cloneNode(true));
      $('.cap', zoom).textContent = (f.querySelector('figcaption') || {}).textContent || '';
      zoom.showModal();
    };
    pic.addEventListener('click', open);
    pic.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });

  /* Kart ışığı: imleç konumu --mx/--my */
  document.addEventListener('pointermove', e => {
    const c = e.target.closest && e.target.closest('.flag');
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, {passive:true});

  /* Kalan okuma süresi: <article class="prose" data-minutes="8"> ve [data-left] */
  const left = () => {
    const out = $('[data-left]'), art = $('.prose[data-minutes]');
    if (!out || !art || !art.offsetParent) return;
    const r = art.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
    const m = Math.ceil(+art.dataset.minutes * (1 - p));
    out.textContent = m > 0 ? T(`≈ ${m} dk kaldı`, `≈ ${m} min left`) : T('Bitti','Done');
  };
  addEventListener('scroll', left, {passive:true});

  /* Arama: window.LOS_INDEX = [{t:{tr,en}, u:{tr,en}, k:{tr,en}, s:'arama metni'}]; her alan düz metin de olabilir */
  let k, list, input, items = [], sel = 0;
  const norm = s => (s || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '');
  const draw = () => {
    const q = norm(input.value).split(/\s+/).filter(Boolean);
    items = (window.LOS_INDEX || []).map(x => ({t:pick(x.t), u:pick(x.u), k:pick(x.k), s:pick(x.s)})).filter(x => q.every(w => norm(x.t + ' ' + (x.s || '') + ' ' + x.k).includes(w))).slice(0, 8);
    sel = Math.min(sel, Math.max(0, items.length - 1));
    list.innerHTML = '';
    if (!items.length) { list.append(make('li', 'empty', T('Sonuç yok','No results'))); return; }
    items.forEach((x, i) => {
      const li = make('li'), a = make('a');
      a.href = x.u; a.setAttribute('aria-selected', i === sel);
      a.append(make('b', '', x.t), make('span', '', x.k));
      a.addEventListener('click', () => k.close());
      li.append(a); list.append(li);
    });
  };
  const openK = () => {
    if (!k) {
      k = make('dialog', 'k');
      k.innerHTML = '<div class="box"><input id="los-q" type="search" autocomplete="off"><ul role="listbox"></ul></div>';
      document.body.append(k);
      input = $('input', k); list = $('ul', k);
      input.addEventListener('input', () => { sel = 0; draw(); });
      k.addEventListener('click', e => { if (e.target === k) k.close(); });
      k.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % Math.max(1, items.length); draw(); }
        if (e.key === 'Enter' && items[sel]) { e.preventDefault(); location.href = items[sel].u; k.close(); }
      });
    }
    input.placeholder = T('Yazı, proje ya da konu ara','Search posts, projects or topics');
    input.setAttribute('aria-label', T('Ara','Search'));
    input.value = ''; sel = 0; draw(); k.showModal(); input.focus();
  };
  document.addEventListener('click', e => { if (e.target.closest('[data-search]')) openK(); });
  document.addEventListener('keydown', e => {
    const typing = /input|textarea|select/i.test(document.activeElement.tagName);
    if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); openK(); }
  });

  const base = window.LOS.enhance;
  window.LOS.enhance = (el = document) => { base(el); eqCopy(el); zoomInit(el); left(); };
  const baseRelabel = window.LOS.relabel;
  window.LOS.relabel = () => { baseRelabel(); document.querySelectorAll('.eq .cp').forEach(b => b.setAttribute('aria-label', T('Denklemin LaTeX kaynağını kopyala','Copy the LaTeX source of this equation'))); left(); };
  const go = () => { eqCopy(document); zoomInit(document); left(); };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', go) : go();
}
