/* My Tefillah – demo app. No build step: plain JS, content from content/prayers.json. */
(() => {
  'use strict';

  // ---------- UI strings ----------
  const T = {
    he: {
      chooseTitle: 'ברוכים הבאים!', chooseSub: 'איך להציג את הסידור?',
      heOnly: 'עברית', heOnlySub: 'התפילות בעברית בלבד',
      heEn: 'עברית + English', heEnSub: 'עם תעתיק והסבר באנגלית',
      morning: 'הבוקר שלי', morningHint: 'מתעוררים ומתפללים יחד',
      siddur: 'הסידור שלי', siddurHint: 'כל התפילות',
      goodMorning: 'בוקר טוב!', goodDay: 'שלום!', goodEvening: 'ערב טוב!',
      found: 'מה גיליתי', back: 'חזרה', next: 'הלאה', finished: 'סיימתי!',
      listen: 'שומעים', soon: 'ההקלטה בקרוב', soonToast: 'ההקלטה של התפילה תגיע בקרוב',
      meaning: 'מה זה אומר?', draft: 'טיוטה לאישור',
      wakeAsk: 'הקש על השמש כדי להעיר את הבוקר', wakeDone: 'בוקר טוב! עכשיו אומרים מודה אני',
      washAsk: 'נוטלים ידיים: ימין, שמאל, שלוש פעמים', right: 'ימין', left: 'שמאל', rightFirst: 'קודם יד ימין',
      coinsAsk: 'הקש על המטבעות כדי לתת צדקה', coinsDone: 'כל הכבוד! נתת צדקה',
      coverAsk: 'מכסים את העיניים ביד ימין, ואומרים שמע', coverBtn: 'לכסות את העיניים',
      youFound: 'גילית את', morningStart: 'בוא נתחיל את הבוקר ביחד', start: 'מתחילים',
      morningEnd: 'הבוקר שלך מוכן!', home: 'הביתה', again: 'עוד פעם',
      settings: 'הגדרות להורים', holdGear: 'להורים: לחצו והחזיקו את גלגל השיניים',
      showEn: 'להציג תעתיק והסבר באנגלית', reset: 'לאפס את מה שגיליתי', resetDone: 'אופס',
      demoNote: 'גרסת דמו. ההקלטות הן זמניות.'
    },
    en: {
      chooseTitle: 'Welcome!', chooseSub: 'How should we show the siddur?',
      heOnly: 'עברית', heOnlySub: 'Prayers in Hebrew only',
      heEn: 'Hebrew + English', heEnSub: 'With transliteration and meaning',
      morning: 'My Morning', morningHint: 'Wake up and pray together',
      siddur: 'My Siddur', siddurHint: 'All the prayers',
      goodMorning: 'Good morning!', goodDay: 'Hello!', goodEvening: 'Good evening!',
      found: 'What I discovered', back: 'Back', next: 'Next', finished: 'I did it!',
      listen: 'Listen', soon: 'Recording soon', soonToast: 'The recording for this prayer is coming soon',
      meaning: 'What does it mean?', draft: 'draft for approval',
      wakeAsk: 'Tap the sun to wake up the morning', wakeDone: 'Good morning! Now we say Modeh Ani',
      washAsk: 'Wash: right, left, three times each', right: 'Right', left: 'Left', rightFirst: 'Right hand first',
      coinsAsk: 'Tap the coins to give tzedakah', coinsDone: 'Well done! You gave tzedakah',
      coverAsk: 'Cover your eyes with your right hand and say Shema', coverBtn: 'Cover my eyes',
      youFound: 'You discovered', morningStart: "Let's start the morning together", start: "Let's go",
      morningEnd: 'Your morning is ready!', home: 'Home', again: 'Again',
      settings: 'Parent settings', holdGear: 'Parents: press and hold the gear',
      showEn: 'Show transliteration and English', reset: 'Reset discoveries', resetDone: 'Reset',
      demoNote: 'Demo version. Recordings are temporary.'
    }
  };

  // ---------- storage (best effort) ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('mt.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('mt.' + k, JSON.stringify(v)); } catch { /* private mode */ } }
  };

  const app = document.getElementById('app');
  let DATA = null;
  let lang = store.get('lang', null);          // 'he' | 'en' | null (first run)
  let found = new Set(store.get('found', []));
  let currentAudio = null;
  const audioOK = {};                           // src -> true/false

  const t = k => (T[lang || 'he'][k]);
  const L = obj => obj ? (obj[lang] || obj.he) : '';

  // ---------- helpers ----------
  function el(tag, attrs = {}, ...kids) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (k === 'text') n.textContent = v;
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null) n.append(kid.nodeType ? kid : document.createTextNode(kid));
    return n;
  }
  function show(...nodes) { app.replaceChildren(...nodes.flat().filter(n => n != null)); }
  function toast(msg) {
    const n = document.getElementById('toast');
    n.textContent = msg; n.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => { n.hidden = true; }, 2600);
  }
  function stopAudio() { if (currentAudio) { currentAudio.pause(); currentAudio = null; } }
  function applyLang() {
    const l = lang || 'he';
    document.documentElement.lang = l;
    document.documentElement.dir = l === 'he' ? 'rtl' : 'ltr';
    document.body.classList.toggle('lang-en', l === 'en');
  }
  function hebDate() {
    try { return new Intl.DateTimeFormat('he-u-ca-hebrew', { day: 'numeric', month: 'long' }).format(new Date()); }
    catch { return ''; }
  }
  function greeting() {
    const h = new Date().getHours();
    return h < 12 ? t('goodMorning') : h < 18 ? t('goodDay') : t('goodEvening');
  }
  function confetti() {
    const box = el('div', { class: 'confetti', 'aria-hidden': 'true' });
    const colors = ['#eda62a', '#e45a47', '#11939f', '#ffc660', '#eaaada', '#a0ddf9'];
    for (let i = 0; i < 40; i++) {
      const c = el('i');
      c.style.left = Math.random() * 100 + 'vw';
      c.style.background = colors[i % colors.length];
      c.style.animationDelay = (Math.random() * .6) + 's';
      box.append(c);
    }
    document.body.append(box);
    setTimeout(() => box.remove(), 2600);
  }
  function markFound(id) { found.add(id); store.set('found', [...found]); }
  const prayer = id => DATA.prayers.find(p => p.id === id);

  async function checkAudio(src) {
    if (src in audioOK) return audioOK[src];
    try { const r = await fetch(src, { method: 'HEAD' }); audioOK[src] = r.ok; }
    catch { audioOK[src] = false; }
    return audioOK[src];
  }

  // ---------- topbar ----------
  function topbar(backTo) {
    const left = backTo
      ? el('button', { class: 'icon-btn', 'aria-label': t('back'), onclick: () => go(backTo) }, lang === 'en' ? '←' : '→')
      : gearButton();
    return el('div', { class: 'topbar' },
      left,
      el('div', { class: 'logo', 'aria-label': 'My Tefillah' }, el('span', { class: 'my' }, 'My '), el('span', { class: 'tef' }, 'Tefillah')),
      el('div', { class: 'hdate' }, hebDate()));
  }
  function gearButton() {
    // Parent gate: press and hold 1.2s.
    let timer = null;
    const start = e => { e.preventDefault(); timer = setTimeout(() => go('#/settings'), 1200); };
    const cancel = () => { if (timer) { clearTimeout(timer); timer = null; } };
    return el('button', {
      class: 'icon-btn', 'aria-label': t('settings'), title: t('holdGear'),
      onpointerdown: start, onpointerup: cancel, onpointerleave: cancel,
      onclick: () => { if (!timer) toast(t('holdGear')); }
    }, '⚙');
  }

  // ---------- screens ----------
  function screenLang() {
    lang = null; applyLang();
    show(
      el('div', { class: 'topbar' }, el('span'), el('div', { class: 'logo' }, el('span', { class: 'my' }, 'My '), el('span', { class: 'tef' }, 'Tefillah')), el('span')),
      el('h1', { style: 'text-align:center' }, 'ברוכים הבאים · Welcome'),
      el('img', { src: 'assets/img/kids-singing.webp', alt: '', style: 'display:block;margin:0 auto;width:min(300px,70%)' }),
      el('div', { class: 'lang-choices' },
        el('button', { class: 'choice', onclick: () => chooseLang('he') }, 'עברית', el('small', {}, 'התפילות בעברית בלבד')),
        el('button', { class: 'choice', onclick: () => chooseLang('en') }, 'עברית + English', el('small', {}, 'Hebrew with transliteration and English')))
    );
  }
  function chooseLang(l) { lang = l; store.set('lang', l); applyLang(); go('#/'); }

  function screenHome() {
    const stickers = DATA.prayers.map(p =>
      el('div', { class: 'sticker' + (found.has(p.id) ? '' : ' off') },
        el('img', { src: p.character.img, alt: '' }), el('div', {}, L(p.title))));
    show(
      topbar(null),
      el('h1', {}, greeting()),
      el('div', { class: 'doors' },
        el('button', { class: 'door morning', onclick: () => go('#/morning') },
          el('img', { src: 'assets/img/modeh-ani-boy.webp', alt: '' }),
          el('span', { class: 'label' }, t('morning')), el('span', { class: 'hint' }, t('morningHint'))),
        el('button', { class: 'door siddur', onclick: () => go('#/siddur') },
          el('img', { src: 'assets/img/kids-singing.webp', alt: '' }),
          el('span', { class: 'label' }, t('siddur')), el('span', { class: 'hint' }, t('siddurHint')))),
      el('section', { class: 'found' }, el('h3', {}, t('found')), el('div', { class: 'stickers' }, stickers)),
      el('p', { class: 'sub', style: 'text-align:center;margin-top:18px;font-size:14px' }, t('demoNote'))
    );
  }

  function screenSiddur() {
    const cards = [...DATA.prayers].sort((a, b) => a.order - b.order).map(p =>
      el('button', { class: 'pcard', onclick: () => go('#/prayer/' + p.id) },
        el('img', { src: p.character.img, alt: L(p.character.alt) }),
        el('span', { class: 't' }, p.title.he),
        lang === 'en' ? el('span', { class: 'w' }, p.title.en) : null,
        el('span', { class: 'w' }, L(p.when))));
    show(topbar('#/'), el('h1', {}, t('siddur')), el('div', { class: 'grid' }, cards));
  }

  // A prayer is three steps: listen -> do -> discovered.
  function prayerFlow(p, { onDone, backTo, header }) {
    let step = 0;
    const render = () => {
      stopAudio();
      const dots = el('div', { class: 'steps', 'aria-hidden': 'true' }, [0, 1, 2].map(i => el('span', { class: i === step ? 'on' : '' })));
      const nextBtn = el('button', { class: 'btn' + (step === 2 ? ' done' : ''), onclick: () => { if (step < 2) { step++; render(); } else onDone(); } }, t('next'));
      if (step === 1) nextBtn.disabled = true;
      const body = step === 0 ? stepListen(p) : step === 1 ? stepDo(p, () => { nextBtn.disabled = false; }) : stepFound(p);
      const nav = el('div', { class: 'nav' },
        step > 0 ? el('button', { class: 'btn secondary', onclick: () => { step--; render(); } }, t('back')) : null,
        nextBtn);
      show(topbar(backTo), header ? header() : null, dots, body, nav);
      if (step === 2) { markFound(p.id); confetti(); }
    };
    render();
  }

  function stepListen(p) {
    const textBox = p.text_he ? el('div', { class: 'ptext', lang: 'he' }) : null;
    if (textBox) wordsInto(textBox, p.text_he);
    const playBtn = el('button', { class: 'play' }, '🔊 ', t('listen'));
    checkAudio(p.audio).then(ok => {
      if (!ok) { playBtn.classList.add('soon'); playBtn.lastChild.textContent = t('soon'); }
    });
    playBtn.addEventListener('click', async () => {
      if (!(await checkAudio(p.audio))) return toast(t('soonToast'));
      playPrayer(p, textBox);
    });
    return el('section', { class: 'stage' },
      el('img', { class: 'hero', src: p.character.img, alt: L(p.character.alt) }),
      el('h1', { class: 'ptitle', lang: 'he' }, p.title.he),
      el('p', { class: 'pwhen' }, L(p.when)),
      p.instruction ? el('p', { class: 'pwhen', style: 'font-weight:600' }, L(p.instruction)) : null,
      textBox,
      lang === 'en' && p.translit ? el('p', { class: 'ptranslit', lang: 'en' }, p.translit) : null,
      lang === 'en' && p.song_en ? el('p', { class: 'psong', lang: 'en' }, p.song_en) : null,
      playBtn,
      el('div', { class: 'meaning' }, el('strong', {}, t('meaning') + ' '), L(p.meaning),
        p.meaning.draft ? el('span', { class: 'draft' }, t('draft')) : null)
    );
  }

  // Split Hebrew text into word spans so recordings with timings can highlight them.
  function wordsInto(box, text) {
    text.split('\n').forEach((line, li) => {
      if (li) box.append(el('br'));
      line.split(' ').forEach((w, wi) => { if (wi) box.append(' '); box.append(el('span', { class: 'w' }, w)); });
    });
  }
  function playPrayer(p, textBox) {
    stopAudio();
    const a = new Audio(p.audio);
    currentAudio = a;
    const spans = textBox ? [...textBox.querySelectorAll('.w')] : [];
    if (p.timings && spans.length) {
      a.addEventListener('timeupdate', () => {
        let idx = -1;
        p.timings.forEach((s, i) => { if (a.currentTime >= s) idx = i; });
        spans.forEach((s, i) => s.classList.toggle('on', i === idx));
      });
      a.addEventListener('ended', () => spans.forEach(s => s.classList.remove('on')));
    }
    a.play().catch(() => toast(t('soonToast')));
  }

  function stepDo(p, done) {
    const acts = { wake: actWake, wash: actWash, coins: actCoins, cover: actCover };
    return el('section', { class: 'stage activity' }, (acts[p.activity] || (() => { done(); return null; }))(p, done));
  }

  function actWake(p, done) {
    const night = el('div', { class: 'night' });
    const msg = el('p', { class: 'ask' }, t('wakeAsk'));
    const sun = el('button', { class: 'sun', 'aria-label': t('wakeAsk'), onclick: () => {
      night.classList.add('gone'); msg.textContent = t('wakeDone'); done();
    } }, '☀️');
    night.append(sun);
    return el('div', {}, msg, el('div', { class: 'wake-wrap' }, el('img', { src: 'assets/img/modeh-ani-boy.webp', alt: L(p.character.alt) }), night));
  }

  function actWash(p, done) {
    const order = ['R', 'L', 'R', 'L', 'R', 'L'];
    let i = 0;
    const cup = el('div', { class: 'cup', 'aria-hidden': 'true' }, '🫗');
    const counter = el('div', { class: 'counter', 'aria-hidden': 'true' }, order.map(s => el('span', {}, s === 'R' ? '👉' : '👈')));
    const mk = (side, label, emoji) => el('button', { class: 'hand', 'data-side': side, onclick: e => tap(side, e.currentTarget) }, emoji, el('small', {}, label));
    const left = mk('L', t('left'), '🤚');
    const right = mk('R', t('right'), '✋');
    const refresh = () => {
      right.classList.toggle('next', order[i] === 'R');
      left.classList.toggle('next', order[i] === 'L');
    };
    function tap(side, btn) {
      if (i >= order.length) return;
      if (side !== order[i]) { btn.classList.remove('wrong'); void btn.offsetWidth; btn.classList.add('wrong'); if (i === 0) toast(t('rightFirst')); return; }
      cup.className = 'cup ' + (side === 'R' ? 'pour-right' : 'pour-left');
      setTimeout(() => { cup.className = 'cup'; }, 350);
      counter.children[i].classList.add('on');
      i++;
      refresh();
      if (i === order.length) { right.classList.remove('next'); left.classList.remove('next'); done(); }
    }
    refresh();
    // Left button sits on the left, right button on the right, whatever the page direction.
    return el('div', {}, el('p', { class: 'ask' }, t('washAsk')), cup, el('div', { class: 'hands' }, left, right), counter,
      el('img', { src: 'assets/img/netilat-boy.webp', alt: '', style: 'width:120px;margin-top:8px' }));
  }

  function actCoins(p, done) {
    let given = 0;
    const box = el('div', { class: 'box', 'aria-live': 'polite' }, '0');
    const msg = el('p', { class: 'ask' }, t('coinsAsk'));
    const coins = [1, 2, 3].map(() => el('button', { class: 'coin', 'aria-label': 'coin', onclick: e => {
      const c = e.currentTarget; if (c.disabled) return; c.disabled = true; c.classList.add('fly');
      setTimeout(() => {
        given++; box.textContent = String(given); box.classList.remove('bump'); void box.offsetWidth; box.classList.add('bump');
        if (given === 3) { msg.textContent = t('coinsDone'); done(); }
      }, 550);
    } }, '¢'));
    return el('div', {}, msg, el('div', { class: 'coins' }, coins), box,
      el('img', { src: p.character.img, alt: '', style: 'width:150px;margin-top:10px' }));
  }

  function actCover(p, done) {
    const run = async () => {
      const lines = (p.text_he || '').split('\n');
      const overlay = el('div', { class: 'eyes-closed', role: 'dialog', 'aria-label': p.title.he },
        el('div', {}, el('div', { style: 'font-size:64px' }, '🙈'),
          el('div', { class: 'big', lang: 'he' }, lines[0] || ''),
          el('div', { class: 'dots' }, [0, 1, 2, 3, 4, 5].map(() => el('span')))));
      document.body.append(overlay);
      const dots = overlay.querySelectorAll('.dots span');
      let n = 0;
      if (await checkAudio(p.audio)) playPrayer(p, null);
      const timer = setInterval(() => {
        if (n < dots.length) dots[n].classList.add('on');
        n++;
        if (n > dots.length) { clearInterval(timer); overlay.remove(); stopAudio(); done(); btn.textContent = '👀'; }
      }, 900);
    };
    const btn = el('button', { class: 'cover-btn', 'aria-label': t('coverBtn'), onclick: run }, '🙈');
    return el('div', {}, el('p', { class: 'ask' }, t('coverAsk')), btn,
      el('div', { style: 'display:flex;justify-content:center;gap:10px;margin-top:12px' },
        el('img', { src: p.character.img, alt: '', style: 'width:130px' }),
        p.character.img2 ? el('img', { src: p.character.img2, alt: '', style: 'width:130px' }) : null));
  }

  function stepFound(p) {
    return el('section', { class: 'stage celebrate' },
      el('img', { src: p.character.img, alt: '' }),
      el('div', { class: 'big' }, t('youFound') + ' ', el('span', { lang: 'he' }, p.title.he), '!'));
  }

  function screenPrayer(id) {
    const p = prayer(id);
    if (!p) return go('#/siddur');
    prayerFlow(p, { backTo: '#/siddur', onDone: () => go('#/siddur') });
  }

  function screenMorning() {
    const list = [...DATA.prayers].sort((a, b) => a.order - b.order);
    let idx = -1;
    const path = () => el('div', { class: 'path', 'aria-hidden': 'true' }, list.flatMap((p, i) => [
      i ? el('span', { class: 'line' }) : null,
      el('div', { class: 'stop' + (i < idx ? ' done' : i === idx ? ' now' : '') }, el('img', { src: p.character.img, alt: '' }))]));
    const intro = () => show(topbar('#/'), path(),
      el('section', { class: 'stage celebrate' },
        el('img', { src: 'assets/img/girl-wave.webp', alt: '' }),
        el('div', { class: 'big' }, t('goodMorning')),
        el('p', { class: 'sub' }, t('morningStart'))),
      el('div', { class: 'nav' }, el('button', { class: 'btn', onclick: nextPrayer }, t('start'))));
    const end = () => {
      confetti();
      show(topbar('#/'), path(),
        el('section', { class: 'stage celebrate' }, el('img', { src: 'assets/img/kids-row.webp', alt: '' }), el('div', { class: 'big' }, t('morningEnd'))),
        el('div', { class: 'nav' },
          el('button', { class: 'btn secondary', onclick: () => go('#/') }, t('home')),
          el('button', { class: 'btn', onclick: () => { idx = -1; intro(); } }, t('again'))));
    };
    function nextPrayer() {
      idx++;
      if (idx >= list.length) return end();
      prayerFlow(list[idx], { backTo: '#/', header: path, onDone: nextPrayer });
    }
    intro();
  }

  function screenSettings() {
    const en = el('input', { type: 'checkbox', checked: lang === 'en', onchange: e => { lang = e.target.checked ? 'en' : 'he'; store.set('lang', lang); applyLang(); screenSettings(); } });
    show(topbar('#/'), el('h1', {}, t('settings')),
      el('div', { class: 'settings' },
        el('label', {}, en, t('showEn')),
        el('button', { class: 'btn secondary', onclick: () => { found = new Set(); store.set('found', []); toast(t('resetDone')); } }, t('reset'))));
  }

  // ---------- router ----------
  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
  function route() {
    stopAudio();
    window.scrollTo(0, 0);
    document.querySelectorAll('.eyes-closed').forEach(n => n.remove());
    if (!lang) return screenLang();
    applyLang();
    const h = location.hash || '#/';
    if (h.startsWith('#/prayer/')) return screenPrayer(decodeURIComponent(h.slice(9)));
    if (h === '#/morning') return screenMorning();
    if (h === '#/siddur') return screenSiddur();
    if (h === '#/settings') return screenSettings();
    return screenHome();
  }

  fetch('content/prayers.json')
    .then(r => r.json())
    .then(d => { DATA = d; window.addEventListener('hashchange', route); route(); })
    .catch(() => { app.textContent = 'Could not load content.'; });
})();
