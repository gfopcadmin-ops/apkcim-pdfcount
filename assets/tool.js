(function(){
  const L = CFG.labels || {};
  const m = boot();
  m.innerHTML = `<div class="card">
    <div class="drop" id="drop"><b>📄 ${esc(L.pick||'')}</b>${esc(L.pickHint||'')}</div>
    <div class="note" id="info"></div>
    <div class="err" id="err"></div>
  </div>
  <div class="card">
    <div class="result"><div class="lbl">${esc(L.pages||'')}</div><div class="big" id="big">—</div><div class="sub" id="sub"></div></div>
    <div class="stat" style="margin-top:10px">
      <div class="tile"><b id="port">—</b><span>${esc(L.portrait||'')}</span></div>
      <div class="tile"><b id="land">—</b><span>${esc(L.landscape||'')}</span></div>
      <div class="tile"><b id="fsize">—</b><span>${esc(L.fileSize||'')}</span></div>
    </div>
    <div class="note" id="encNote" style="display:none"></div>
    <button class="btn ghost" id="copy" style="margin-top:10px" disabled>${esc(L.copySummary||'')}</button>
  </div>
  <div class="card">
    <h2>${esc(L.pageList||'')}</h2>
    <div id="list"><div class="note">${esc(L.noFile||'')}</div></div>
  </div>`;
  let state = null;
  function err(msg){ const e = $('#err'); if(!msg){ e.style.display='none'; e.textContent=''; } else { e.style.display='block'; e.textContent = msg; } }
  function paperName(w, h){
    const a = Math.min(w,h), b = Math.max(w,h);
    const near = function(x,y,t){ return Math.abs(x-y) <= t; };
    if(near(a,595,3) && near(b,842,3)) return 'A4';
    if(near(a,612,3) && near(b,792,3)) return 'Letter';
    if(near(a,420,3) && near(b,595,3)) return 'A5';
    if(near(a,842,3) && near(b,1191,3)) return 'A3';
    return '';
  }
  function summary(){
    if(!state) return '';
    const lines = [state.name, state.pages + ' ' + (L.pages||''), bytes(state.bytes.byteLength), (L.portrait||'') + ': ' + state.portrait, (L.landscape||'') + ': ' + state.landscape];
    if(state.encrypted) lines.push(L.encNote||'');
    lines.push(''); lines.push((L.page||'') + ' | ' + (L.size||'') + ' | ' + (L.orientation||''));
    state.items.slice(0, 50).forEach(function(x){ lines.push(x.n + ' | ' + x.w + '×' + x.h + ' pt' + (x.paper ? ' (' + x.paper + ')' : '') + ' | ' + x.orient); });
    return lines.join('\n');
  }
  async function loadFile(f){
    err(''); $("#copy").disabled = true;
    try{
      const buf = await f.arrayBuffer();
      const { PDFDocument } = PDFLib;
      const doc = await PDFDocument.load(buf, {ignoreEncryption:true});
      const pages = doc.getPages();
      const items = pages.map(function(p, i){
        const sz = p.getSize(); let w = sz.width, h = sz.height;
        let rot = 0; try{ rot = ((p.getRotation().angle % 360) + 360) % 360; }catch(e){}
        const ew = (rot === 90 || rot === 270) ? h : w;
        const eh = (rot === 90 || rot === 270) ? w : h;
        const orient = eh >= ew ? (L.portrait||'') : (L.landscape||'');
        return {n: i + 1, w: Math.round(w), h: Math.round(h), paper: paperName(w,h), orient: orient, rot: rot};
      });
      const portrait = items.filter(function(x){ return x.orient === (L.portrait||''); }).length;
      state = {name: f.name || 'dokumen.pdf', bytes: buf, pages: items.length, items: items, portrait: portrait, landscape: items.length - portrait, encrypted: !!doc.isEncrypted};
      $('#info').textContent = state.name + ' · ' + bytes(buf.byteLength);
      $('#big').innerHTML = state.pages + '<small> ' + esc(L.pages||'') + '</small>';
      $('#sub').textContent = (state.portrait + ' ' + (L.portrait||'') + ' · ' + state.landscape + ' ' + (L.landscape||''));
      $('#port').textContent = state.portrait; $('#land').textContent = state.landscape; $('#fsize').textContent = bytes(buf.byteLength);
      const en = $('#encNote'); if(state.encrypted){ en.style.display='block'; en.textContent = L.encNote||''; } else en.style.display='none';
      const cutoff = items.slice(0, 50).map(function(x){
        return '<div class="fileitem"><span class="badge">' + esc(L.page||'') + ' ' + x.n + '</span><span class="n">' + x.w + '×' + x.h + ' pt' + (x.paper ? ' · ' + x.paper : '') + '</span><span class="badge">' + esc(x.orient) + '</span></div>';
      }).join('');
      $('#list').innerHTML = cutoff + (items.length > 50 ? '<div class="note">' + esc(L.morePages||'') + '</div>' : '');
      $('#copy').disabled = false;
    }catch(e){ state = null; $('#info').textContent = ''; $('#big').textContent = '—'; $('#sub').textContent = ''; $('#list').innerHTML = '<div class="note">' + esc(L.noFile||'') + '</div>'; err((L.badPdf||'') + ' ' + (e.message||e)); }
  }
  $('#drop').onclick = function(){ pickFiles('application/pdf', false).then(function(fs){ if(fs.length) loadFile(fs[0]); }); };
  $('#copy').onclick = function(){ if(state){ copyText(summary()); } };
  if(isDemo()){
    (async function(){
      try{
        const { PDFDocument, StandardFonts, rgb } = PDFLib;
        const d = await PDFDocument.create(); const f = await d.embedFont(StandardFonts.HelveticaBold); const fr = await d.embedFont(StandardFonts.Helvetica);
        for(let i = 1; i <= 12; i++){
          const landscape = i >= 9 && i <= 11;
          const p = d.addPage(landscape ? [842, 595] : [595, 842]);
          p.drawText('Dokumen demo - halaman ' + i, {x: 48, y: (landscape ? 500 : 760), size: 20, font: f, color: rgb(.12,.2,.38)});
          p.drawText(landscape ? 'Halaman lanskap untuk tabel lebar.' : 'Halaman potret untuk laporan tahunan.', {x: 48, y: (landscape ? 468 : 728), size: 11, font: fr, color: rgb(.35,.4,.5)});
          p.drawRectangle({x: 48, y: 160, width: landscape ? 700 : 480, height: 220, borderColor: rgb(.78,.83,.92), borderWidth: 1});
        }
        const b = await d.save();
        await loadFile(new File([b], 'laporan-tahunan.pdf', {type:'application/pdf'}));
      }catch(e){ err(String(e.message||e)); }
    })();
  }
})();
