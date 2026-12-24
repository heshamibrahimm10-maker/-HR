/* Reading files and talking to the AI. */
(function () {
  /* ---------- SETTINGS (production) ----------
     Leave API_URL empty in the Claude preview: the page then uses Claude
     directly. On GitHub Pages put your Supabase function address and the
     anon public key here. */
  window.SETTINGS = Object.assign({
    API_URL: '',          // https://YOUR-PROJECT.supabase.co/functions/v1/cv-ai
    SUPABASE_ANON_KEY: '',
    SHARE_URL: ''         // the address people open, e.g. https://you.github.io/cv/
  }, window.SETTINGS || {});

  // Big libraries load only when a step needs them, so the page opens fast.
  const LIBS = { pdfjs: 'vendor/pdf.min.js', mammoth: 'vendor/mammoth.browser.min.js', docx: 'vendor/docx.js', pdfmake: 'vendor/pdfmake.min.js', html2canvas: 'vendor/html2canvas.min.js' };
  const loaded = {};
  function need(...names) {
    return Promise.all(names.map(n => loaded[n] || (loaded[n] = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = LIBS[n]; s.onload = res; s.onerror = () => { delete loaded[n]; rej(new Error('load ' + n)); };
      document.head.appendChild(s);
    })))).then(() => { if (window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; });
  }

  async function pdfText(buf) {
    const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
    const pages = [];
    for (let p = 1; p <= Math.min(pdf.numPages, 8); p++) {
      const page = await pdf.getPage(p);
      const tc = await page.getTextContent();
      const rows = [];
      for (const it of tc.items) {
        if (!it.str) continue;
        const y = Math.round(it.transform[5]), x = it.transform[4];
        let r = rows.find(r => Math.abs(r.y - y) < 3);
        if (!r) rows.push(r = { y, parts: [] });
        r.parts.push({ x, s: it.str });
      }
      rows.sort((a, b) => b.y - a.y);
      pages.push(rows.map(r => r.parts.sort((a, b) => a.x - b.x).map(p => p.s).join(' ').replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n'));
    }
    return { text: pages.join('\n\n'), pdf };
  }

  async function pdfImages(pdf, max = 3) {
    const out = [];
    for (let p = 1; p <= Math.min(pdf.numPages, max); p++) {
      const page = await pdf.getPage(p);
      const vp = page.getViewport({ scale: 1.6 });
      const c = document.createElement('canvas');
      c.width = vp.width; c.height = vp.height;
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      out.push(await new Promise(r => c.toBlob(r, 'image/png')));
    }
    return out;
  }

  /* Returns {text, images} from an uploaded file. */
  async function readFile(file) {
    const name = file.name.toLowerCase();
    const buf = await file.arrayBuffer();
    if (name.endsWith('.pdf')) {
      await need('pdfjs');
      const { text, pdf } = await pdfText(buf.slice(0));
      const hints = `PDF, ${pdf.numPages} page(s)`;
      if (text.replace(/\s/g, '').length > 150) return { text, hints, pdf };
      return { text: '', images: await pdfImages(pdf), hints: hints + ', no selectable text (scanned or image-only: ATS cannot read it)' };
    }
    if (name.endsWith('.docx')) {
      await need('mammoth');
      const r = await mammoth.extractRawText({ arrayBuffer: buf.slice(0) });
      const h = await mammoth.convertToHtml({ arrayBuffer: buf });
      const tables = (h.value.match(/<table/g) || []).length, imgs = (h.value.match(/<img/g) || []).length;
      return { text: r.value, hints: `Word file${tables ? `, ${tables} table(s)` : ''}${imgs ? `, ${imgs} image(s)` : ''}` };
    }
    if (/\.(png|jpe?g|webp)$/.test(name)) return { text: '', images: [file], hints: 'image file: ATS cannot read text in images' };
    return { text: new TextDecoder().decode(buf) };
  }

  let samplePromise = null;
  function getSample() {
    if (!samplePromise) samplePromise = window.claude?.use ? window.claude.use('sample') : Promise.resolve(null);
    return samplePromise;
  }

  function cleanJSON(v) {
    if (typeof v === 'string') {
      const m = v.match(/\{[\s\S]*\}/);
      return JSON.parse(m ? m[0] : v);
    }
    return v;
  }

  async function post(body, extraHeaders) {
    const h = { 'Content-Type': 'application/json' };
    if (SETTINGS.SUPABASE_ANON_KEY) { h.apikey = SETTINGS.SUPABASE_ANON_KEY; h.Authorization = 'Bearer ' + SETTINGS.SUPABASE_ANON_KEY; }
    const r = await fetch(SETTINGS.API_URL, { method: 'POST', headers: Object.assign(h, extraHeaders || {}), body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw { code: j.code || 'server', message: j.error || 'Server error' };
    return j.result;
  }

  /* Counts one visit per browser session (production only, no AI). */
  function visit() {
    if (!SETTINGS.API_URL || sessionStorage.getItem('mg.v')) return;
    sessionStorage.setItem('mg.v', '1');
    post({ task: 'visit' }).catch(() => {});
  }

  /* task: 'cv' | 'review' | 'linkedin' | 'revise'. Returns parsed JSON. */
  async function ask(task, { source, images, language, target, uiLang, mode, layoutHints, cv, request, history }) {
    if (SETTINGS.API_URL) {
      const body = { task, source, language, target, uiLang, mode, layoutHints, cv, request, history };
      if (images && images.length) {
        body.images = await Promise.all(images.map(b => new Promise(res => {
          const fr = new FileReader(); fr.onload = () => res({ type: b.type || 'image/png', data: fr.result.split(',')[1] }); fr.readAsDataURL(b);
        })));
      }
      return post(body);
    }
    const sample = await getSample();
    if (!sample) throw { code: 'no_ai', message: 'AI not available here' };
    const fromImages = !!(images && images.length);
    const p = { source: fromImages ? '(see the attached page images)' : source, language, target, uiLang, fromImages, mode, layoutHints, cv, request, history };
    const prompt = task === 'cv' ? Prompts.cvPrompt(p) : task === 'review' ? Prompts.reviewPrompt(p) : task === 'revise' ? Prompts.revisePrompt(p) : Prompts.linkedinPrompt(p);
    const opts = { modelTier: 'default' };
    if (fromImages) opts.images = images;
    if (sample.json) return cleanJSON(await sample.json(prompt, opts));
    const r = await sample(prompt, opts);
    return cleanJSON(r.text);
  }

  async function save(filename, blob) {
    try {
      const d = window.claude?.use ? await window.claude.use('downloads') : null;
      if (d) { await d.save({ filename, data: blob }); return true; }
    } catch (e) {
      if (e && e.code === 'declined') return false;
      if (e && !['unavailable', 'not_granted', 'capability_disabled', 'capability_removed'].includes(e.code)) throw e;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return true;
  }

  window.Engine = { readFile, ask, save, need, pdfImages, post, visit };
})();
