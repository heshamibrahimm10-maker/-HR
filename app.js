{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'mgcv.v1';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
const hot = window.claude?.hot;
if (hot?.data) saved = Object.assign(saved, hot.data);

const S = {
  lang: saved.lang || 'en',
  tab: saved.tab || 'cv', cvSrc: 'upload', liSrc: saved.cv ? 'cv' : 'upload', view: 'preview',
  cv: saved.cv || null, li: saved.li || null, rv: saved.rv || null, rvSrc: 'upload', rvFile: null, rvSource: null, mode: saved.mode || 'rewrite', pal: 'navy', logo: 'b', liSel: 'headline', cvFile: null, liFile: null, scratch: !!saved.scratch, chat: saved.chat || []
};
const T = k => I18N[S.lang][k];
function persist() {
  const d = { logo2: S.logo, pal: S.pal, lang: S.lang, tab: S.tab, cv: S.cv, li: S.li, rv: S.rv, mode: S.mode, scratch: S.scratch, chat: S.chat };
  try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
}
hot?.snapshot?.(() => ({ logo2: S.logo, pal: S.pal, lang: S.lang, tab: S.tab, cv: S.cv, li: S.li, rv: S.rv, mode: S.mode, scratch: S.scratch, chat: S.chat }));

function toast(msg) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => t.hidden = true, 2200); }
async function copy(text, btn) {
  try { await navigator.clipboard.writeText(text); }
  catch (e) { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (_) {} ta.remove(); }
  if (btn) { const o = btn.textContent; btn.textContent = T('copied'); setTimeout(() => btn.textContent = o, 1500); } else toast(T('copied'));
}

/* ---------- language ---------- */
function fillLangSelect(sel, other) {
  const v = sel.value;
  sel.innerHTML = CV_LANGS.map(([en, nat]) => `<option value="${en}">${nat}${nat !== en ? ' · ' + en : ''}</option>`).join('') + `<option value="__other">${esc(T('other'))}</option>`;
  sel.value = v || 'English';
  other.placeholder = T('otherPh');
  sel.onchange = () => { other.hidden = sel.value !== '__other'; if (!other.hidden) other.focus(); };
}
function applyLang() {
  document.documentElement.lang = S.lang;
  document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach(el => { const v = T(el.dataset.t); if (typeof v === 'string') el.textContent = v; });
  $('langBtn').textContent = T('langBtn');
  $('cvPaste').placeholder = T('pasteHint'); $('liPaste').placeholder = T('pasteLiHint');
  $('cvTarget').placeholder = T('targetPh'); $('liTarget').placeholder = T('targetPh'); $('rvTarget').placeholder = T('targetPh'); $('rvPaste').placeholder = T('pasteHint');
  fillLangSelect($('cvLang'), $('cvLangOther')); fillLangSelect($('liLang'), $('liLangOther'));
  if (S.cvFile) $('cvFileName').textContent = S.cvFile.name;
  if (S.liFile) $('liFileName').textContent = S.liFile.name;
  if (S.rvFile) $('rvFileName').textContent = S.rvFile.name;
  renderShare();
  renderLogos();
  if (S.view === 'edit' && S.cv) buildEditor();
  if (S.cv) renderChat();
  if (S.li) renderLi();
  if (S.rv) renderRv();
}
$('langBtn').onclick = () => { S.lang = S.lang === 'ar' ? 'en' : 'ar'; applyLang(); persist(); };

/* ---------- logo options (preview only) ---------- */
const LOGOS = {
  a: '<g transform="translate(-6 -4) scale(1.12)"><circle cx="40" cy="50" r="19" fill="none" stroke="#2F6FE4" stroke-width="13"/><path d="M27.5 40a16 16 0 0 1 12-8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/><rect x="34" y="66" width="13" height="42" rx="6.5" fill="#16181D"/><rect x="44" y="84" width="16" height="9" rx="3" fill="#16181D"/><rect x="44" y="97" width="11" height="9" rx="3" fill="#16181D"/><rect x="37" y="70" width="3.5" height="30" rx="1.75" fill="#fff" opacity=".25"/></g><text x="106" y="33" text-anchor="end" class="hr">HR</text><text x="106" y="45" text-anchor="end" class="sub">من جوّه</text>',
  b: '<g transform="translate(-6 -4) scale(1.12)"><path d="M31 64V48a17 17 0 0 1 34 0v16" fill="none" stroke="#C9A66B" stroke-width="11" stroke-linecap="round"/><path d="M35 46a13 13 0 0 1 8-10" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".7"/><rect x="18" y="60" width="60" height="48" rx="13" fill="#16181D"/><rect x="24" y="66" width="6" height="34" rx="3" fill="#fff" opacity=".18"/><circle cx="48" cy="80" r="7.5" fill="#C9A66B"/><path d="M44.5 82h7l2 14h-11z" fill="#C9A66B"/></g><text x="106" y="33" text-anchor="end" class="hr">HR</text><text x="106" y="45" text-anchor="end" class="sub">من جوّه</text>',
  c: '<g transform="translate(-6 -4) scale(1.12)"><circle cx="44" cy="62" r="25" fill="#0FA3A3" opacity=".14"/><circle cx="44" cy="62" r="25" fill="none" stroke="#0FA3A3" stroke-width="12"/><path d="M30 52a17 17 0 0 1 12-9" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" opacity=".8"/><path d="M63 81l20 20" stroke="#16181D" stroke-width="15" stroke-linecap="round"/><path d="M66 84l6 6" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".3"/></g><text x="106" y="33" text-anchor="end" class="hr">HR</text><text x="106" y="45" text-anchor="end" class="sub">من جوّه</text>'
};
const logoSvg = k => `<svg class="mk" viewBox="0 0 120 120" aria-hidden="true">${LOGOS[k]}</svg>`;
function setLogo(k) {
  S.logo = LOGOS[k] ? k : 'b';
  $('brandTile').innerHTML = logoSvg(S.logo);
  document.querySelectorAll('#lopts button').forEach(b => b.classList.toggle('on', b.dataset.logo === S.logo));
  persist();
}
function renderLogos() {
  if (!$('lopts')) { setLogo(S.logo); return; }
  $('lopts').innerHTML = ['a', 'b', 'c'].map((k, i) => `<button type="button" data-logo="${k}"><span class="tile big">${logoSvg(k)}</span><span class="lname2"><b dir="auto">${esc(T('logoNames')[i].split(': ')[0])}</b><small>${esc(T('logoNames')[i].split(': ')[1] || '')}</small></span><span class="lk2"><span class="tile">${logoSvg(k)}</span><span class="wmk" dir="rtl"><b>من جوّه ال <i>HR</i></b><small dir="ltr">by HR Mastermind</small></span></span></button>`).join('');
  setLogo(S.logo);
}
$('lopts')?.addEventListener('click', e => { const b = e.target.closest('[data-logo]'); if (b) setLogo(b.dataset.logo); });

/* ---------- colours ---------- */
function setPal(p) {
  S.pal = ['navy', 'emerald', 'sky'].includes(p) ? p : 'navy';
  document.documentElement.dataset.pal = S.pal;
  document.querySelectorAll('#pals button').forEach(b => { b.classList.toggle('on', b.dataset.pal === S.pal); b.setAttribute('aria-pressed', b.dataset.pal === S.pal); });
  persist();
}
document.querySelectorAll('#pals button').forEach(b => b.onclick = () => setPal(b.dataset.pal));

/* ---------- tabs ---------- */
function setTab(t) {
  S.tab = t;
  for (const [k, id] of [['cv', 'Cv'], ['rv', 'Rv'], ['li', 'Li']]) { $('tab' + id).setAttribute('aria-selected', t === k); $('p' + id).hidden = t !== k; }
  if (t === 'li') setLiSrc(S.cv ? (S.liSrc === 'upload' && !S.liFile ? 'cv' : S.liSrc) : (S.liSrc === 'cv' ? 'upload' : S.liSrc));
  persist();
}
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => setTab(b.dataset.tab));
document.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', () => setTab(a.dataset.go)));

/* ---------- sources ---------- */
function setSrc(prefix, src) {
  document.querySelectorAll(`#${prefix}Src button`).forEach(b => b.classList.toggle('on', b.dataset.src === src));
  $(prefix + 'Drop').hidden = src !== 'upload';
  $(prefix + 'Paste').hidden = src !== 'paste';
}
function setCvSrc(src) {
  if (src === 'scratch') { startScratch(); return; }
  S.cvSrc = src; setSrc('cv', src);
}
function setLiSrc(src) {
  S.liSrc = src; setSrc('li', src);
  document.querySelector('#liSrc [data-src=cv]').disabled = !S.cv;
}
document.querySelectorAll('#cvSrc button').forEach(b => b.onclick = () => setCvSrc(b.dataset.src));
document.querySelectorAll('#liSrc button').forEach(b => b.onclick = () => setLiSrc(b.dataset.src));
function setRvSrc(src) { S.rvSrc = src; setSrc('rv', src); }
document.querySelectorAll('#rvSrc button').forEach(b => b.onclick = () => setRvSrc(b.dataset.src));
function setMode(m) { S.mode = m; document.querySelectorAll('#cvMode button').forEach(b => b.classList.toggle('on', b.dataset.mode === m)); persist(); }
document.querySelectorAll('#cvMode button').forEach(b => b.onclick = () => setMode(b.dataset.mode));

function bindDrop(prefix) {
  const drop = $(prefix + 'Drop'), inp = $(prefix + 'File');
  const take = f => { if (!f) return; S[prefix + 'File'] = f; $(prefix + 'FileName').textContent = f.name; drop.classList.add('has'); $(prefix + 'Err').hidden = true; };
  inp.onchange = () => take(inp.files[0]);
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); take(e.dataTransfer.files[0]); });
}
bindDrop('cv'); bindDrop('li'); bindDrop('rv');

const langOf = p => $(p + 'Lang').value === '__other' ? ($(p + 'LangOther').value.trim() || 'English') : $(p + 'Lang').value;

function busy(prefix, on, phase) {
  const st = $(prefix + 'Status'), go = $(prefix + 'Go');
  st.hidden = !on; go.disabled = on;
  if (phase) st.querySelector('span').textContent = T(phase);
}
function fail(prefix, e) {
  busy(prefix, false);
  const code = e && e.code;
  const msg = code === 'read' ? T('errRead') : (code === 'no_ai' || code === 'not_granted') ? T('errNoAi') : (e && e.message && code === 'limit') ? e.message : T('errAi');
  const el = $(prefix + 'Err'); el.textContent = msg; el.hidden = false;
  console.error(e);
}

async function getSource(prefix) {
  const src = S[prefix + 'Src'];
  if (src === 'cv') return { text: cvAsText(S.cv) };
  if (src === 'paste') return { text: $(prefix + 'Paste').value.trim() };
  const f = S[prefix + 'File'];
  if (!f) return { text: '' };
  busy(prefix, true, 'phRead');
  try { return await Engine.readFile(f); } catch (e) { throw { code: 'read' }; }
}
const cvAsText = cv => JSON.stringify(CVExport.norm(cv), (k, v) => k === 'notes' || k === 'labels' || k === 'dir' ? undefined : v, 1);

/* ---------- CV ---------- */
$('cvGo').onclick = async () => {
  $('cvErr').hidden = true;
  try {
    const s = await getSource('cv');
    if (!s.text && !(s.images && s.images.length)) { const el = $('cvErr'); el.textContent = T('needSrc'); el.hidden = false; return; }
    busy('cv', true, 'phAi');
    const cv = await Engine.ask('cv', { source: s.text, images: s.images, language: langOf('cv'), target: $('cvTarget').value.trim(), uiLang: S.lang, mode: S.mode });
    busy('cv', true, 'phFmt');
    S.cv = cv; S.chat = []; S.scratch = false; S.li = null; S.liSrc = 'cv'; persist();
    busy('cv', false);
    showCv('preview');
    $('cvOut').scrollIntoView({ block: 'start' });
  } catch (e) { fail('cv', e); }
};

function emptyCv() {
  return { name: '', title: '', location: '', phone: '', email: '', linkedin: '', website: '', summary: '', skills: [{ label: '', items: [] }], experience: [{ title: '', company: '', location: '', start: '', end: '', bullets: [] }], education: [{ degree: '', school: '', location: '', start: '', end: '', details: '' }], certifications: [], languages: [], extras: [], labels: {}, dir: 'ltr', notes: [] };
}
function startScratch() { S.chat = []; S.cv = emptyCv(); S.scratch = true; persist(); showCv('edit'); }

function showCv(view) {
  $('cvStart').hidden = true; $('cvOut').hidden = false;
  S.view = view;
  document.querySelectorAll('#cvView button').forEach(b => b.classList.toggle('on', b.dataset.view === view));
  $('sheetWrap').hidden = view !== 'preview'; $('editor').hidden = view !== 'edit';
  $('cvImprove').hidden = !S.scratch;
  renderCv();
  renderChat();
  if (view === 'edit') buildEditor();
}
document.querySelectorAll('#cvView button').forEach(b => b.onclick = () => showCv(b.dataset.view));
$('cvRestart').onclick = () => { S.cv = null; S.chat = []; S.li = null; S.scratch = false; persist(); $('cvOut').hidden = true; $('cvStart').hidden = false; $('dlNote').hidden = true; setCvSrc('upload'); $('cvStart').scrollIntoView({ block: 'center' }); };

function renderCv() {
  if (!S.cv) return;
  $('sheet').innerHTML = CVExport.html(S.cv);
  const notes = (S.cv.notes || []).filter(Boolean);
  $('notesCard').hidden = !notes.length;
  $('notes').innerHTML = notes.map(n => `<li>${esc(n)}</li>`).join('');
}

const fileBase = () => ((S.cv && S.cv.name) ? S.cv.name.trim() : 'My') + ' CV';
async function download(kind, btn) {
  if (!S.cv) return;
  btn.disabled = true;
  try {
    const blob = kind === 'docx' ? await CVExport.docx(S.cv) : await CVExport.pdf(S.cv);
    if (kind === 'pdf') { const pic = CVExport.norm(S.cv).dir === 'rtl' || !CVExport.latinOnly(JSON.stringify(S.cv)); $('dlNote').textContent = T('pdfPicNote'); $('dlNote').hidden = !pic; }
    const ok = await Engine.save(fileBase() + '.' + kind, blob);
    toast(ok ? T('saved') : T('declined'));
  } catch (e) { console.error(e); toast(T('errPdf')); }
  btn.disabled = false;
}
$('dlWord').onclick = e => download('docx', e.currentTarget);
$('dlPdf').onclick = e => download('pdf', e.currentTarget);

/* ---------- chat: change the CV in words ---------- */
function renderChat() {
  $('chatIn').placeholder = T('chatPh');
  $('chatLog').innerHTML = S.chat.map(m => `<div class="msg ${m.role}"><b dir="auto">${esc(m.role === 'user' ? T('chatYou') : T('chatMe'))}</b><p>${esc(m.text)}</p></div>`).join('');
  $('chatLog').hidden = !S.chat.length;
  $('chatChips').innerHTML = T('chatChips').map(c => `<button type="button" class="cchip">${esc(c)}</button>`).join('');
  $('chatChips').querySelectorAll('button').forEach(b => b.onclick = () => { $('chatIn').value = b.textContent; $('chatIn').focus(); });
  $('chatLog').scrollTop = 1e6;
}
async function sendChat() {
  const text = $('chatIn').value.trim();
  if (!text || !S.cv || sendChat.busy) return;
  sendChat.busy = true;
  const go = $('chatGo'); go.disabled = true; $('chatIn').disabled = true;
  const history = S.chat.slice(-8);
  S.chat.push({ role: 'user', text }); $('chatIn').value = '';
  S.chat.push({ role: 'ai', text: T('chatWait'), wait: true }); renderChat();
  try {
    const r = await Engine.ask('revise', { cv: CVExport.norm(S.cv), request: text, history: history.filter(m => !m.wait), language: langOf('cv'), target: $('cvTarget').value.trim(), uiLang: S.lang });
    S.chat.pop();
    if (r && r.cv && (r.cv.name !== undefined || r.cv.experience)) { S.cv = r.cv; S.scratch = false; S.li = null; }
    S.chat.push({ role: 'ai', text: (r && r.reply) || T('chatDone') });
    persist(); renderCv(); if (S.view === 'edit') buildEditor();
  } catch (e) {
    console.error(e); S.chat.pop();
    S.chat.push({ role: 'ai', text: e && e.code === 'limit' ? (e.message || T('chatErr')) : T('chatErr') });
  }
  renderChat(); persist();
  go.disabled = false; $('chatIn').disabled = false; sendChat.busy = false;
}
$('chatGo').onclick = sendChat;
$('chatIn').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendChat(); } });

$('cvImprove').onclick = async () => {
  const b = $('cvImprove'); b.disabled = true; const o = b.textContent; b.textContent = T('phAi');
  try {
    const cv = await Engine.ask('cv', { source: cvAsText(S.cv), language: langOf('cv'), target: $('cvTarget').value.trim(), uiLang: S.lang, mode: S.mode });
    S.cv = cv; S.chat = []; S.scratch = false; S.liSrc = 'cv'; persist(); showCv('preview');
  } catch (e) { console.error(e); toast(T('errAi')); }
  b.disabled = false; b.textContent = o;
};

/* ---------- editor ---------- */
function buildEditor() {
  const F = T('f'), cv = S.cv;
  const inp = (path, label, val, wide) => `<label${wide ? ' class="wide"' : ''}>${esc(label)}<input data-p="${path}" value="${esc(val)}"></label>`;
  const area = (path, label, val, rows = 4) => `<label>${esc(label)}<textarea data-p="${path}" rows="${rows}">${esc(val)}</textarea></label>`;
  const del = path => `<button type="button" class="delb" data-del="${path}">${esc(F.del)}</button>`;
  const add = key => `<button type="button" class="addb" data-add="${key}">+ ${esc(F.add)}</button>`;
  let h = `<fieldset><legend>${esc(F.header)}</legend><div class="g2">${inp('name', F.name, cv.name)}${inp('title', F.title, cv.title)}${inp('location', F.location, cv.location)}${inp('phone', F.phone, cv.phone)}${inp('email', F.email, cv.email)}${inp('linkedin', F.linkedin, cv.linkedin)}</div>${inp('website', F.website, cv.website)}</fieldset>`;
  h += `<fieldset><legend>${esc(F.summary)}</legend>${area('summary', F.summary, cv.summary, 5)}</fieldset>`;
  h += `<fieldset><legend>${esc(F.experience)}</legend>${(cv.experience || []).map((e, i) => `<div class="item"><div class="g2">${inp(`experience.${i}.title`, F.title, e.title)}${inp(`experience.${i}.company`, F.company, e.company)}${inp(`experience.${i}.location`, F.location, e.location)}<div class="g2">${inp(`experience.${i}.start`, F.start, e.start)}${inp(`experience.${i}.end`, F.end, e.end)}</div></div>${area(`experience.${i}.bullets`, F.bullets, (e.bullets || []).join('\n'), 5)}${del('experience.' + i)}</div>`).join('')}${add('experience')}</fieldset>`;
  h += `<fieldset><legend>${esc(F.skills)}</legend>${(cv.skills || []).map((g, i) => `<div class="item">${inp(`skills.${i}.label`, F.label, g.label)}${area(`skills.${i}.items`, F.items, (g.items || []).join('\n'), 4)}${del('skills.' + i)}</div>`).join('')}${add('skills')}</fieldset>`;
  h += `<fieldset><legend>${esc(F.education)}</legend>${(cv.education || []).map((e, i) => `<div class="item"><div class="g2">${inp(`education.${i}.degree`, F.degree, e.degree)}${inp(`education.${i}.school`, F.school, e.school)}${inp(`education.${i}.start`, F.start, e.start)}${inp(`education.${i}.end`, F.end, e.end)}</div>${inp(`education.${i}.details`, F.details, e.details)}${del('education.' + i)}</div>`).join('')}${add('education')}</fieldset>`;
  h += `<fieldset><legend>${esc(F.certifications)}</legend>${(cv.certifications || []).map((c, i) => `<div class="item"><div class="g2">${inp(`certifications.${i}.name`, F.cname, c.name)}${inp(`certifications.${i}.issuer`, F.issuer, c.issuer)}</div>${inp(`certifications.${i}.date`, F.date, c.date)}${del('certifications.' + i)}</div>`).join('')}${add('certifications')}</fieldset>`;
  h += `<fieldset><legend>${esc(F.languages)}</legend>${(cv.languages || []).map((l, i) => `<div class="item"><div class="g2">${inp(`languages.${i}.name`, F.lname, l.name)}${inp(`languages.${i}.level`, F.level, l.level)}</div>${del('languages.' + i)}</div>`).join('')}${add('languages')}</fieldset>`;
  $('editor').innerHTML = h;
}
const BLANK = { experience: { title: '', company: '', location: '', start: '', end: '', bullets: [] }, skills: { label: '', items: [] }, education: { degree: '', school: '', location: '', start: '', end: '', details: '' }, certifications: { name: '', issuer: '', date: '' }, languages: { name: '', level: '' } };
$('editor').addEventListener('input', e => {
  const p = e.target.dataset.p; if (!p) return;
  const parts = p.split('.'); let o = S.cv;
  for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]];
  const k = parts[parts.length - 1];
  o[k] = (k === 'bullets' || k === 'items') ? e.target.value.split('\n').map(s => s.trim()).filter(Boolean) : e.target.value;
  persist();
});
$('editor').addEventListener('click', e => {
  const a = e.target.dataset.add, d = e.target.dataset.del;
  if (a) { (S.cv[a] = S.cv[a] || []).push(JSON.parse(JSON.stringify(BLANK[a]))); buildEditor(); persist(); }
  if (d) { const [k, i] = d.split('.'); S.cv[k].splice(+i, 1); buildEditor(); persist(); }
});

/* ---------- Review ---------- */
$('rvGo').onclick = async () => {
  $('rvErr').hidden = true;
  try {
    const s = await getSource('rv');
    if (!s.text && !(s.images && s.images.length)) { const el = $('rvErr'); el.textContent = T('needSrc'); el.hidden = false; return; }
    busy('rv', true, 'phRv');
    let images = s.images;
    if (!images && s.pdf) { try { images = await Engine.pdfImages(s.pdf, 1); } catch (e) { images = null; } }
    S.rvSource = { text: s.text, images: s.images };
    S.rv = await Engine.ask('review', { source: s.text || '(see the attached page images)', images, target: $('rvTarget').value.trim(), uiLang: S.lang, layoutHints: s.hints });
    persist(); busy('rv', false); renderRv();
    $('rvOut').scrollIntoView({ block: 'start' });
  } catch (e) { fail('rv', e); }
};
const scoreColor = v => v >= 80 ? 'var(--teal)' : v >= 60 ? 'var(--saff)' : 'var(--red)';
function renderRv() {
  const R = S.rv; if (!R) return;
  $('rvStart').hidden = true; $('rvOut').hidden = false;
  const sc = Math.max(0, Math.min(100, Math.round(+R.score || 0)));
  const cats = (R.categories || []).map(c => { const v = Math.max(0, Math.min(10, +c.score || 0)); return `<div class="cat"><div class="cl"><span>${esc(T('cat')[c.key] || c.name)}</span><span>${v}/10</span></div><div class="cb"><i style="width:${v * 10}%;background:${scoreColor(v * 10)}"></i></div><p>${esc(c.comment)}</p></div>`; }).join('');
  const li = a => (a || []).filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('');
  let h = `<div class="card rvtop"><div class="ring" style="--v:${sc};--rc:${scoreColor(sc)}"><div><span><b>${sc}</b><small>${esc(T('scoreT'))}</small></span></div></div><div><h3>${esc(R.verdict)}</h3></div></div>`;
  h += `<div class="card"><div class="cats">${cats}</div></div>`;
  h += `<div class="two"><div class="card notes ok"><h3>${esc(T('strengthsT'))}</h3><ul>${li(R.strengths)}</ul></div><div class="card notes"><h3>${esc(T('fixesT'))}</h3><ul class="fx">${(R.fixes || []).map(f => `<li><span class="pri ${['high', 'medium', 'low'].includes(f.priority) ? f.priority : 'low'}">${esc(T('pr')[f.priority] || f.priority)}</span><span>${esc(f.text)}</span></li>`).join('')}</ul></div></div>`;
  if ((R.keywords_missing || []).length) h += `<div class="card"><h3 style="font-size:17px;margin-bottom:10px">${esc(T('kwT'))}</h3><div class="kw">${R.keywords_missing.map(k => `<span>${esc(k)}</span>`).join('')}</div></div>`;
  if ((R.ats_issues || []).filter(Boolean).length) h += `<div class="card notes"><h3>${esc(T('atsIssT'))}</h3><ul>${li(R.ats_issues)}</ul></div>`;
  h += `<div class="rvact">${S.rvSource ? `<button class="btn red" type="button" data-fix="rewrite">${esc(T('fixIt'))}</button><button class="btn ink" type="button" data-fix="format">${esc(T('formatIt'))}</button>` : ''}<button class="btn txt" type="button" data-fix="again">${esc(T('rvAgain'))}</button></div>`;
  $('rvOut').innerHTML = h;
}
$('rvOut').addEventListener('click', async e => {
  const f = e.target.dataset.fix; if (!f) return;
  if (f === 'again') { S.rv = null; S.rvSource = null; persist(); $('rvOut').hidden = true; $('rvStart').hidden = false; return; }
  setMode(f); setTab('cv');
  $('cvOut').hidden = true; $('cvStart').hidden = false; $('cvErr').hidden = true;
  $('cvStart').scrollIntoView({ block: 'start' });
  busy('cv', true, 'phAi');
  try {
    const src = S.rvSource;
    const cv = await Engine.ask('cv', { source: src.text, images: src.images, language: langOf('cv'), target: $('rvTarget').value.trim() || $('cvTarget').value.trim(), uiLang: S.lang, mode: f });
    S.cv = cv; S.chat = []; S.scratch = false; S.li = null; S.liSrc = 'cv'; persist(); busy('cv', false); showCv('preview');
    $('cvOut').scrollIntoView({ block: 'start' });
  } catch (err) { fail('cv', err); }
});

/* ---------- LinkedIn ---------- */
$('liGo').onclick = async () => {
  $('liErr').hidden = true;
  try {
    const s = await getSource('li');
    if (!s.text && !(s.images && s.images.length)) { const el = $('liErr'); el.textContent = T('needSrc'); el.hidden = false; return; }
    busy('li', true, 'phLi');
    S.li = await Engine.ask('linkedin', { source: s.text, images: s.images, language: langOf('li'), target: $('liTarget').value.trim(), uiLang: S.lang });
    persist(); busy('li', false);
    S.liSel = 'headline'; renderLi();
    $('liOut').scrollIntoView({ block: 'start' });
  } catch (e) { fail('li', e); }
};
$('liRestart').onclick = () => { S.li = null; persist(); $('liOut').hidden = true; $('liStart').hidden = false; };

const LIMITS = { headline: 220, about: 2600, banner: 0 };
function liText(k) {
  const L = S.li || {};
  switch (k) {
    case 'banner': return L.banner || '';
    case 'headline': return L.headline || '';
    case 'about': return L.about || '';
    case 'open': return (L.open_to || []).join('\n');
    case 'featured': return (L.featured || []).map(x => '• ' + x).join('\n');
    case 'skills': return (L.top_skills || []).concat((L.skills || []).filter(s => !(L.top_skills || []).includes(s))).join('\n');
    case 'url': return L.custom_url ? 'linkedin.com/in/' + L.custom_url : '';
    default: return '';
  }
}
function renderLi() {
  const L = S.li; if (!L) return;
  $('liStart').hidden = true; $('liOut').hidden = false;
    const sec = (k, inner, cls = 'lsec') => `<div class="lx ${cls}${S.liSel === k ? ' on' : ''}" data-k="${k}" tabindex="0" role="button">${inner}</div>`;
  const ini = (L.name || '').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase() || 'in';
  const top = L.top_skills || [];
  let h = sec('banner', `<span>${esc(L.banner)}</span>`, 'lban');
  h += `<div class="lhead">` + sec('photo', `<div class="lav">${esc(ini)}</div>`, 'lphoto') + `<p class="lname">${esc(L.name)}</p>` + sec('headline', `<p class="lhl">${esc(L.headline)}</p>`, 'lhlw') + `<p class="lloc">${esc(L.location)}</p></div>`;
  if ((L.open_to || []).length) h += sec('open', `<div class="lopen"><b>Open to work</b>${esc(L.open_to.join(', '))}</div>`, 'lopw');
  h += sec('about', `<h4>About</h4><p class="clamp">${esc(L.about)}</p>`);
  if ((L.featured || []).length) h += sec('featured', `<h4>Featured</h4><div class="chips">${L.featured.map(f => `<span>${esc(f)}</span>`).join('')}</div>`);
  h += sec('experience', `<h4>Experience</h4>${(L.experience || []).map(e => `<div class="lexp"><div class="llogo">${esc((e.company || '?')[0])}</div><div><b>${esc(e.title)}</b><small>${esc(e.company)}</small><small>${esc(e.dates)}</small></div></div>`).join('')}`);
  h += sec('skills', `<h4>Skills</h4><div class="chips">${top.map(s => `<span class="top">${esc(s)}</span>`).join('')}${(L.skills || []).filter(s => !top.includes(s)).slice(0, 12).map(s => `<span>${esc(s)}</span>`).join('')}</div>`);
  if (L.custom_url) h += sec('url', `<h4>Public profile & URL</h4><p class="lurl">linkedin.com/in/${esc(L.custom_url)}</p>`);
  $('liMock').innerHTML = h;
  $('liMock').dir = /[\u0590-\u06FF]/.test((L.headline || '') + (L.about || '')) ? 'rtl' : 'ltr';
  renderLiHelp();
  const tips = (L.tips || []).filter(Boolean);
  $('liTipsCard').hidden = !tips.length; $('liTips').innerHTML = tips.map(t => `<li>${esc(t)}</li>`).join('');
}
function renderLiHelp() {
  const k = S.liSel, [title, why] = T('li')[k];
  let h = `<h3>${esc(title)}</h3><p class="why">${esc(why)}</p>`;
  if (k === 'experience') {
    h += (S.li.experience || []).map((e, i) => `<p><b>${esc(e.title)}</b>${e.company ? ' | ' + esc(e.company) : ''}</p><pre>${esc(e.description)}</pre><p class="cnt">${(e.description || '').length} / 2000</p><button class="btn line" type="button" data-copy="exp${i}">${esc(T('copy'))}</button>`).join('<hr style="border:0;border-top:1px solid var(--line);margin:14px 0">');
  } else if (k !== 'photo') {
    const txt = liText(k), lim = LIMITS[k];
    h += `<pre>${esc(txt)}</pre>`;
    if (lim) h += `<p class="cnt${txt.length > lim ? ' over' : ''}">${txt.length} / ${lim}</p>`;
    if (txt) h += `<button class="btn ink" type="button" data-copy="${k}">${esc(T('copy'))}</button>`;
  }
  $('liHelp').innerHTML = h;
}
$('liMock').addEventListener('click', e => { const s = e.target.closest('[data-k]'); if (!s) return; S.liSel = s.dataset.k; renderLi(); if (innerWidth < 900) $('liHelp').scrollIntoView({ block: 'start' }); });
$('liMock').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const s = e.target.closest('[data-k]'); if (s) { e.preventDefault(); s.click(); } } });
$('liHelp').addEventListener('click', e => {
  const k = e.target.dataset.copy; if (!k) return;
  const txt = k.startsWith('exp') ? (S.li.experience[+k.slice(3)].description || '') : liText(k);
  copy(txt, e.target);
});

/* ---------- share ---------- */
const PLANNED = 'https://heshamibrahimm10-maker.github.io/cv/';
const shareUrl = () => SETTINGS.SHARE_URL || (/github\.io$/.test(location.hostname) ? location.origin + location.pathname : PLANNED);
function renderShare() {
  $('shareUrl').value = shareUrl();
  $('msgs').innerHTML = T('msgs').map(([n, m], i) => `<div class="msg" dir="${/[\u0600-\u06FF]/.test(m) ? 'rtl' : 'ltr'}"><b>${esc(n)}</b><p>${m.split('{link}').map(esc).join(`<bdi dir="ltr">${esc(shareUrl())}</bdi>`)}</p><button class="btn paper" type="button" data-m="${i}">${esc(T('copy'))}</button></div>`).join('');
}
$('copyUrl').onclick = e => copy(shareUrl(), e.currentTarget);
$('msgs').addEventListener('click', e => { const i = e.target.dataset.m; if (i == null) return; copy(T('msgs')[+i][1].replace('{link}', shareUrl()), e.target); });

/* ---------- start ---------- */
setPal(S.pal);
applyLang();
setCvSrc('upload'); setRvSrc('upload'); setMode(S.mode);
setTab(S.tab);
if (S.cv) showCv(S.scratch ? 'edit' : 'preview');
if (S.li) renderLi();
if (S.rv) renderRv();
hot?.ready?.(() => {});
Engine.visit();
}
