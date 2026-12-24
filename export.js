/* One CV, three outputs that look the same: the page preview, Word and PDF.
   Black and white, one column, no tables or text boxes, so ATS systems read it. */
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const has = s => s && String(s).trim();
  const list = a => (Array.isArray(a) ? a : []);
  const DEF = { summary: 'Professional Summary', skills: 'Skills', experience: 'Professional Experience', education: 'Education', certifications: 'Certifications & Courses', languages: 'Languages' };

  function norm(cv) {
    cv = cv || {};
    const L = Object.assign({}, DEF);
    for (const k in (cv.labels || {})) if (has(cv.labels[k])) L[k] = cv.labels[k];
    return {
      name: cv.name || '', title: cv.title || '', location: cv.location || '', phone: cv.phone || '', email: cv.email || '', linkedin: cv.linkedin || '', website: cv.website || '',
      summary: cv.summary || '',
      skills: list(cv.skills).map(g => ({ label: g.label || '', items: list(g.items).filter(has) })),
      experience: list(cv.experience).map(e => ({ title: e.title || '', company: e.company || '', location: e.location || '', start: e.start || '', end: e.end || '', bullets: list(e.bullets).filter(has) })),
      education: list(cv.education).map(e => ({ degree: e.degree || '', school: e.school || '', location: e.location || '', start: e.start || '', end: e.end || '', details: e.details || '' })),
      certifications: list(cv.certifications).map(c => ({ name: c.name || '', issuer: c.issuer || '', date: c.date || '' })),
      languages: list(cv.languages).map(l => ({ name: l.name || '', level: l.level || '' })),
      extras: list(cv.extras).map(x => ({ heading: x.heading || '', items: list(x.items).filter(has) })),
      labels: L, dir: cv.dir === 'rtl' ? 'rtl' : 'ltr', notes: list(cv.notes)
    };
  }

  const contact = c => [c.location, c.phone, c.email, c.linkedin, c.website].filter(has);
  const dates = (s, e) => [s, e].filter(has).join(' – ');
  const join = (...a) => a.filter(has).join(', ');

  /* ---------------- page preview ---------------- */
  function html(cvIn) {
    const c = norm(cvIn), rtl = c.dir === 'rtl';
    const h = t => `<h3>${esc(t)}</h3>`;
    let o = `<div class="cvdoc ${rtl ? 'rtl' : ''}" dir="${c.dir}">`;
    o += `<h1>${esc(rtl ? c.name : c.name.toUpperCase()) || '&nbsp;'}</h1>`;
    if (has(c.title)) o += `<p class="ttl">${esc(c.title)}</p>`;
    const ct = contact(c); if (ct.length) o += `<p class="ct">${ct.map(esc).join(' <span>|</span> ')}</p>`;
    if (has(c.summary)) o += h(c.labels.summary) + `<p class="sm">${esc(c.summary)}</p>`;
    const sk = c.skills.filter(g => g.items.length);
    if (sk.length) o += h(c.labels.skills) + sk.map(g => `<p class="sk">${has(g.label) ? `<b>${esc(g.label)}:</b> ` : ''}${g.items.map(esc).join(' | ')}</p>`).join('');
    if (c.experience.length) o += h(c.labels.experience) + c.experience.map(e => `<div class="row"><p class="rl"><b>${esc(e.title)}</b>${has(e.company) || has(e.location) ? ` <span>|</span> ${esc(join(e.company, e.location))}` : ''}</p><p class="dt">${esc(dates(e.start, e.end))}</p></div>${e.bullets.length ? `<ul>${e.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}`).join('');
    if (c.education.length) o += h(c.labels.education) + c.education.map(e => `<div class="row"><p class="rl"><b>${esc(e.degree)}</b>${has(e.school) || has(e.location) ? ` <span>|</span> ${esc(join(e.school, e.location))}` : ''}</p><p class="dt">${esc(dates(e.start, e.end))}</p></div>${has(e.details) ? `<p class="dl">${esc(e.details)}</p>` : ''}`).join('');
    if (c.certifications.length) o += h(c.labels.certifications) + `<ul>${c.certifications.map(x => `<li><b>${esc(x.name)}</b>${has(x.issuer) || has(x.date) ? ` <span>|</span> ${esc(join(x.issuer, x.date))}` : ''}</li>`).join('')}</ul>`;
    if (c.languages.length) o += h(c.labels.languages) + `<p class="sk">${c.languages.map(l => esc(l.name) + (has(l.level) ? ` (${esc(l.level)})` : '')).join(' | ')}</p>`;
    for (const x of c.extras) if (x.items.length) o += h(x.heading) + `<ul>${x.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;
    return o + '</div>';
  }

  /* ---------------- Word ---------------- */
  async function docx(cvIn) {
    await Engine.need('docx');
    const c = norm(cvIn), rtl = c.dir === 'rtl', D = window.docx;
    const FONT = rtl ? { ascii: 'Calibri', hAnsi: 'Calibri', cs: 'Arial' } : 'Calibri';
    const W = 11906 - 2 * 850; // A4 width minus margins (twips)
    const r = (text, o = {}) => new D.TextRun({ text: String(text), font: FONT, size: o.size || 21, bold: o.bold, italics: o.italics, rightToLeft: rtl, sizeComplexScript: o.size || 21, boldComplexScript: o.bold });
    const P = (children, o = {}) => new D.Paragraph(Object.assign({ children, bidirectional: rtl, spacing: { after: 40, line: 264 } }, o));
    const head = t => P([r(rtl ? t : t.toUpperCase(), { bold: true, size: 23 })], { spacing: { before: 200, after: 80 }, border: { bottom: { color: '000000', space: 2, style: D.BorderStyle.SINGLE, size: 6 } }, keepNext: true });
    const bullet = t => P([r(t)], { numbering: { reference: 'b', level: 0 }, spacing: { after: 30, line: 259 } });
    const sep = () => r('  |  ');
    const row = (boldTxt, rest, when) => {
      const kids = [r(boldTxt, { bold: true })];
      if (has(rest)) kids.push(sep(), r(rest));
      if (has(when)) kids.push(rtl ? sep() : new D.TextRun({ text: '\t', font: FONT, size: 21 }), r(when, { italics: !rtl }));
      return P(kids, { tabStops: rtl ? undefined : [{ type: D.TabStopType.RIGHT, position: W }], spacing: { before: 120, after: 40 }, keepNext: true });
    };
    const body = [];
    body.push(P([r(rtl ? c.name : c.name.toUpperCase(), { bold: true, size: 40 })], { alignment: D.AlignmentType.CENTER, spacing: { after: 40 } }));
    if (has(c.title)) body.push(P([r(c.title, { size: 23 })], { alignment: D.AlignmentType.CENTER, spacing: { after: 40 } }));
    const ct = contact(c); if (ct.length) body.push(P([r(ct.join('  |  '), { size: 19 })], { alignment: D.AlignmentType.CENTER, spacing: { after: 80 } }));
    if (has(c.summary)) { body.push(head(c.labels.summary)); body.push(P([r(c.summary)], { alignment: D.AlignmentType.JUSTIFIED })); }
    const sk = c.skills.filter(g => g.items.length);
    if (sk.length) { body.push(head(c.labels.skills)); sk.forEach(g => body.push(P([...(has(g.label) ? [r(g.label + ': ', { bold: true })] : []), r(g.items.join('  |  '))], { spacing: { after: 50 } }))); }
    if (c.experience.length) { body.push(head(c.labels.experience)); c.experience.forEach(e => { body.push(row(e.title, join(e.company, e.location), dates(e.start, e.end))); e.bullets.forEach(b => body.push(bullet(b))); }); }
    if (c.education.length) { body.push(head(c.labels.education)); c.education.forEach(e => { body.push(row(e.degree, join(e.school, e.location), dates(e.start, e.end))); if (has(e.details)) body.push(P([r(e.details)])); }); }
    if (c.certifications.length) { body.push(head(c.labels.certifications)); c.certifications.forEach(x => body.push(P([r(x.name, { bold: true }), ...(has(x.issuer) || has(x.date) ? [sep(), r(join(x.issuer, x.date))] : [])], { numbering: { reference: 'b', level: 0 }, spacing: { after: 30 } }))); }
    if (c.languages.length) { body.push(head(c.labels.languages)); body.push(P([r(c.languages.map(l => l.name + (has(l.level) ? ` (${l.level})` : '')).join('  |  '))])); }
    c.extras.filter(x => x.items.length).forEach(x => { body.push(head(x.heading)); x.items.forEach(i => body.push(bullet(i))); });

    const doc = new D.Document({
      creator: 'HR Mastermind', title: (c.name || 'CV') + ' CV',
      styles: { default: { document: { run: { font: FONT, size: 21 } } } },
      numbering: { config: [{ reference: 'b', levels: [{ level: 0, format: D.LevelFormat.BULLET, text: '•', alignment: rtl ? D.AlignmentType.RIGHT : D.AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 240 } } } }] }] },
      sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 760, bottom: 760, left: 850, right: 850 } } }, children: body }]
    });
    return D.Packer.toBlob(doc);
  }

  /* ---------------- PDF ---------------- */
  let fontsReady = null;
  async function loadFonts() {
    if (fontsReady) return fontsReady;
    fontsReady = (async () => {
      await Engine.need('pdfmake');
      const files = ['Carlito-Regular.ttf', 'Carlito-Bold.ttf', 'Carlito-Italic.ttf', 'Carlito-BoldItalic.ttf'];
      const vfs = {};
      for (const f of files) {
        const b = await (await fetch('fonts/' + f)).arrayBuffer();
        let s = ''; const u = new Uint8Array(b);
        for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
        vfs[f] = btoa(s);
      }
      pdfMake.vfs = vfs;
      pdfMake.fonts = { Carlito: { normal: 'Carlito-Regular.ttf', bold: 'Carlito-Bold.ttf', italics: 'Carlito-Italic.ttf', bolditalics: 'Carlito-BoldItalic.ttf' } };
    })().catch(e => { fontsReady = null; throw e; });
    return fontsReady;
  }

  // Scripts that the PDF font covers. Others (Arabic, Hebrew, Asian) go through the picture route.
  const latinOnly = s => !/[^\u0000-\u024F\u0300-\u036F\u0370-\u03FF\u0400-\u04FF\u1E00-\u1EFF\u2000-\u206F\u20A0-\u20CF\u2100-\u21FF\u2212\u25CF]/.test(s);

  async function pdf(cvIn) {
    const c = norm(cvIn);
    if (c.dir === 'rtl' || !latinOnly(JSON.stringify(c))) return pdfPicture(c);
    await loadFonts();
    const LINE = () => ({ canvas: [{ type: 'line', x1: 0, y1: 0, x2: 595.28 - 2 * 42.5, y2: 0, lineWidth: 0.6 }], margin: [0, 1, 0, 5] });
    const head = t => [{ text: t.toUpperCase(), bold: true, fontSize: 11.5, margin: [0, 10, 0, 1] }, LINE()];
    const row = (b, rest, when) => ({ columns: [{ width: '*', text: [{ text: b, bold: true }, ...(has(rest) ? [{ text: '  |  ' + rest }] : [])] }, ...(has(when) ? [{ width: 'auto', text: when, italics: true, alignment: 'right' }] : [])], columnGap: 8, margin: [0, 5, 0, 2] });
    const ul = items => ({ ul: items, margin: [4, 0, 0, 0], markerColor: '#000' });
    const out = [];
    out.push({ text: c.name.toUpperCase(), bold: true, fontSize: 20, alignment: 'center', margin: [0, 0, 0, 2] });
    if (has(c.title)) out.push({ text: c.title, fontSize: 11.5, alignment: 'center', margin: [0, 0, 0, 2] });
    const ct = contact(c); if (ct.length) out.push({ text: ct.join('  |  '), fontSize: 9.5, alignment: 'center', margin: [0, 0, 0, 4] });
    if (has(c.summary)) out.push(...head(c.labels.summary), { text: c.summary, alignment: 'justify' });
    const sk = c.skills.filter(g => g.items.length);
    if (sk.length) out.push(...head(c.labels.skills), ...sk.map(g => ({ text: [...(has(g.label) ? [{ text: g.label + ': ', bold: true }] : []), g.items.join('  |  ')], margin: [0, 0, 0, 2] })));
    if (c.experience.length) { out.push(...head(c.labels.experience)); c.experience.forEach(e => { out.push(row(e.title, join(e.company, e.location), dates(e.start, e.end))); if (e.bullets.length) out.push(ul(e.bullets)); }); }
    if (c.education.length) { out.push(...head(c.labels.education)); c.education.forEach(e => { out.push(row(e.degree, join(e.school, e.location), dates(e.start, e.end))); if (has(e.details)) out.push({ text: e.details }); }); }
    if (c.certifications.length) out.push(...head(c.labels.certifications), ul(c.certifications.map(x => ({ text: [{ text: x.name, bold: true }, ...(has(x.issuer) || has(x.date) ? [{ text: '  |  ' + join(x.issuer, x.date) }] : [])] }))));
    if (c.languages.length) out.push(...head(c.labels.languages), { text: c.languages.map(l => l.name + (has(l.level) ? ` (${l.level})` : '')).join('  |  ') });
    c.extras.filter(x => x.items.length).forEach(x => out.push(...head(x.heading), ul(x.items)));
    const dd = { pageSize: 'A4', pageMargins: [42.5, 38, 42.5, 38], content: out, defaultStyle: { font: 'Carlito', fontSize: 10.5, lineHeight: 1.12 }, info: { title: (c.name || 'CV') + ' CV', creator: 'HR Mastermind' } };
    return new Promise(res => pdfMake.createPdf(dd).getBlob(res));
  }

  // Right-to-left and other scripts: draw the preview page and place it in the PDF.
  async function pdfPicture(c) {
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;background:#fff';
    await Engine.need('html2canvas');
    box.innerHTML = html(c).replace('class="cvdoc', 'class="cvdoc print');
    document.body.appendChild(box);
    await document.fonts.ready;
    const canvas = await html2canvas(box.firstChild, { scale: 2, backgroundColor: '#ffffff' });
    box.remove();
    const pageH = Math.floor(canvas.width * 297 / 210), imgs = [];
    for (let y = 0; y < canvas.height; y += pageH) {
      const cut = document.createElement('canvas'); cut.width = canvas.width; cut.height = Math.min(pageH, canvas.height - y);
      cut.getContext('2d').drawImage(canvas, 0, y, canvas.width, cut.height, 0, 0, canvas.width, cut.height);
      imgs.push({ image: cut.toDataURL('image/jpeg', 0.92), width: 595.28, pageBreak: y ? 'before' : undefined });
    }
    const dd = { pageSize: 'A4', pageMargins: [0, 0, 0, 0], content: imgs, info: { title: (c.name || 'CV') + ' CV' } };
    if (!pdfMake.fonts || !pdfMake.fonts.Carlito) await loadFonts();
    dd.defaultStyle = { font: 'Carlito' };
    return new Promise(res => pdfMake.createPdf(dd).getBlob(res));
  }

  window.CVExport = { norm, html, docx, pdf, latinOnly };
})();
