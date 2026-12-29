/* ==========================================================================
   VINCOFER TOOLS v19 — WHEEL PRO, POMODORO PRO, OCR PDF/IMG, PROTECT PDF & PDF TO WORD
   100% Client-Side, Zero Upload, High-Craft Visual UI
   ========================================================================== */
(function () {
  "use strict";

  function track(ev, params) {
    try {
      if (typeof window.vfTrack === "function") window.vfTrack(ev, params || {});
      else if (typeof window.gtag === "function") window.gtag("event", ev, params || {});
    } catch (e) {}
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function xmlEsc(s) {
    return String(s == null ? "" : s)
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[src="' + src + '"]');
      if (existing && existing.getAttribute("data-loaded") === "1") { resolve(); return; }
      var s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = function () { s.setAttribute("data-loaded", "1"); resolve(); };
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function copyText(text, btn, okLabel) {
    if (!text) return;
    var done = function () {
      if (!btn) return;
      var orig = btn.textContent;
      btn.textContent = okLabel || "Copied!";
      setTimeout(function () { btn.textContent = orig; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text); done(); });
    } else {
      fallbackCopy(text); done();
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
  }

  function downloadBlob(blob, filename, toolName, fmt) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 250);
    if (toolName) track("file_download", { tool: toolName, format: fmt || "file" });
  }

  function bindTabs(root) {
    var btns = root.querySelectorAll(".vf-tab-btn");
    var panes = root.querySelectorAll(".vf-tab-pane");
    btns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = btn.getAttribute("data-tab");
        btns.forEach(function (b) { b.classList.toggle("active", b === btn); });
        panes.forEach(function (p) { p.style.display = p.getAttribute("data-pane") === target ? "" : "none"; });
      });
    });
  }

  function getAudioCtx() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!window.__vfAudioCtx) window.__vfAudioCtx = new Ctx();
    if (window.__vfAudioCtx.state === "suspended") {
      try { window.__vfAudioCtx.resume(); } catch (e) {}
    }
    return window.__vfAudioCtx;
  }

  function playTone(freq, dur, type, vol) {
    try {
      var ctx = getAudioCtx();
      if (!ctx) return;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.value = freq || 740;
      gain.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (dur || 0.18));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + (dur || 0.18));
    } catch (e) {}
  }

  function playWinFanfare() {
    playTone(523.25, 0.14, "triangle", 0.14);
    setTimeout(function () { playTone(659.25, 0.14, "triangle", 0.14); }, 110);
    setTimeout(function () { playTone(783.99, 0.16, "triangle", 0.15); }, 220);
    setTimeout(function () { playTone(1046.5, 0.36, "triangle", 0.16); }, 340);
  }

  // Shared valid OOXML .docx builder using JSZip (Microsoft Word / Google Docs / LibreOffice)
  async function buildDocxBlob(pagesData, docTitle) {
    if (!window.JSZip) {
      await loadScript("https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js");
    }
    var zip = new window.JSZip();
    var bodyParts = [];

    pagesData.forEach(function (pg, pIdx) {
      pg.blocks.forEach(function (blk) {
        var txt = xmlEsc(blk.text || "");
        if (!txt.trim()) return;
        if (blk.heading) {
          bodyParts.push(
            '<w:p><w:pPr><w:pStyle w:val="Heading2"/><w:spacing w:before="220" w:after="100"/></w:pPr>' +
            "<w:r><w:rPr><w:b/><w:sz w:val=\"28\"/></w:rPr><w:t xml:space=\"preserve\">" + txt + "</w:t></w:r></w:p>"
          );
        } else {
          bodyParts.push(
            '<w:p><w:pPr><w:spacing w:after="140" w:line="276" w:lineRule="auto"/></w:pPr>' +
            '<w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">' + txt + "</w:t></w:r></w:p>"
          );
        }
      });
      if (pg.pageBreakAfter && pIdx < pagesData.length - 1) {
        bodyParts.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
      }
    });

    if (!bodyParts.length) {
      bodyParts.push('<w:p><w:r><w:t xml:space="preserve"> </w:t></w:r></w:p>');
    }

    var documentXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      "<w:body>" + bodyParts.join("") +
      '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/></w:sectPr>' +
      "</w:body></w:document>";

    var stylesXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr></w:rPrDefault></w:docDefaults>' +
      '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:rPr><w:b/><w:color w:val="1E293B"/><w:sz w:val="28"/></w:rPr></w:style>' +
      "</w:styles>";

    var contentTypes =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      "</Types>";

    var relsRoot =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      "</Relationships>";

    var docRels =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      "</Relationships>";

    zip.file("[Content_Types].xml", contentTypes);
    zip.folder("_rels").file(".rels", relsRoot);
    var wordDir = zip.folder("word");
    wordDir.file("document.xml", documentXml);
    wordDir.file("styles.xml", stylesXml);
    wordDir.folder("_rels").file("document.xml.rels", docRels);

    return await zip.generateAsync({
      type: "blob",
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    });
  }

  /* ========================================================================
     1. SPINNING WHEEL PRO, NAME RAFFLE & DICE (HIGH-CRAFT STUDIO UI)
     ======================================================================== */
  function initWheelPro(root, locale, color) {
    var pt = locale === "pt";
    var STORE_HIST = "vf_wheel_history_v19";
    var STORE_LIST = "vf_wheel_list_v19";
    var defaultList = pt ? "Pizza\nHambúrguer\nJaponês\nChurrasco\nMassa\nTacos\nLanche\nAçaí" : "Pizza\nBurgers\nSushi\nTacos\nPasta\nRamen\nSalad\nBBQ";
    var savedList = "";
    var history = [];
    var removedPool = [];
    try {
      savedList = localStorage.getItem(STORE_LIST) || defaultList;
      history = JSON.parse(localStorage.getItem(STORE_HIST) || "[]");
      if (!Array.isArray(history)) history = [];
    } catch (e) { savedList = defaultList; history = []; }

    root.innerHTML =
      '<div class="vf-tabs">' +
      '  <button type="button" class="vf-tab-btn active" data-tab="wheel">🎡 ' + (pt ? "Roleta Pro" : "Wheel Pro") + "</button>" +
      '  <button type="button" class="vf-tab-btn" data-tab="raffle">🎟️ ' + (pt ? "Sorteio de Nomes" : "Name Raffle") + "</button>" +
      '  <button type="button" class="vf-tab-btn" data-tab="nums">🎲 ' + (pt ? "Números & Dado" : "Numbers & Dice") + "</button>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="wheel">' +
      '  <div class="vf-wheel-pro-grid">' +
      '    <div id="rw-stage" class="vf-wheel-stage">' +
      '      <div class="vf-stage-top">' +
      '        <span id="rw-count-pill" class="vf-stage-pill">0</span>' +
      '        <div style="display:flex;gap:6px">' +
      '          <button type="button" id="rw-sound-btn" class="vf-stage-icon" title="' + (pt ? "Som" : "Sound") + '">🔊</button>' +
      '          <button type="button" id="rw-fs-btn" class="vf-stage-icon" title="' + (pt ? "Tela Cheia" : "Fullscreen") + '">⛶</button>' +
      "        </div>" +
      "      </div>" +
      '      <div class="vf-wheel-canvas-shell">' +
      '        <div id="rw-ptr" class="vf-pro-pointer">▼</div>' +
      '        <canvas id="rw-canvas"></canvas>' +
      '        <canvas id="rw-confetti" class="vf-confetti-layer"></canvas>' +
      '        <button type="button" id="rw-center-btn" class="vf-wheel-hub">' + (pt ? "GIRAR" : "SPIN") + "</button>" +
      "      </div>" +
      '      <div id="rw-winner-card" class="vf-win-modal" style="display:none">' +
      '        <div class="vf-win-eyebrow">' + (pt ? "🏆 VENCEDOR SORTEADO" : "🏆 SELECTED WINNER") + "</div>" +
      '        <div id="rw-winner-name" class="vf-win-name"></div>' +
      '        <div class="vf-win-actions">' +
      '          <button type="button" id="rw-share-copy" class="btn btn-sm btn-outline">' + (pt ? "Copiar Resultado" : "Copy Result") + "</button>" +
      '          <button type="button" id="rw-share-wa" class="btn btn-sm btn-emerald">WhatsApp / Share</button>' +
      '          <button type="button" id="rw-share-img" class="btn btn-sm btn-blue">⬇ ' + (pt ? "Card PNG" : "Result PNG") + "</button>" +
      "        </div>" +
      "      </div>" +
      "    </div>" +
      '    <div class="vf-panel">' +
      '      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">' +
      '        <label class="field-label" style="margin:0">' + (pt ? "Participantes / Opções (1 por linha)" : "Entries (one per line)") + "</label>" +
      '        <div style="display:flex;gap:6px;flex-wrap:wrap">' +
      '          <input id="rw-import-file" type="file" accept=".txt,.csv" style="display:none">' +
      '          <button type="button" id="rw-import-btn" class="btn btn-outline btn-sm">📂 ' + (pt ? "Importar .TXT/.CSV" : "Import .TXT/.CSV") + "</button>" +
      '          <button type="button" id="rw-shuffle-btn" class="btn btn-outline btn-sm">🔀</button>' +
      "        </div>" +
      "      </div>" +
      '      <textarea id="rw-list" class="field-input" rows="8" placeholder="' + (pt ? "Cole dezenas de nomes de uma vez (1 por linha ou separados por vírgula)..." : "Paste names in bulk (one per line or comma-separated)...") + '">' + esc(savedList) + "</textarea>" +
      '      <div class="vf-preset-pills">' +
      '        <button type="button" class="vf-mini-pill" data-pre="yesno">' + (pt ? "Sim / Não" : "Yes / No") + "</button>" +
      '        <button type="button" class="vf-mini-pill" data-pre="1to10">1 – 10</button>' +
      '        <button type="button" class="vf-mini-pill" data-pre="teams">' + (pt ? "4 Equipes" : "4 Teams") + "</button>" +
      '        <button type="button" class="vf-mini-pill" id="rw-split-comma">' + (pt ? "Separar vírgulas" : "Split commas") + "</button>" +
      "      </div>" +
      '      <div style="margin-top:12px;display:flex;flex-direction:column;gap:6px">' +
      '        <label class="vf-check"><input type="checkbox" id="rw-remove"> ' + (pt ? "Remover vencedor automaticamente após girar" : "Auto-remove winner after spin") + "</label>" +
      '        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">' +
      '          <button type="button" id="rw-spin" class="btn btn-' + color + '" style="flex:1">🎡 ' + (pt ? "Girar Roleta Agora" : "Spin the Wheel") + "</button>" +
      '          <button type="button" id="rw-restore" class="btn btn-outline btn-sm" style="display:none">↺ ' + (pt ? "Restaurar removidos" : "Restore removed") + "</button>" +
      "        </div>" +
      "      </div>" +
      '      <div class="vf-hist-card">' +
      '        <div style="display:flex;justify-content:space-between;align-items:center">' +
      '          <strong style="font-size:13px">' + (pt ? "Histórico de Sorteios" : "Draw History") + ' (<span id="rw-hist-cnt">0</span>)</strong>' +
      '          <button type="button" id="rw-hist-clr" class="btn-ghost-danger" style="font-size:12px;padding:4px 8px">' + (pt ? "Limpar" : "Clear") + "</button>" +
      "        </div>" +
      '        <div id="rw-hist-list" class="vf-hist-list"></div>' +
      "      </div>" +
      "    </div>" +
      "  </div>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="raffle" style="display:none">' +
      '  <div class="vf-panel">' +
      '    <label class="field-label">' + (pt ? "Lista de Participantes (um por linha)" : "Participants List (one per line)") + "</label>" +
      '    <textarea id="rf-list" class="field-input" rows="7" placeholder="Ana\nBruno\nCarla\nDiego\nEduarda"></textarea>' +
      '    <div style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;margin-top:12px">' +
      '      <div><label class="field-label">' + (pt ? "Quantos ganhadores?" : "Number of winners?") + '</label><input id="rf-qty" type="number" min="1" max="100" value="1" class="field-input" style="max-width:120px"></div>' +
      '      <button type="button" id="rf-draw" class="btn btn-' + color + '">' + (pt ? "Sortear Agora" : "Pick Winner(s)") + "</button>" +
      '      <button type="button" id="rf-shuf" class="btn btn-outline">' + (pt ? "Embaralhar Lista" : "Shuffle List") + "</button>" +
      "    </div>" +
      '    <div id="rf-out" class="vf-result-box" style="margin-top:14px;display:none"></div>' +
      "  </div>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="nums" style="display:none">' +
      '  <div class="vf-panel">' +
      '    <div class="option-grid">' +
      '      <div><label class="field-label">' + (pt ? "Mínimo" : "Min") + '</label><input id="rn-min" type="number" value="1" class="field-input"></div>' +
      '      <div><label class="field-label">' + (pt ? "Máximo" : "Max") + '</label><input id="rn-max" type="number" value="100" class="field-input"></div>' +
      '      <div><label class="field-label">' + (pt ? "Quantidade" : "Count") + '</label><input id="rn-qty" type="number" min="1" max="50" value="1" class="field-input"></div>' +
      '      <div style="display:flex;align-items:flex-end"><label class="vf-check"><input id="rn-uniq" type="checkbox" checked> ' + (pt ? "Sem repetição" : "No duplicates") + "</label></div>" +
      "    </div>" +
      '    <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">' +
      '      <button type="button" id="rn-gen" class="btn btn-' + color + '">' + (pt ? "Gerar Números" : "Generate Numbers") + "</button>" +
      '      <button type="button" id="rn-mega" class="btn btn-emerald">' + (pt ? "Surpresinha Mega-Sena (6/60)" : "6/60 Lottery Pick") + "</button>" +
      '      <button type="button" id="rn-dice" class="btn btn-outline">' + (pt ? "Jogar Dado (D6)" : "Roll 6-Sided Die") + "</button>" +
      "    </div>" +
      '    <div id="rn-out" class="vf-num-balls" style="margin-top:16px"></div>' +
      "  </div>" +
      "</div>";

    bindTabs(root);

    var canvas = document.getElementById("rw-canvas");
    var ctx = canvas.getContext("2d");
    var confC = document.getElementById("rw-confetti");
    var confCtx = confC.getContext("2d");
    var listEl = document.getElementById("rw-list");
    var ptrEl = document.getElementById("rw-ptr");
    var PALETTE = ["#2563eb", "#059669", "#e11d48", "#d97706", "#7c3aed", "#0891b2", "#db2777", "#4f46e5", "#0d9488", "#ea580c"];
    var angle = 0;
    var spinning = false;
    var soundOn = true;
    var lastSliceIdx = -1;
    var lastWinner = "";

    function getItems() {
      return listEl.value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    }

    function saveState() {
      try {
        localStorage.setItem(STORE_LIST, listEl.value);
        localStorage.setItem(STORE_HIST, JSON.stringify(history.slice(0, 40)));
      } catch (e) {}
    }

    function renderHistory() {
      document.getElementById("rw-hist-cnt").textContent = history.length;
      var el = document.getElementById("rw-hist-list");
      if (!history.length) {
        el.innerHTML = '<div style="font-size:12.5px;color:var(--text-light);padding:8px 0">' + (pt ? "Nenhum sorteio registrado ainda." : "No draws recorded yet.") + "</div>";
        return;
      }
      el.innerHTML = history.slice(0, 20).map(function (h, i) {
        return '<div class="vf-hist-row"><span><strong>#' + (history.length - i) + "</strong> " + esc(h.winner) + '</span><span style="font-size:11.5px;color:var(--text-light)">' + esc(h.time) + "</span></div>";
      }).join("");
    }

    function drawWheel() {
      var items = getItems();
      document.getElementById("rw-count-pill").textContent = items.length + (pt ? " opções" : " items");
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var size = 350;
      if (canvas.width !== size * dpr) {
        canvas.width = size * dpr;
        canvas.height = size * dpr;
        canvas.style.width = size + "px";
        canvas.style.height = size + "px";
        confC.width = size;
        confC.height = size;
      }
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, size, size);

      var cx = size / 2, cy = size / 2, r = size / 2 - 14;
      // Outer metallic ring
      ctx.beginPath();
      ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
      var ringGrad = ctx.createLinearGradient(0, 0, size, size);
      ringGrad.addColorStop(0, "#334155");
      ringGrad.addColorStop(0.5, "#94a3b8");
      ringGrad.addColorStop(1, "#1e293b");
      ctx.fillStyle = ringGrad;
      ctx.fill();

      if (!items.length) {
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = "#1e293b"; ctx.fill();
        ctx.restore();
        return;
      }

      var arc = (Math.PI * 2) / items.length;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      items.forEach(function (item, i) {
        var a0 = i * arc;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r, a0, a0 + arc);
        ctx.closePath();
        ctx.fillStyle = PALETTE[i % PALETTE.length];
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "rgba(255,255,255,0.85)";
        ctx.stroke();

        // Text
        ctx.save();
        ctx.rotate(a0 + arc / 2);
        ctx.textAlign = "right";
        ctx.fillStyle = "#ffffff";
        var fsz = items.length > 20 ? 10 : (items.length > 12 ? 12 : 14);
        ctx.font = "700 " + fsz + "px -apple-system, BlinkMacSystemFont, sans-serif";
        ctx.shadowColor = "rgba(0,0,0,0.35)";
        ctx.shadowBlur = 3;
        var label = item.length > 19 ? item.slice(0, 18) + "…" : item;
        ctx.fillText(label, r - 16, fsz / 3);
        ctx.restore();

        // Rim peg dot
        var px = Math.cos(a0) * (r + 4);
        var py = Math.sin(a0) * (r + 4);
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fillStyle = "#f8fafc";
        ctx.fill();
      });

      // Subtle glossy highlight
      var gloss = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 10, 0, 0, r);
      gloss.addColorStop(0, "rgba(255,255,255,0.16)");
      gloss.addColorStop(1, "rgba(0,0,0,0.12)");
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = gloss;
      ctx.fill();

      ctx.restore();
      ctx.restore();
    }

    function launchConfetti() {
      var parts = [];
      for (var i = 0; i < 65; i++) {
        parts.push({
          x: confC.width / 2,
          y: confC.height / 2,
          vx: (Math.random() - 0.5) * 11,
          vy: (Math.random() - 0.85) * 11,
          size: 4 + Math.random() * 5,
          col: PALETTE[i % PALETTE.length],
          life: 1
        });
      }
      function step() {
        confCtx.clearRect(0, 0, confC.width, confC.height);
        var alive = false;
        parts.forEach(function (p) {
          p.x += p.vx; p.y += p.vy; p.vy += 0.24; p.life -= 0.018;
          if (p.life > 0) {
            alive = true;
            confCtx.globalAlpha = Math.max(0, p.life);
            confCtx.fillStyle = p.col;
            confCtx.fillRect(p.x, p.y, p.size, p.size * 0.65);
          }
        });
        confCtx.globalAlpha = 1;
        if (alive) requestAnimationFrame(step);
        else confCtx.clearRect(0, 0, confC.width, confC.height);
      }
      requestAnimationFrame(step);
    }

    function startSpin() {
      var items = getItems();
      if (spinning || items.length < 2) return;
      spinning = true;
      document.getElementById("rw-winner-card").style.display = "none";
      track("process_started", { tool: "random_wheel", count: items.length });
      var vel = 0.36 + Math.random() * 0.26;
      var arc = (Math.PI * 2) / items.length;

      function frame() {
        angle += vel;
        vel *= 0.986;
        drawWheel();
        var norm = (((-Math.PI / 2 - angle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        var curIdx = Math.floor(norm / arc) % items.length;
        if (curIdx !== lastSliceIdx) {
          lastSliceIdx = curIdx;
          if (soundOn) playTone(420 + (curIdx % 5) * 35, 0.035, "triangle", 0.06);
          ptrEl.style.transform = "translateX(-50%) rotate(-14deg)";
          setTimeout(function () { ptrEl.style.transform = "translateX(-50%) rotate(0deg)"; }, 45);
        }
        if (vel > 0.0022) {
          requestAnimationFrame(frame);
        } else {
          spinning = false;
          var winner = items[curIdx];
          lastWinner = winner;
          document.getElementById("rw-winner-name").textContent = winner;
          document.getElementById("rw-winner-card").style.display = "block";
          if (soundOn) playWinFanfare();
          launchConfetti();
          history.unshift({ winner: winner, time: new Date().toLocaleTimeString(pt ? "pt-BR" : "en-US", { hour: "2-digit", minute: "2-digit" }) });
          if (document.getElementById("rw-remove").checked) {
            removedPool.push(winner);
            items.splice(curIdx, 1);
            listEl.value = items.join("\n");
            document.getElementById("rw-restore").style.display = "";
          }
          saveState();
          renderHistory();
          drawWheel();
          track("process_success", { tool: "random_wheel" });
        }
      }
      requestAnimationFrame(frame);
    }

    document.getElementById("rw-spin").onclick = startSpin;
    document.getElementById("rw-center-btn").onclick = startSpin;
    listEl.addEventListener("input", function () { saveState(); drawWheel(); });

    document.getElementById("rw-sound-btn").onclick = function () {
      soundOn = !soundOn;
      this.textContent = soundOn ? "🔊" : "🔇";
    };
    document.getElementById("rw-fs-btn").onclick = function () {
      var st = document.getElementById("rw-stage");
      if (!document.fullscreenElement) {
        if (st.requestFullscreen) st.requestFullscreen();
      } else if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    };

    document.getElementById("rw-import-btn").onclick = function () { document.getElementById("rw-import-file").click(); };
    document.getElementById("rw-import-file").onchange = async function () {
      if (!this.files || !this.files[0]) return;
      track("file_selected", { tool: "random_wheel", file_count: 1 });
      var txt = await this.files[0].text();
      var lines = txt.split(/[\r\n,;]+/).map(function (s) { return s.replace(/^["']|["']$/g, "").trim(); }).filter(Boolean);
      if (lines.length) {
        listEl.value = lines.join("\n");
        saveState();
        drawWheel();
      }
      this.value = "";
    };

    document.getElementById("rw-shuffle-btn").onclick = function () {
      var arr = getItems();
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
      listEl.value = arr.join("\n");
      saveState(); drawWheel();
    };

    document.getElementById("rw-split-comma").onclick = function () {
      var parts = listEl.value.split(/[\r\n,;]+/).map(function (s) { return s.trim(); }).filter(Boolean);
      listEl.value = parts.join("\n");
      saveState(); drawWheel();
    };

    root.querySelectorAll("[data-pre]").forEach(function (b) {
      b.onclick = function () {
        var k = b.getAttribute("data-pre");
        if (k === "yesno") listEl.value = pt ? "Sim\nNão\nSim\nNão\nSim\nNão" : "Yes\nNo\nYes\nNo\nYes\nNo";
        else if (k === "1to10") listEl.value = "1\n2\n3\n4\n5\n6\n7\n8\n9\n10";
        else if (k === "teams") listEl.value = pt ? "Equipe Azul\nEquipe Verde\nEquipe Vermelha\nEquipe Amarela" : "Blue Team\nGreen Team\nRed Team\nGold Team";
        saveState(); drawWheel();
      };
    });

    document.getElementById("rw-restore").onclick = function () {
      if (!removedPool.length) return;
      var cur = getItems();
      listEl.value = cur.concat(removedPool).join("\n");
      removedPool = [];
      this.style.display = "none";
      saveState(); drawWheel();
    };

    document.getElementById("rw-hist-clr").onclick = function () {
      history = []; saveState(); renderHistory();
    };

    document.getElementById("rw-share-copy").onclick = function () {
      var msg = (pt ? "🏆 Sorteado na Roleta Vincofer: " : "🏆 Winner on Vincofer Wheel: ") + lastWinner + " (vincofer.com)";
      copyText(msg, this, pt ? "Copiado!" : "Copied!");
    };
    document.getElementById("rw-share-wa").onclick = function () {
      var msg = (pt ? "🏆 Sorteado na Roleta Vincofer: " : "🏆 Winner on Vincofer Wheel: ") + lastWinner + " — https://vincofer.com/" + (pt ? "sorteio-roleta-online/" : "random-picker-wheel/");
      if (navigator.share) {
        navigator.share({ title: "Vincofer Wheel", text: msg }).catch(function () {});
      } else {
        window.open("https://wa.me/?text=" + encodeURIComponent(msg), "_blank", "noopener");
      }
    };
    document.getElementById("rw-share-img").onclick = function () {
      var c = document.createElement("canvas");
      c.width = 1080; c.height = 600;
      var g = c.getContext("2d");
      var bg = g.createLinearGradient(0, 0, 1080, 600);
      bg.addColorStop(0, "#0f172a"); bg.addColorStop(1, "#1e1b4b");
      g.fillStyle = bg; g.fillRect(0, 0, 1080, 600);
      g.strokeStyle = "rgba(129, 140, 248, 0.45)"; g.lineWidth = 4; g.strokeRect(28, 28, 1024, 544);
      g.fillStyle = "#a5b4fc"; g.font = "700 28px sans-serif"; g.textAlign = "center";
      g.fillText(pt ? "RESULTADO DO SORTEIO • VINCOFER.COM" : "RAFFLE WINNER • VINCOFER.COM", 540, 150);
      g.fillStyle = "#ffffff"; g.font = "900 72px sans-serif";
      g.fillText(lastWinner.slice(0, 24), 540, 325);
      g.fillStyle = "#94a3b8"; g.font = "500 24px sans-serif";
      g.fillText(new Date().toLocaleString(pt ? "pt-BR" : "en-US"), 540, 440);
      c.toBlob(function (bl) { downloadBlob(bl, "sorteio-vincofer.png", "random_wheel", "png"); }, "image/png");
    };

    // Raffle tab
    document.getElementById("rf-draw").onclick = function () {
      var items = document.getElementById("rf-list").value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
      if (!items.length) return;
      var qty = Math.min(items.length, Math.max(1, parseInt(document.getElementById("rf-qty").value, 10) || 1));
      var pool = items.slice(), picks = [];
      for (var i = 0; i < qty; i++) picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      var out = document.getElementById("rf-out");
      out.style.display = "block";
      out.innerHTML = "<strong>" + (pt ? "🏆 Ganhador(es):" : "🏆 Picked Winner(s):") + "</strong><ol style='margin:8px 0 0;padding-left:20px'>" + picks.map(function (p) { return "<li><strong>" + esc(p) + "</strong></li>"; }).join("") + "</ol>";
      if (soundOn) playWinFanfare();
      track("process_success", { tool: "random_raffle", count: qty });
    };
    document.getElementById("rf-shuf").onclick = function () {
      var items = document.getElementById("rf-list").value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
      for (var i = items.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = items[i]; items[i] = items[j]; items[j] = t; }
      document.getElementById("rf-list").value = items.join("\n");
    };

    // Numbers & Dice tab
    function showBalls(arr) {
      document.getElementById("rn-out").innerHTML = arr.map(function (n) { return '<span class="vf-ball">' + esc(n) + "</span>"; }).join("");
    }
    document.getElementById("rn-gen").onclick = function () {
      var mn = parseInt(document.getElementById("rn-min").value, 10) || 0;
      var mx = parseInt(document.getElementById("rn-max").value, 10) || 100;
      if (mx < mn) { var tmp = mn; mn = mx; mx = tmp; }
      var qty = Math.min(50, Math.max(1, parseInt(document.getElementById("rn-qty").value, 10) || 1));
      var uniq = document.getElementById("rn-uniq").checked;
      var res = [];
      if (uniq && (mx - mn + 1) >= qty) {
        var set = {};
        while (res.length < qty) { var v = Math.floor(Math.random() * (mx - mn + 1)) + mn; if (!set[v]) { set[v] = true; res.push(v); } }
      } else {
        for (var i = 0; i < qty; i++) res.push(Math.floor(Math.random() * (mx - mn + 1)) + mn);
      }
      showBalls(res);
      track("process_success", { tool: "random_numbers" });
    };
    document.getElementById("rn-mega").onclick = function () {
      var set = {}, res = [];
      while (res.length < 6) { var v = Math.floor(Math.random() * 60) + 1; if (!set[v]) { set[v] = true; res.push(v); } }
      res.sort(function (a, b) { return a - b; });
      showBalls(res.map(function (n) { return String(n).padStart(2, "0"); }));
    };
    document.getElementById("rn-dice").onclick = function () {
      var faces = ["⚀ 1", "⚁ 2", "⚂ 3", "⚃ 4", "⚄ 5", "⚅ 6"];
      showBalls([faces[Math.floor(Math.random() * 6)]]);
    };

    renderHistory();
    drawWheel();
  }

  /* ========================================================================
     2. POMODORO PRO & STOPWATCH (CIRCULAR SVG RING, AMBIENT NOISE, FULLSCREEN, STORAGE)
     ======================================================================== */
  function initPomodoroPro(root, locale, color) {
    var pt = locale === "pt";
    var origTitle = document.title;
    var STORE_CFG = "vf_pomo_cfg_v19";
    var STORE_LOG = "vf_pomo_log_v19";

    var cfg = { focus: 25, shortB: 5, longB: 15, cyclesBeforeLong: 4, autoNext: false, chime: "bell", ambient: "off" };
    var logs = [];
    try {
      var sc = JSON.parse(localStorage.getItem(STORE_CFG) || "null");
      if (sc) Object.assign(cfg, sc);
      var sl = JSON.parse(localStorage.getItem(STORE_LOG) || "[]");
      if (Array.isArray(sl)) logs = sl;
    } catch (e) {}

    root.innerHTML =
      '<div class="vf-tabs">' +
      '  <button type="button" class="vf-tab-btn active" data-tab="pomo">🍅 Pomodoro Pro</button>' +
      '  <button type="button" class="vf-tab-btn" data-tab="sw">⏱️ ' + (pt ? "Cronômetro" : "Stopwatch") + "</button>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="pomo">' +
      '  <div id="pm-stage" class="vf-pomo-stage theme-focus">' +
      '    <div class="vf-stage-top">' +
      '      <div class="vf-pomo-modes">' +
      '        <button type="button" class="vf-pomo-mode active" data-phase="focus">' + (pt ? "Foco" : "Focus") + "</button>" +
      '        <button type="button" class="vf-pomo-mode" data-phase="shortB">' + (pt ? "Pausa Curta" : "Short Break") + "</button>" +
      '        <button type="button" class="vf-pomo-mode" data-phase="longB">' + (pt ? "Pausa Longa" : "Long Break") + "</button>" +
      "      </div>" +
      '      <button type="button" id="pm-fs" class="vf-stage-icon" title="' + (pt ? "Modo Tela Cheia" : "Fullscreen Focus") + '">⛶</button>' +
      "    </div>" +
      '    <input id="pm-task" class="vf-pomo-task-input" placeholder="' + (pt ? "No que você vai focar nesta sessão? (opcional)" : "What are you focusing on? (optional)") + '">' +
      '    <div class="vf-ring-wrap">' +
      '      <svg class="vf-ring-svg" viewBox="0 0 240 240">' +
      '        <circle class="vf-ring-bg" cx="120" cy="120" r="106"></circle>' +
      '        <circle id="pm-ring" class="vf-ring-fg" cx="120" cy="120" r="106" stroke-dasharray="666" stroke-dashoffset="0"></circle>' +
      "      </svg>" +
      '      <div class="vf-ring-center">' +
      '        <div id="pm-disp" class="vf-pomo-clock">25:00</div>' +
      '        <div id="pm-dots" class="vf-pomo-dots"></div>' +
      "      </div>" +
      "    </div>" +
      '    <div class="vf-pomo-controls">' +
      '      <button type="button" id="pm-toggle" class="btn btn-lg vf-pomo-main-btn">▶ ' + (pt ? "Iniciar Foco" : "Start Focus") + "</button>" +
      '      <button type="button" id="pm-reset" class="vf-stage-icon" title="' + (pt ? "Reiniciar" : "Reset") + '">↺</button>' +
      '      <button type="button" id="pm-skip" class="vf-stage-icon" title="' + (pt ? "Próximo ciclo" : "Skip phase") + '">⏭</button>' +
      "    </div>" +
      "  </div>" +
      '  <div class="vf-split-grid" style="margin-top:16px">' +
      '    <div class="vf-panel">' +
      '      <strong style="display:block;margin-bottom:10px;font-size:14.5px">⚙️ ' + (pt ? "Ciclos, Alarme & Som Ambiente" : "Cycles, Alert & Ambient Sound") + "</strong>" +
      '      <div class="option-grid">' +
      '        <div><label class="field-label">' + (pt ? "Foco (min)" : "Focus (min)") + '</label><input id="pm-c-f" type="number" min="1" max="120" value="' + cfg.focus + '" class="field-input"></div>' +
      '        <div><label class="field-label">' + (pt ? "Pausa Curta (min)" : "Short Break") + '</label><input id="pm-c-s" type="number" min="1" max="60" value="' + cfg.shortB + '" class="field-input"></div>' +
      '        <div><label class="field-label">' + (pt ? "Pausa Longa (min)" : "Long Break") + '</label><input id="pm-c-l" type="number" min="1" max="90" value="' + cfg.longB + '" class="field-input"></div>' +
      '        <div><label class="field-label">' + (pt ? "Ciclos p/ Pausa Longa" : "Cycles to Long Break") + '</label><input id="pm-c-n" type="number" min="2" max="8" value="' + cfg.cyclesBeforeLong + '" class="field-input"></div>' +
      '        <div><label class="field-label">' + (pt ? "Som do Alarme" : "Alert Chime") + '</label><select id="pm-chime" class="field-input"><option value="bell">' + (pt ? "Sino Suave" : "Soft Bell") + '</option><option value="beep">' + (pt ? "Bip Digital" : "Digital Beep") + '</option><option value="mute">' + (pt ? "Silencioso" : "Muted") + "</option></select></div>" +
      '        <div><label class="field-label">' + (pt ? "Som Ambiente (Foco)" : "Ambient Noise") + '</label><select id="pm-amb" class="field-input"><option value="off">' + (pt ? "Desligado" : "Off") + '</option><option value="brown">' + (pt ? "Ruído Marrom (Chuva grave)" : "Brown Noise (Deep Focus)") + '</option><option value="white">' + (pt ? "Ruído Branco Suave" : "Soft White Noise") + "</option></select></div>" +
      "      </div>" +
      '      <label class="vf-check" style="margin-top:10px"><input type="checkbox" id="pm-auto"' + (cfg.autoNext ? " checked" : "") + "> " + (pt ? "Iniciar próxima fase automaticamente" : "Auto-start next phase") + "</label>" +
      "    </div>" +
      '    <div class="vf-panel">' +
      '      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
      '        <strong style="font-size:14.5px">📊 ' + (pt ? "Histórico de Sessões" : "Session History") + "</strong>" +
      '        <button type="button" id="pm-log-clr" class="btn-ghost-danger" style="font-size:12px;padding:4px 8px">' + (pt ? "Limpar" : "Clear") + "</button>" +
      "      </div>" +
      '      <div id="pm-stats" class="vf-stats-bar" style="margin-bottom:10px"></div>' +
      '      <div id="pm-log-list" class="vf-hist-list" style="max-height:210px"></div>' +
      "    </div>" +
      "  </div>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="sw" style="display:none">' +
      '  <div class="vf-pomo-stage theme-long" style="padding:32px 20px">' +
      '    <div id="sw-disp" class="vf-pomo-clock" style="margin:10px 0 22px">00:00.00</div>' +
      '    <div class="vf-pomo-controls">' +
      '      <button type="button" id="sw-start" class="btn btn-lg vf-pomo-main-btn">▶ ' + (pt ? "Iniciar" : "Start") + "</button>" +
      '      <button type="button" id="sw-lap" class="btn btn-outline" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.3)">🏁 ' + (pt ? "Volta (Lap)" : "Lap") + "</button>" +
      '      <button type="button" id="sw-reset" class="vf-stage-icon">↺</button>' +
      "    </div>" +
      "  </div>" +
      '  <div id="sw-laps-box" class="vf-panel" style="margin-top:14px;display:none">' +
      '    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><strong>' + (pt ? "Voltas Registradas" : "Recorded Laps") + '</strong><button type="button" id="sw-cp" class="btn btn-outline btn-sm">' + (pt ? "Copiar Voltas" : "Copy Laps") + "</button></div>" +
      '    <ol id="sw-laps" style="margin:0;padding-left:22px;font-family:monospace;font-size:14px;line-height:1.8"></ol>' +
      "  </div>" +
      "</div>";

    bindTabs(root);

    document.getElementById("pm-chime").value = cfg.chime;
    document.getElementById("pm-amb").value = cfg.ambient;

    var phase = "focus"; // focus | shortB | longB
    var totalSec = cfg.focus * 60;
    var remSec = totalSec;
    var timerId = null;
    var completedInRound = 0;
    var ambNode = null;
    var CIRC = 2 * Math.PI * 106; // ~666

    function stopAmbient() {
      if (ambNode) {
        try { ambNode.source.stop(); ambNode.gain.disconnect(); } catch (e) {}
        ambNode = null;
      }
    }

    function startAmbient(mode) {
      stopAmbient();
      if (!mode || mode === "off") return;
      try {
        var ctx = getAudioCtx();
        if (!ctx) return;
        var len = ctx.sampleRate * 2;
        var buf = ctx.createBuffer(1, len, ctx.sampleRate);
        var data = buf.getChannelData(0);
        var last = 0;
        for (var i = 0; i < len; i++) {
          var white = Math.random() * 2 - 1;
          if (mode === "brown") {
            data[i] = (last + 0.02 * white) / 1.02;
            last = data[i];
            data[i] *= 2.8;
          } else {
            data[i] = white * 0.25;
          }
        }
        var src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        var gain = ctx.createGain();
        gain.gain.value = mode === "brown" ? 0.14 : 0.04;
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start();
        ambNode = { source: src, gain: gain };
      } catch (e) {}
    }

    function playChime() {
      if (cfg.chime === "mute") return;
      if (cfg.chime === "beep") {
        playTone(880, 0.12, "square", 0.08);
        setTimeout(function () { playTone(880, 0.12, "square", 0.08); }, 180);
      } else {
        playTone(659.25, 0.35, "sine", 0.14);
        setTimeout(function () { playTone(880, 0.5, "sine", 0.15); }, 280);
      }
    }

    function saveAll() {
      try {
        localStorage.setItem(STORE_CFG, JSON.stringify(cfg));
        localStorage.setItem(STORE_LOG, JSON.stringify(logs.slice(0, 50)));
      } catch (e) {}
    }

    function renderLogs() {
      var todayKey = new Date().toDateString();
      var todayFocus = logs.filter(function (l) { return l.phase === "focus" && l.day === todayKey; });
      var mins = todayFocus.reduce(function (a, b) { return a + (b.mins || 0); }, 0);
      document.getElementById("pm-stats").innerHTML =
        "<span><strong>" + todayFocus.length + "</strong> " + (pt ? "ciclos hoje" : "sessions today") + "</span>" +
        "<span><strong>" + mins + " min</strong> " + (pt ? "em foco" : "focused") + "</span>";
      var el = document.getElementById("pm-log-list");
      if (!logs.length) {
        el.innerHTML = '<div style="font-size:12.5px;color:var(--text-light);padding:8px 0">' + (pt ? "Conclua um ciclo para registrar no histórico." : "Complete a session to log it here.") + "</div>";
        return;
      }
      el.innerHTML = logs.slice(0, 20).map(function (l) {
        var icon = l.phase === "focus" ? "🍅" : "☕";
        return '<div class="vf-hist-row"><span>' + icon + " <strong>" + l.mins + "m</strong>" + (l.task ? " — " + esc(l.task) : "") + '</span><span style="font-size:11.5px;color:var(--text-light)">' + esc(l.time) + "</span></div>";
      }).join("");
    }

    function updateDisplay() {
      var m = String(Math.floor(remSec / 60)).padStart(2, "0");
      var s = String(remSec % 60).padStart(2, "0");
      document.getElementById("pm-disp").textContent = m + ":" + s;
      var frac = totalSec > 0 ? (1 - remSec / totalSec) : 0;
      document.getElementById("pm-ring").setAttribute("stroke-dashoffset", String((frac * CIRC).toFixed(1)));
      if (timerId) document.title = m + ":" + s + " • Vincofer Pomodoro";
      else document.title = origTitle;

      var dots = "";
      for (var i = 0; i < cfg.cyclesBeforeLong; i++) {
        dots += '<span class="vf-pdot' + (i < completedInRound ? " done" : "") + '"></span>';
      }
      document.getElementById("pm-dots").innerHTML = dots;
    }

    function setPhase(nextPhase, autoRun) {
      clearInterval(timerId); timerId = null;
      stopAmbient();
      phase = nextPhase;
      totalSec = (phase === "focus" ? cfg.focus : (phase === "shortB" ? cfg.shortB : cfg.longB)) * 60;
      remSec = totalSec;
      var stage = document.getElementById("pm-stage");
      stage.className = "vf-pomo-stage " + (phase === "focus" ? "theme-focus" : (phase === "shortB" ? "theme-short" : "theme-long"));
      root.querySelectorAll(".vf-pomo-mode").forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-phase") === phase); });
      document.getElementById("pm-toggle").textContent = "▶ " + (pt ? "Iniciar" : "Start");
      updateDisplay();
      if (autoRun) toggleRun();
    }

    function finishPhase() {
      clearInterval(timerId); timerId = null;
      stopAmbient();
      playChime();
      var task = document.getElementById("pm-task").value.trim();
      var mins = Math.round(totalSec / 60);
      logs.unshift({
        phase: phase,
        mins: mins,
        task: task,
        day: new Date().toDateString(),
        time: new Date().toLocaleTimeString(pt ? "pt-BR" : "en-US", { hour: "2-digit", minute: "2-digit" })
      });
      saveAll();
      renderLogs();
      track("process_success", { tool: "pomodoro", phase: phase, mins: mins });

      if (phase === "focus") {
        completedInRound++;
        if (completedInRound >= cfg.cyclesBeforeLong) {
          completedInRound = 0;
          setPhase("longB", cfg.autoNext);
        } else {
          setPhase("shortB", cfg.autoNext);
        }
      } else {
        setPhase("focus", cfg.autoNext);
      }
    }

    function toggleRun() {
      var btn = document.getElementById("pm-toggle");
      if (timerId) {
        clearInterval(timerId); timerId = null;
        stopAmbient();
        btn.textContent = "▶ " + (pt ? "Continuar" : "Resume");
        updateDisplay();
      } else {
        track("process_started", { tool: "pomodoro", phase: phase });
        if (phase === "focus" && cfg.ambient !== "off") startAmbient(cfg.ambient);
        btn.textContent = "⏸ " + (pt ? "Pausar" : "Pause");
        timerId = setInterval(function () {
          remSec--;
          updateDisplay();
          if (remSec <= 0) finishPhase();
        }, 1000);
        updateDisplay();
      }
    }

    root.querySelectorAll(".vf-pomo-mode").forEach(function (b) {
      b.onclick = function () { setPhase(b.getAttribute("data-phase"), false); };
    });
    document.getElementById("pm-toggle").onclick = toggleRun;
    document.getElementById("pm-reset").onclick = function () { setPhase(phase, false); };
    document.getElementById("pm-skip").onclick = function () {
      if (phase === "focus") setPhase("shortB", false);
      else setPhase("focus", false);
    };
    document.getElementById("pm-fs").onclick = function () {
      var st = document.getElementById("pm-stage");
      if (!document.fullscreenElement) { if (st.requestFullscreen) st.requestFullscreen(); }
      else if (document.exitFullscreen) document.exitFullscreen();
    };

    function syncCfg() {
      cfg.focus = Math.max(1, Math.min(120, parseInt(document.getElementById("pm-c-f").value, 10) || 25));
      cfg.shortB = Math.max(1, Math.min(60, parseInt(document.getElementById("pm-c-s").value, 10) || 5));
      cfg.longB = Math.max(1, Math.min(90, parseInt(document.getElementById("pm-c-l").value, 10) || 15));
      cfg.cyclesBeforeLong = Math.max(2, Math.min(8, parseInt(document.getElementById("pm-c-n").value, 10) || 4));
      cfg.chime = document.getElementById("pm-chime").value;
      cfg.ambient = document.getElementById("pm-amb").value;
      cfg.autoNext = document.getElementById("pm-auto").checked;
      saveAll();
      if (!timerId) setPhase(phase, false);
      else if (phase === "focus") {
        if (cfg.ambient !== "off") startAmbient(cfg.ambient);
        else stopAmbient();
      }
    }
    ["pm-c-f", "pm-c-s", "pm-c-l", "pm-c-n", "pm-chime", "pm-amb", "pm-auto"].forEach(function (id) {
      document.getElementById(id).onchange = syncCfg;
    });
    document.getElementById("pm-log-clr").onclick = function () { logs = []; saveAll(); renderLogs(); };

    // Stopwatch
    var swStart = 0, swAcc = 0, swInt = null, laps = [];
    function fmtSw(ms) {
      var m = String(Math.floor(ms / 60000)).padStart(2, "0");
      var s = String(Math.floor((ms % 60000) / 1000)).padStart(2, "0");
      var cs = String(Math.floor((ms % 1000) / 10)).padStart(2, "0");
      return m + ":" + s + "." + cs;
    }
    document.getElementById("sw-start").onclick = function () {
      if (swInt) {
        swAcc += Date.now() - swStart;
        clearInterval(swInt); swInt = null;
        this.textContent = "▶ " + (pt ? "Continuar" : "Resume");
      } else {
        swStart = Date.now();
        this.textContent = "⏸ " + (pt ? "Pausar" : "Pause");
        swInt = setInterval(function () { document.getElementById("sw-disp").textContent = fmtSw(swAcc + (Date.now() - swStart)); }, 31);
      }
    };
    document.getElementById("sw-lap").onclick = function () {
      var t = swInt ? swAcc + (Date.now() - swStart) : swAcc;
      if (!t) return;
      laps.push(fmtSw(t));
      document.getElementById("sw-laps-box").style.display = "block";
      document.getElementById("sw-laps").innerHTML = laps.map(function (l) { return "<li>" + l + "</li>"; }).join("");
    };
    document.getElementById("sw-reset").onclick = function () {
      clearInterval(swInt); swInt = null; swAcc = 0; laps = [];
      document.getElementById("sw-disp").textContent = "00:00.00";
      document.getElementById("sw-start").textContent = "▶ " + (pt ? "Iniciar" : "Start");
      document.getElementById("sw-laps-box").style.display = "none";
    };
    document.getElementById("sw-cp").onclick = function () {
      copyText(laps.map(function (l, i) { return "#" + (i + 1) + " — " + l; }).join("\n"), this, pt ? "Copiado!" : "Copied!");
    };

    renderLogs();
    setPhase("focus", false);
  }

  /* ========================================================================
     3. OCR PDF & IMAGE TO TEXT (TESSERACT.JS v5 + PDF.JS + EXPORT .TXT/.DOCX)
     ======================================================================== */
  function initOcrTool(root, locale, color) {
    var pt = locale === "pt";
    var curFile = null;

    root.innerHTML =
      '<div class="vf-split-grid">' +
      '  <div class="vf-panel">' +
      '    <input id="oc-in" type="file" accept="application/pdf,.pdf,image/*,.heic,.heif" style="display:none">' +
      '    <div id="oc-dz" class="dropzone" style="padding:32px 16px">' +
      '      <div class="drop-icon icon-' + color + '">🔍</div>' +
      '      <button type="button" class="btn btn-' + color + '">' + (pt ? "Selecionar PDF ou Imagem" : "Select PDF or Image") + "</button>" +
      '      <p id="oc-fname" class="drop-hint">' + (pt ? "PDF escaneado, JPG, PNG, WebP ou HEIC — 100% local." : "Scanned PDF, JPG, PNG, WebP, or HEIC — 100% local.") + "</p>" +
      "    </div>" +
      '    <div class="option-grid" style="margin-top:14px">' +
      '      <div><label class="field-label">' + (pt ? "Idioma do Documento" : "Document Language") + '</label><select id="oc-lang" class="field-input">' +
      '        <option value="por"' + (pt ? " selected" : "") + ">Português (por)</option>" +
      '        <option value="eng"' + (pt ? "" : " selected") + ">English (eng)</option>" +
      '        <option value="por+eng">Português + English</option>' +
      '        <option value="spa">Español (spa)</option>' +
      '        <option value="fra">Français (fra)</option>' +
      '        <option value="deu">Deutsch (deu)</option>' +
      '        <option value="ita">Italiano (ita)</option>' +
      "      </select></div>" +
      '      <div><label class="field-label">' + (pt ? "Máx. páginas (PDF)" : "Max PDF pages") + '</label><input id="oc-maxp" type="number" min="1" max="30" value="10" class="field-input"></div>' +
      "    </div>" +
      '    <button type="button" id="oc-run" class="btn btn-lg btn-' + color + '" style="width:100%;margin-top:14px" disabled>✨ ' + (pt ? "Extrair Texto (OCR)" : "Run OCR Extraction") + "</button>" +
      '    <div id="oc-prog-wrap" style="display:none;margin-top:14px">' +
      '      <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-bottom:6px"><span id="oc-status"></span><span id="oc-pct">0%</span></div>' +
      '      <div class="vf-prog-track"><div id="oc-bar" class="vf-prog-fill"></div></div>' +
      "    </div>" +
      '    <div id="oc-prev-box" style="margin-top:14px;display:none;text-align:center"><img id="oc-prev" style="max-width:100%;max-height:220px;border-radius:10px;border:1px solid var(--border)"></div>' +
      "  </div>" +
      '  <div class="vf-panel">' +
      '    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
      '      <label class="field-label" style="margin:0">' + (pt ? "Texto Extraído (Editável)" : "Extracted Text (Editable)") + "</label>" +
      '      <span id="oc-wc" style="font-size:12px;color:var(--text-light)">0 ' + (pt ? "palavras" : "words") + "</span>" +
      "    </div>" +
      '    <textarea id="oc-out" class="field-input" rows="13" placeholder="' + (pt ? "O texto reconhecido aparecerá aqui..." : "Recognized text will appear here...") + '"></textarea>' +
      '    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">' +
      '      <button type="button" id="oc-cp" class="btn btn-' + color + ' btn-sm">' + (pt ? "Copiar Texto" : "Copy Text") + "</button>" +
      '      <button type="button" id="oc-txt" class="btn btn-outline btn-sm">⬇ .TXT</button>' +
      '      <button type="button" id="oc-docx" class="btn btn-blue btn-sm">⬇ Word (.DOCX)</button>' +
      "    </div>" +
      "  </div>" +
      "</div>";

    var dz = document.getElementById("oc-dz"), inp = document.getElementById("oc-in");
    var runBtn = document.getElementById("oc-run"), outTa = document.getElementById("oc-out");

    function updateWc() {
      var w = outTa.value.trim() ? outTa.value.trim().split(/\s+/).length : 0;
      document.getElementById("oc-wc").textContent = w + (pt ? " palavras" : " words");
    }
    outTa.oninput = updateWc;

    function pickFile(f) {
      curFile = f;
      track("file_selected", { tool: "ocr-tool", file_count: 1 });
      document.getElementById("oc-fname").innerHTML = "<strong>" + esc(f.name) + "</strong> (" + (f.size / 1024).toFixed(0) + " KB)";
      runBtn.disabled = false;
      if (f.type && f.type.indexOf("image/") === 0) {
        var u = URL.createObjectURL(f);
        var im = document.getElementById("oc-prev");
        im.onload = function () { URL.revokeObjectURL(u); };
        im.src = u;
        document.getElementById("oc-prev-box").style.display = "block";
      } else {
        document.getElementById("oc-prev-box").style.display = "none";
      }
    }

    dz.onclick = function () { inp.click(); };
    dz.ondragover = function (e) { e.preventDefault(); dz.classList.add("dragover"); };
    dz.ondragleave = function () { dz.classList.remove("dragover"); };
    dz.ondrop = function (e) { e.preventDefault(); dz.classList.remove("dragover"); if (e.dataTransfer.files[0]) pickFile(e.dataTransfer.files[0]); };
    inp.onchange = function () { if (inp.files[0]) pickFile(inp.files[0]); };

    function setProg(msg, pct) {
      document.getElementById("oc-prog-wrap").style.display = "block";
      document.getElementById("oc-status").textContent = msg;
      var p = Math.max(0, Math.min(100, Math.round(pct)));
      document.getElementById("oc-pct").textContent = p + "%";
      document.getElementById("oc-bar").style.width = p + "%";
    }

    runBtn.onclick = async function () {
      if (!curFile) return;
      runBtn.disabled = true;
      var lang = document.getElementById("oc-lang").value;
      var maxPages = Math.max(1, Math.min(30, parseInt(document.getElementById("oc-maxp").value, 10) || 10));
      track("process_started", { tool: "ocr-tool", lang: lang });
      outTa.value = "";
      try {
        setProg(pt ? "Carregando motor Tesseract.js (1ª vez baixa o idioma)..." : "Loading Tesseract.js OCR engine...", 8);
        if (!window.Tesseract) {
          await loadScript("https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js");
        }
        var isPdf = curFile.type === "application/pdf" || /\.pdf$/i.test(curFile.name);
        var imagesToScan = [];

        if (isPdf) {
          if (window.pdfjsLib && !window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
          }
          setProg(pt ? "Renderizando páginas do PDF..." : "Rendering PDF pages...", 15);
          var ab = await curFile.arrayBuffer();
          var pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(ab) }).promise;
          var totalP = Math.min(pdf.numPages, maxPages);
          for (var p = 1; p <= totalP; p++) {
            var page = await pdf.getPage(p);
            var vp = page.getViewport({ scale: 2.0 });
            var c = document.createElement("canvas");
            c.width = Math.round(vp.width); c.height = Math.round(vp.height);
            await page.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
            imagesToScan.push({ label: (pt ? "Página " : "Page ") + p, src: c });
          }
        } else {
          var srcBlob = curFile;
          if (/\.hei[cf]$/i.test(curFile.name)) {
            if (!window.heic2any) await loadScript("https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js");
            var conv = await window.heic2any({ blob: curFile, toType: "image/jpeg", quality: 0.92 });
            srcBlob = Array.isArray(conv) ? conv[0] : conv;
          }
          imagesToScan.push({ label: pt ? "Imagem" : "Image", src: srcBlob });
        }

        var worker = await window.Tesseract.createWorker(lang, 1, {
          logger: function (m) {
            if (m && m.status && typeof m.progress === "number") {
              setProg(m.status + "...", 20 + m.progress * 75);
            }
          }
        });

        var chunks = [];
        for (var idx = 0; idx < imagesToScan.length; idx++) {
          setProg((pt ? "Lendo " : "Scanning ") + imagesToScan[idx].label + " (" + (idx + 1) + "/" + imagesToScan.length + ")...", 20 + (idx / imagesToScan.length) * 75);
          var res = await worker.recognize(imagesToScan[idx].src);
          var txt = (res && res.data && res.data.text ? res.data.text : "").trim();
          if (imagesToScan.length > 1) chunks.push("--- " + imagesToScan[idx].label + " ---\n" + txt);
          else chunks.push(txt);
          outTa.value = chunks.join("\n\n");
          updateWc();
        }
        await worker.terminate();
        setProg(pt ? "Concluído!" : "Done!", 100);
        track("process_success", { tool: "ocr-tool", pages: imagesToScan.length });
      } catch (err) {
        track("process_error", { tool: "ocr-tool", error_code: "ocr_failed" });
        setProg(pt ? "Erro ao processar OCR. Verifique o arquivo." : "OCR failed. Check the file and try again.", 0);
      } finally {
        runBtn.disabled = false;
      }
    };

    document.getElementById("oc-cp").onclick = function () { copyText(outTa.value, this, pt ? "Copiado!" : "Copied!"); };
    document.getElementById("oc-txt").onclick = function () {
      if (!outTa.value.trim()) return;
      var base = curFile ? curFile.name.replace(/\.[^.]+$/, "") : "ocr";
      downloadBlob(new Blob([outTa.value], { type: "text/plain;charset=utf-8" }), base + "-ocr.txt", "ocr-tool", "txt");
    };
    document.getElementById("oc-docx").onclick = async function () {
      if (!outTa.value.trim()) return;
      var base = curFile ? curFile.name.replace(/\.[^.]+$/, "") : "ocr";
      var paras = outTa.value.split(/\n{2,}/).map(function (p) { return { text: p.replace(/\n/g, " "), heading: false }; });
      var blob = await buildDocxBlob([{ blocks: paras, pageBreakAfter: false }], base);
      downloadBlob(blob, base + "-ocr.docx", "ocr-tool", "docx");
    };
  }

  /* ========================================================================
     4. PROTECT & UNLOCK PDF (TRUE AES-256 CLIENT-SIDE VIA @cantoo/pdf-lib)
     ======================================================================== */
  function initProtectPdfTool(root, locale, color) {
    var pt = locale === "pt";
    var fileProtect = null;
    var fileUnlock = null;

    root.innerHTML =
      '<div class="vf-tabs">' +
      '  <button type="button" class="vf-tab-btn active" data-tab="lock">🔒 ' + (pt ? "Proteger PDF com Senha" : "Protect PDF (AES-256)") + "</button>" +
      '  <button type="button" class="vf-tab-btn" data-tab="unlock">🔓 ' + (pt ? "Remover Senha do PDF" : "Unlock PDF (With Password)") + "</button>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="lock">' +
      '  <div class="vf-split-grid">' +
      '    <div class="vf-panel">' +
      '      <input id="pr-in" type="file" accept="application/pdf,.pdf" style="display:none">' +
      '      <div id="pr-dz" class="dropzone" style="padding:36px 16px">' +
      '        <div class="drop-icon icon-' + color + '">🔒</div>' +
      '        <button type="button" class="btn btn-' + color + '">' + (pt ? "Selecionar PDF para Proteger" : "Select PDF to Protect") + "</button>" +
      '        <p id="pr-fname" class="drop-hint">' + (pt ? "Criptografia AES-256 local no navegador — sua senha nunca sai do aparelho." : "Local AES-256 encryption in your browser — your password never leaves your device.") + "</p>" +
      "      </div>" +
      '      <div class="vf-sec-badge" style="margin-top:14px">' +
      '        <strong>🛡️ ' + (pt ? "Criptografia real (sem transformar em imagem)" : "True PDF Encryption (Preserves Vector Text)") + "</strong>" +
      '        <span>' + (pt ? "Mantém textos selecionáveis, links e qualidade original do PDF usando @cantoo/pdf-lib." : "Keeps selectable text, vector graphics, and exact layout intact via @cantoo/pdf-lib.") + "</span>" +
      "      </div>" +
      "    </div>" +
      '    <div class="vf-panel">' +
      '      <label class="field-label">' + (pt ? "Senha para Abrir o PDF" : "Open Password (Required to View)") + "</label>" +
      '      <div style="display:flex;gap:6px"><input id="pr-pw1" type="password" class="field-input" placeholder="' + (pt ? "Digite uma senha forte..." : "Enter a strong password...") + '"><button type="button" id="pr-eye" class="btn btn-outline btn-sm">👁</button></div>' +
      '      <div class="vf-pw-meter"><div id="pr-meter-bar" class="vf-pw-fill"></div></div>' +
      '      <div id="pr-meter-txt" class="vf-hint" style="margin-top:4px"></div>' +
      '      <div style="margin-top:12px"><label class="field-label">' + (pt ? "Confirmar Senha" : "Confirm Password") + '</label><input id="pr-pw2" type="password" class="field-input" placeholder="' + (pt ? "Repita a senha..." : "Re-enter password...") + '"></div>' +
      '      <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border)">' +
      '        <label class="field-label">' + (pt ? "Permissões do Leitor" : "Reader Permissions") + "</label>" +
      '        <div style="display:flex;flex-direction:column;gap:4px">' +
      '          <label class="vf-check"><input type="checkbox" id="pr-allow-print" checked> ' + (pt ? "Permitir impressão em alta resolução" : "Allow high-resolution printing") + "</label>" +
      '          <label class="vf-check"><input type="checkbox" id="pr-allow-copy"> ' + (pt ? "Permitir copiar texto e imagens" : "Allow copying text & images") + "</label>" +
      '          <label class="vf-check"><input type="checkbox" id="pr-allow-edit"> ' + (pt ? "Permitir edição, anotações e formulários" : "Allow editing, annotations & forms") + "</label>" +
      "        </div>" +
      "      </div>" +
      '      <div id="pr-err" class="alert-error" style="display:none;margin-top:12px"></div>' +
      '      <button type="button" id="pr-go" class="btn btn-lg btn-' + color + '" style="width:100%;margin-top:16px">🔒 ' + (pt ? "Proteger e Baixar PDF" : "Encrypt & Download PDF") + "</button>" +
      '      <p class="vf-hint" style="margin-top:8px">' + (pt ? "⚠️ Guarde sua senha com segurança: como nada é salvo em servidor, não existe recuperação se você esquecê-la." : "⚠️ Save your password safely: because nothing is stored on any server, forgotten passwords cannot be recovered.") + "</p>" +
      "    </div>" +
      "  </div>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="unlock" style="display:none">' +
      '  <div class="vf-panel">' +
      '    <input id="ul-in" type="file" accept="application/pdf,.pdf" style="display:none">' +
      '    <div id="ul-dz" class="dropzone" style="padding:28px 16px">' +
      '      <div class="drop-icon icon-emerald">🔓</div>' +
      '      <button type="button" class="btn btn-emerald">' + (pt ? "Selecionar PDF Protegido" : "Select Protected PDF") + "</button>" +
      '      <p id="ul-fname" class="drop-hint">' + (pt ? "Remova a senha de um PDF do qual você já possui a senha autorizada." : "Remove password protection from a PDF when you already know its password.") + "</p>" +
      "    </div>" +
      '    <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">' +
      '      <div style="flex:1;min-width:220px"><label class="field-label">' + (pt ? "Senha Atual do PDF (deixe em branco p/ remover apenas restrição de dono)" : "Current PDF Password (leave blank for owner-only restrictions)") + '</label><input id="ul-pw" type="password" class="field-input"></div>' +
      '      <button type="button" id="ul-go" class="btn btn-emerald">🔓 ' + (pt ? "Desbloquear e Baixar" : "Unlock & Download") + "</button>" +
      "    </div>" +
      '    <div id="ul-err" class="alert-error" style="display:none;margin-top:12px"></div>' +
      "  </div>" +
      "</div>";

    bindTabs(root);

    async function ensureCantooLib() {
      if (window.PDFLib && window.PDFLib.PDFDocument && typeof window.PDFLib.PDFDocument.prototype.encrypt === "function") return;
      try {
        await loadScript("https://cdn.jsdelivr.net/npm/@cantoo/pdf-lib@2.11.1/dist/pdf-lib.min.js");
      } catch (e) {
        await loadScript("https://cdn.jsdelivr.net/npm/@cantoo/pdf-lib@2/dist/pdf-lib.min.js");
      }
    }

    function bindDrop(dzId, inpId, cb) {
      var dz = document.getElementById(dzId), inp = document.getElementById(inpId);
      dz.onclick = function () { inp.click(); };
      dz.ondragover = function (e) { e.preventDefault(); dz.classList.add("dragover"); };
      dz.ondragleave = function () { dz.classList.remove("dragover"); };
      dz.ondrop = function (e) { e.preventDefault(); dz.classList.remove("dragover"); if (e.dataTransfer.files[0]) cb(e.dataTransfer.files[0]); };
      inp.onchange = function () { if (inp.files[0]) cb(inp.files[0]); };
    }

    bindDrop("pr-dz", "pr-in", function (f) {
      fileProtect = f;
      track("file_selected", { tool: "protect-pdf", file_count: 1 });
      document.getElementById("pr-fname").innerHTML = "<strong>" + esc(f.name) + "</strong> (" + (f.size / 1024).toFixed(0) + " KB)";
    });
    bindDrop("ul-dz", "ul-in", function (f) {
      fileUnlock = f;
      track("file_selected", { tool: "unlock-pdf", file_count: 1 });
      document.getElementById("ul-fname").innerHTML = "<strong>" + esc(f.name) + "</strong> (" + (f.size / 1024).toFixed(0) + " KB)";
    });

    var pw1 = document.getElementById("pr-pw1"), pw2 = document.getElementById("pr-pw2");
    document.getElementById("pr-eye").onclick = function () {
      var t = pw1.type === "password" ? "text" : "password";
      pw1.type = t; pw2.type = t;
    };
    pw1.oninput = function () {
      var v = pw1.value, score = 0;
      if (v.length >= 6) score++;
      if (v.length >= 10) score++;
      if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
      if (/\d/.test(v)) score++;
      if (/[^A-Za-z0-9]/.test(v)) score++;
      var bar = document.getElementById("pr-meter-bar");
      var txt = document.getElementById("pr-meter-txt");
      var pct = Math.min(100, score * 20);
      bar.style.width = pct + "%";
      bar.style.background = score <= 2 ? "#e11d48" : (score === 3 ? "#d97706" : "#059669");
      txt.textContent = !v ? "" : (score <= 2 ? (pt ? "Senha fraca" : "Weak password") : (score === 3 ? (pt ? "Senha média" : "Moderate password") : (pt ? "Senha forte ✓" : "Strong password ✓")));
    };

    document.getElementById("pr-go").onclick = async function () {
      var err = document.getElementById("pr-err");
      err.style.display = "none";
      if (!fileProtect) { err.textContent = pt ? "Selecione um arquivo PDF primeiro." : "Please select a PDF file first."; err.style.display = "block"; return; }
      if (!pw1.value) { err.textContent = pt ? "Digite uma senha para proteger o PDF." : "Enter a password to protect the PDF."; err.style.display = "block"; return; }
      if (pw1.value !== pw2.value) { err.textContent = pt ? "As duas senhas não conferem." : "Passwords do not match."; err.style.display = "block"; return; }

      var btn = this, orig = btn.textContent;
      btn.disabled = true; btn.textContent = pt ? "Criptografando PDF..." : "Encrypting PDF...";
      track("process_started", { tool: "protect-pdf" });
      try {
        await ensureCantooLib();
        var bytes = new Uint8Array(await fileProtect.arrayBuffer());
        var doc = await window.PDFLib.PDFDocument.load(bytes);
        var allowPrint = document.getElementById("pr-allow-print").checked;
        var allowCopy = document.getElementById("pr-allow-copy").checked;
        var allowEdit = document.getElementById("pr-allow-edit").checked;
        doc.encrypt({
          userPassword: pw1.value,
          ownerPassword: pw1.value,
          permissions: {
            printing: allowPrint ? "highResolution" : false,
            modifying: allowEdit,
            copying: allowCopy,
            annotating: allowEdit,
            fillingForms: allowEdit,
            contentAccessibility: true,
            documentAssembly: allowEdit
          }
        });
        var outBytes = await doc.save();
        var base = fileProtect.name.replace(/\.pdf$/i, "");
        track("process_success", { tool: "protect-pdf" });
        downloadBlob(new Blob([outBytes], { type: "application/pdf" }), base + "-protected.pdf", "protect-pdf", "pdf");
      } catch (e) {
        track("process_error", { tool: "protect-pdf", error_code: "encrypt_failed" });
        var msg = String(e && e.message || "");
        if (/encrypt/i.test(msg)) {
          err.textContent = pt ? "Este PDF já possui senha. Use a aba 'Remover Senha' primeiro para desbloqueá-lo antes de aplicar uma nova senha." : "This PDF is already encrypted. Unlock it first in the Unlock tab before setting a new password.";
        } else {
          err.textContent = pt ? "Não foi possível criptografar este PDF (PDFs no padrão arquivístico PDF/A ou corrompidos podem recusar senha)." : "Could not encrypt this PDF (archival PDF/A or malformed files may not support encryption).";
        }
        err.style.display = "block";
      } finally {
        btn.disabled = false; btn.textContent = orig;
      }
    };

    document.getElementById("ul-go").onclick = async function () {
      var err = document.getElementById("ul-err");
      err.style.display = "none";
      if (!fileUnlock) { err.textContent = pt ? "Selecione o PDF protegido." : "Please select the protected PDF."; err.style.display = "block"; return; }
      var btn = this, orig = btn.textContent;
      btn.disabled = true; btn.textContent = pt ? "Desbloqueando..." : "Unlocking...";
      track("process_started", { tool: "unlock-pdf" });
      try {
        await ensureCantooLib();
        var bytes = new Uint8Array(await fileUnlock.arrayBuffer());
        var doc = await window.PDFLib.PDFDocument.load(bytes, { password: document.getElementById("ul-pw").value });
        var outBytes = await doc.save();
        var base = fileUnlock.name.replace(/\.pdf$/i, "");
        track("process_success", { tool: "unlock-pdf" });
        downloadBlob(new Blob([outBytes], { type: "application/pdf" }), base + "-unlocked.pdf", "unlock-pdf", "pdf");
      } catch (e) {
        track("process_error", { tool: "unlock-pdf", error_code: "wrong_password" });
        err.textContent = pt ? "Senha incorreta ou método de criptografia não suportado." : "Incorrect password or unsupported encryption method.";
        err.style.display = "block";
      } finally {
        btn.disabled = false; btn.textContent = orig;
      }
    };
  }

  /* ========================================================================
     5. PDF TO WORD (.DOCX) — STRUCTURED TEXT EXTRACTION + REAL OOXML BUILDER
     ======================================================================== */
  function initPdfToWordTool(root, locale, color) {
    var pt = locale === "pt";
    var curFile = null;
    var extractedPages = [];

    root.innerHTML =
      '<div class="vf-split-grid">' +
      '  <div class="vf-panel">' +
      '    <input id="pw-in" type="file" accept="application/pdf,.pdf" style="display:none">' +
      '    <div id="pw-dz" class="dropzone" style="padding:36px 16px">' +
      '      <div class="drop-icon icon-' + color + '">📝</div>' +
      '      <button type="button" class="btn btn-' + color + '">' + (pt ? "Selecionar PDF para Converter em Word" : "Select PDF to Convert to Word") + "</button>" +
      '      <p id="pw-fname" class="drop-hint">' + (pt ? "Gera arquivo .DOCX editável real direto no navegador — sem upload." : "Builds a real editable .DOCX file locally in your browser — zero upload.") + "</p>" +
      "    </div>" +
      '    <div style="margin-top:14px;display:flex;flex-direction:column;gap:4px">' +
      '      <label class="vf-check"><input type="checkbox" id="pw-headings" checked> ' + (pt ? "Detectar títulos e subtítulos automaticamente" : "Auto-detect headings by font size") + "</label>" +
      '      <label class="vf-check"><input type="checkbox" id="pw-breaks" checked> ' + (pt ? "Preservar quebras de página entre folhas" : "Keep page breaks between PDF pages") + "</label>" +
      "    </div>" +
      '    <button type="button" id="pw-go" class="btn btn-lg btn-' + color + '" style="width:100%;margin-top:14px" disabled>📝 ' + (pt ? "Converter para Word (.DOCX)" : "Convert to Word (.DOCX)") + "</button>" +
      '    <div id="pw-scan-warn" class="vf-sec-badge" style="display:none;margin-top:14px;background:#fffbeb;border-color:#fde68a;color:#92400e">' +
      '      <strong>⚠️ ' + (pt ? "Este PDF parece ser escaneado (imagem)" : "This PDF looks like a scanned image") + "</strong>" +
      '      <span>' + (pt ? 'Encontramos pouco ou nenhum texto selecionável. Use nossa ferramenta <a href="../ocr-pdf-imagem-para-texto/" style="color:#1d4ed8;font-weight:800;text-decoration:underline">OCR PDF → Texto / Word</a> para ler imagens escaneadas.' : 'Very little selectable text was found. Use our <a href="../ocr-pdf-image-to-text/" style="color:#1d4ed8;font-weight:800;text-decoration:underline">OCR PDF to Text / Word</a> tool for scanned documents.') + "</span>" +
      "    </div>" +
      "  </div>" +
      '  <div class="vf-panel">' +
      '    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
      '      <label class="field-label" style="margin:0">' + (pt ? "Prévia do Conteúdo Extraído" : "Extracted Document Preview") + "</label>" +
      '      <span id="pw-meta" style="font-size:12px;color:var(--text-light)"></span>' +
      "    </div>" +
      '    <div id="pw-preview" class="vf-doc-preview">' + (pt ? "Selecione um PDF para visualizar os parágrafos detectados e baixar em .DOCX." : "Select a PDF to preview detected headings & paragraphs and download as .DOCX.") + "</div>" +
      '    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">' +
      '      <button type="button" id="pw-dl-docx" class="btn btn-blue btn-sm" style="display:none">⬇ ' + (pt ? "Baixar Word (.DOCX)" : "Download Word (.DOCX)") + "</button>" +
      '      <button type="button" id="pw-dl-txt" class="btn btn-outline btn-sm" style="display:none">⬇ .TXT</button>' +
      "    </div>" +
      "  </div>" +
      "</div>";

    var dz = document.getElementById("pw-dz"), inp = document.getElementById("pw-in");
    var goBtn = document.getElementById("pw-go");

    function pick(f) {
      curFile = f;
      track("file_selected", { tool: "pdf-to-word", file_count: 1 });
      document.getElementById("pw-fname").innerHTML = "<strong>" + esc(f.name) + "</strong> (" + (f.size / 1024).toFixed(0) + " KB)";
      document.getElementById("pw-scan-warn").style.display = "none";
      goBtn.disabled = false;
    }
    dz.onclick = function () { inp.click(); };
    dz.ondragover = function (e) { e.preventDefault(); dz.classList.add("dragover"); };
    dz.ondragleave = function () { dz.classList.remove("dragover"); };
    dz.ondrop = function (e) { e.preventDefault(); dz.classList.remove("dragover"); if (e.dataTransfer.files[0]) pick(e.dataTransfer.files[0]); };
    inp.onchange = function () { if (inp.files[0]) pick(inp.files[0]); };

    goBtn.onclick = async function () {
      if (!curFile) return;
      var orig = goBtn.textContent;
      goBtn.disabled = true; goBtn.textContent = pt ? "Extraindo texto e montando .DOCX..." : "Extracting text & building .DOCX...";
      track("process_started", { tool: "pdf-to-word" });
      try {
        if (window.pdfjsLib && !window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        }
        var ab = await curFile.arrayBuffer();
        var pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(ab) }).promise;
        var detectHead = document.getElementById("pw-headings").checked;
        var keepBreaks = document.getElementById("pw-breaks").checked;

        extractedPages = [];
        var totalChars = 0;
        var allFontSizes = [];

        // First pass: collect lines per page with y coordinates & font heights
        var rawPages = [];
        for (var p = 1; p <= pdf.numPages; p++) {
          var page = await pdf.getPage(p);
          var tc = await page.getTextContent();
          var linesMap = [];
          tc.items.forEach(function (it) {
            if (!it.str) return;
            var y = Math.round(it.transform[5] / 3) * 3;
            var x = it.transform[4];
            var h = Math.abs(it.height || it.transform[0] || 11);
            if (it.str.trim()) allFontSizes.push(h);
            var row = linesMap.find(function (r) { return Math.abs(r.y - y) <= 4; });
            if (!row) { row = { y: y, h: h, parts: [] }; linesMap.push(row); }
            row.h = Math.max(row.h, h);
            row.parts.push({ x: x, str: it.str });
          });
          linesMap.sort(function (a, b) { return b.y - a.y; });
          rawPages.push(linesMap);
        }

        // Median font size for heading detection
        allFontSizes.sort(function (a, b) { return a - b; });
        var medSize = allFontSizes.length ? allFontSizes[Math.floor(allFontSizes.length / 2)] : 11;

        rawPages.forEach(function (lines) {
          var blocks = [];
          var curPara = "";
          var prevY = null;
          lines.forEach(function (row) {
            row.parts.sort(function (a, b) { return a.x - b.x; });
            var lineText = row.parts.map(function (ptItem) { return ptItem.str; }).join(" ").replace(/\s+/g, " ").trim();
            if (!lineText) return;
            totalChars += lineText.length;
            var isHeading = detectHead && row.h >= medSize * 1.28 && lineText.length <= 120;
            var bigGap = prevY !== null && Math.abs(prevY - row.y) > row.h * 1.8;
            if (isHeading) {
              if (curPara) { blocks.push({ text: curPara, heading: false }); curPara = ""; }
              blocks.push({ text: lineText, heading: true });
            } else if (bigGap) {
              if (curPara) blocks.push({ text: curPara, heading: false });
              curPara = lineText;
            } else {
              curPara = curPara ? (curPara + " " + lineText) : lineText;
            }
            prevY = row.y;
          });
          if (curPara) blocks.push({ text: curPara, heading: false });
          extractedPages.push({ blocks: blocks, pageBreakAfter: keepBreaks });
        });

        document.getElementById("pw-meta").textContent = pdf.numPages + (pt ? " pág. • " : " pg • ") + totalChars + " chars";

        if (totalChars < 25) {
          document.getElementById("pw-scan-warn").style.display = "block";
        } else {
          document.getElementById("pw-scan-warn").style.display = "none";
        }

        // Render clean preview
        var prevHtml = extractedPages.map(function (pg, i) {
          var inner = pg.blocks.map(function (b) {
            return b.heading ? ("<h4>" + esc(b.text) + "</h4>") : ("<p>" + esc(b.text) + "</p>");
          }).join("");
          return '<div class="vf-doc-pg"><span class="vf-doc-pg-num">' + (pt ? "Página " : "Page ") + (i + 1) + "</span>" + (inner || "<em>—</em>") + "</div>";
        }).join("");
        document.getElementById("pw-preview").innerHTML = prevHtml;
        document.getElementById("pw-dl-docx").style.display = "";
        document.getElementById("pw-dl-txt").style.display = "";

        var blob = await buildDocxBlob(extractedPages, curFile.name);
        var base = curFile.name.replace(/\.pdf$/i, "");
        track("process_success", { tool: "pdf-to-word", pages: pdf.numPages });
        downloadBlob(blob, base + ".docx", "pdf-to-word", "docx");
      } catch (err) {
        track("process_error", { tool: "pdf-to-word", error_code: "convert_failed" });
        document.getElementById("pw-preview").innerHTML = '<div class="alert-error">' + (pt ? "Não foi possível ler este PDF (verifique se está protegido por senha)." : "Could not read this PDF (check if it is password-protected).") + "</div>";
      } finally {
        goBtn.disabled = false; goBtn.textContent = orig;
      }
    };

    document.getElementById("pw-dl-docx").onclick = async function () {
      if (!extractedPages.length) return;
      var blob = await buildDocxBlob(extractedPages, curFile ? curFile.name : "document");
      var base = curFile ? curFile.name.replace(/\.pdf$/i, "") : "document";
      downloadBlob(blob, base + ".docx", "pdf-to-word", "docx");
    };
    document.getElementById("pw-dl-txt").onclick = function () {
      if (!extractedPages.length) return;
      var txt = extractedPages.map(function (pg) { return pg.blocks.map(function (b) { return b.text; }).join("\n\n"); }).join("\n\n---\n\n");
      var base = curFile ? curFile.name.replace(/\.pdf$/i, "") : "document";
      downloadBlob(new Blob([txt], { type: "text/plain;charset=utf-8" }), base + ".txt", "pdf-to-word", "txt");
    };
  }

  /* ========================================================================
     BOOTSTRAP
     ======================================================================== */
  window.addEventListener("DOMContentLoaded", function () {
    var root = document.getElementById("v19-workspace");
    if (!root) return;
    var engine = root.getAttribute("data-engine");
    var locale = root.getAttribute("data-locale") === "pt" ? "pt" : "en";
    var color = root.getAttribute("data-color") || "indigo";

    track("tool_open", { tool: engine, locale: locale });

    if (engine === "wheel-pro") initWheelPro(root, locale, color);
    else if (engine === "pomodoro-pro") initPomodoroPro(root, locale, color);
    else if (engine === "ocr-tool") initOcrTool(root, locale, color);
    else if (engine === "protect-pdf") initProtectPdfTool(root, locale, color);
    else if (engine === "pdf-to-word") initPdfToWordTool(root, locale, color);
  });
})();
