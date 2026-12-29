/* ==========================================================================
   VINCOFER TOOLS v17 — CROP, RECEIPT PDF, EDIT PDF, QR/BARCODE SCANNER,
   HOURS CALC, MY IP, DNS LOOKUP, WHOIS/RDAP, WHATSAPP LINK & IG ANALYZER
   100% Client-Side, Zero Backend, Privacy-First
   ========================================================================== */
(function () {
  "use strict";

  function track(eventName, params) {
    try {
      if (typeof window.vfTrack === "function") {
        window.vfTrack(eventName, params || {});
      } else if (typeof window.gtag === "function") {
        window.gtag("event", eventName, params || {});
      }
    } catch (e) {}
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = resolve;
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
      fallbackCopy(text);
      done();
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

  function downloadBlob(blob, filename, toolName, formatName) {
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
    if (toolName) track("file_download", { tool: toolName, format: formatName || "file" });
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

  function localTodayISO() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  /* ========================================================================
     1. CROP, ROTATE & FLIP IMAGE (INTERACTIVE CANVAS + PRESETS)
     ======================================================================== */
  function initCropTool(root, locale, color) {
    var pt = locale === "pt";
    var state = {
      img: null,
      fileName: "image",
      rot: 0,
      flipH: false,
      flipV: false,
      ratio: 0,
      targetW: 0,
      targetH: 0,
      crop: { x: 0.1, y: 0.1, w: 0.8, h: 0.8 }, // normalized 0..1 on transformed canvas
      dragging: null,
      startPt: null,
      startCrop: null
    };

    var PRESETS = [
      { id: "free", label: pt ? "Livre" : "Free", ratio: 0, w: 0, h: 0 },
      { id: "ig-sq", label: "Instagram 1:1 (1080×1080)", ratio: 1, w: 1080, h: 1080 },
      { id: "ig-pt", label: "Instagram 4:5 (1080×1350)", ratio: 4 / 5, w: 1080, h: 1350 },
      { id: "story", label: "Stories/Reels 9:16 (1080×1920)", ratio: 9 / 16, w: 1080, h: 1920 },
      { id: "yt", label: "YouTube 16:9 (1280×720)", ratio: 16 / 9, w: 1280, h: 720 },
      { id: "r43", label: "4:3", ratio: 4 / 3, w: 0, h: 0 },
      { id: "r32", label: "3:2", ratio: 3 / 2, w: 0, h: 0 }
    ];

    function buildTransformedSource() {
      var img = state.img;
      var swap = state.rot % 180 !== 0;
      var cw = swap ? img.naturalHeight : img.naturalWidth;
      var ch = swap ? img.naturalWidth : img.naturalHeight;
      var off = document.createElement("canvas");
      off.width = cw;
      off.height = ch;
      var ctx = off.getContext("2d");
      ctx.translate(cw / 2, ch / 2);
      ctx.rotate((state.rot * Math.PI) / 180);
      ctx.scale(state.flipH ? -1 : 1, state.flipV ? -1 : 1);
      ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      return off;
    }

    function applyRatio(ratio) {
      state.ratio = ratio;
      if (!state.img || !ratio) return;
      var src = buildTransformedSource();
      var imgAspect = src.width / src.height;
      // Normalized box ratio in pixel space: (w * src.width) / (h * src.height) = ratio -> w / h = ratio / imgAspect
      var normRatio = ratio / imgAspect;
      var w = 0.85, h = w / normRatio;
      if (h > 0.85) { h = 0.85; w = h * normRatio; }
      if (w > 0.95) { w = 0.95; h = w / normRatio; }
      state.crop = { x: (1 - w) / 2, y: (1 - h) / 2, w: w, h: h };
    }

    function renderDropzone() {
      root.innerHTML =
        '<input id="cr-in" type="file" accept="image/*,.heic,.heif" style="display:none">' +
        '<div id="cr-dz" class="dropzone">' +
        '  <div class="drop-icon icon-' + color + '">✂️</div>' +
        '  <button type="button" class="btn btn-lg btn-' + color + '">' + (pt ? "Selecionar Imagem para Recortar" : "Select Image to Crop") + "</button>" +
        '  <p class="drop-hint">' + (pt ? "JPG, PNG, WebP ou HEIC — arraste ou clique. 100% local no navegador." : "JPG, PNG, WebP, or HEIC — drop or click. 100% local in your browser.") + "</p>" +
        "</div>";
      var dz = document.getElementById("cr-dz");
      var inp = document.getElementById("cr-in");
      dz.onclick = function () { inp.click(); };
      dz.ondragover = function (e) { e.preventDefault(); dz.classList.add("dragover"); };
      dz.ondragleave = function () { dz.classList.remove("dragover"); };
      dz.ondrop = function (e) {
        e.preventDefault(); dz.classList.remove("dragover");
        if (e.dataTransfer.files && e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]);
      };
      inp.onchange = function () { if (inp.files && inp.files[0]) loadFile(inp.files[0]); };
    }

    async function loadFile(file) {
      track("file_selected", { tool: "crop-image", file_count: 1 });
      state.fileName = (file.name || "image").replace(/\.[^.]+$/, "");
      root.innerHTML = '<div class="progress-box"><strong>' + (pt ? "Carregando imagem..." : "Loading image...") + "</strong></div>";
      try {
        var blob = file;
        if (/\.hei[cf]$/i.test(file.name) || (file.type && file.type.indexOf("heic") !== -1)) {
          if (!window.heic2any) await loadScript("https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js");
          var conv = await window.heic2any({ blob: file, toType: "image/jpeg", quality: 0.92 });
          blob = Array.isArray(conv) ? conv[0] : conv;
        }
        var url = URL.createObjectURL(blob);
        var img = new Image();
        img.onload = function () {
          URL.revokeObjectURL(url);
          state.img = img;
          state.rot = 0; state.flipH = false; state.flipV = false;
          state.ratio = 0; state.targetW = 0; state.targetH = 0;
          state.crop = { x: 0.08, y: 0.08, w: 0.84, h: 0.84 };
          renderEditor();
        };
        img.onerror = function () {
          URL.revokeObjectURL(url);
          track("process_error", { tool: "crop-image", error_code: "decode_failed" });
          renderDropzone();
        };
        img.src = url;
      } catch (e) {
        track("process_error", { tool: "crop-image", error_code: "load_failed" });
        renderDropzone();
      }
    }

    function renderEditor() {
      var presetBtns = PRESETS.map(function (p, i) {
        return '<button type="button" class="btn btn-outline btn-sm cr-pre' + (i === 0 ? " active" : "") + '" data-pid="' + p.id + '">' + esc(p.label) + "</button>";
      }).join("");

      root.innerHTML =
        '<div class="toolbar">' +
        '  <div id="cr-meta"></div>' +
        '  <button type="button" id="cr-reset" class="btn-ghost-danger">' + (pt ? "Trocar imagem" : "Change image") + "</button>" +
        "</div>" +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">' + presetBtns + "</div>" +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">' +
        '  <button type="button" id="cr-rot-l" class="btn btn-outline btn-sm">↺ ' + (pt ? "Girar -90°" : "Rotate -90°") + "</button>" +
        '  <button type="button" id="cr-rot-r" class="btn btn-outline btn-sm">↻ ' + (pt ? "Girar +90°" : "Rotate +90°") + "</button>" +
        '  <button type="button" id="cr-fh" class="btn btn-outline btn-sm">⇄ ' + (pt ? "Espelhar H" : "Flip H") + "</button>" +
        '  <button type="button" id="cr-fv" class="btn btn-outline btn-sm">⇅ ' + (pt ? "Espelhar V" : "Flip V") + "</button>" +
        '  <button type="button" id="cr-full" class="btn btn-outline btn-sm">' + (pt ? "Selecionar Tudo" : "Select All") + "</button>" +
        "</div>" +
        '<div class="vf-crop-stage"><canvas id="cr-canvas"></canvas></div>' +
        '<p class="vf-hint" style="text-align:center">' + (pt ? "Arraste o quadro para mover ou puxe os 4 cantos para ajustar o recorte." : "Drag inside the box to move, or drag the 4 corners to resize the crop area.") + "</p>" +
        '<div class="option-grid" style="margin-top:14px">' +
        '  <div><label class="field-label">' + (pt ? "Formato de saída" : "Output Format") + '</label><select id="cr-fmt" class="field-input"><option value="image/jpeg">JPG</option><option value="image/png">PNG</option><option value="image/webp">WebP</option></select></div>' +
        '  <div><label class="field-label">' + (pt ? "Qualidade" : "Quality") + ' (<span id="cr-qv">90%</span>)</label><input id="cr-q" type="range" min="0.4" max="1" step="0.02" value="0.90" style="width:100%"></div>' +
        '  <div style="display:flex;align-items:flex-end"><label class="vf-check"><input type="checkbox" id="cr-exact" checked> ' + (pt ? "Redimensionar p/ tamanho exato do preset" : "Resize to exact preset pixels") + "</label></div>" +
        "</div>" +
        '<div style="margin-top:16px"><button type="button" id="cr-dl" class="btn btn-lg btn-' + color + '" style="width:100%">⬇ ' + (pt ? "Recortar e Baixar Imagem" : "Crop & Download Image") + "</button></div>";

      var canvas = document.getElementById("cr-canvas");
      var ctx = canvas.getContext("2d");
      var srcCanvas = buildTransformedSource();

      function draw() {
        var maxW = Math.min(720, Math.max(280, (canvas.parentElement && canvas.parentElement.clientWidth ? canvas.parentElement.clientWidth - 20 : 680)));
        var maxH = 440;
        var scale = Math.min(maxW / srcCanvas.width, maxH / srcCanvas.height, 1);
        canvas.width = Math.max(100, Math.round(srcCanvas.width * scale));
        canvas.height = Math.max(100, Math.round(srcCanvas.height * scale));
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(srcCanvas, 0, 0, canvas.width, canvas.height);

        var rx = state.crop.x * canvas.width;
        var ry = state.crop.y * canvas.height;
        var rw = state.crop.w * canvas.width;
        var rh = state.crop.h * canvas.height;

        // Dark overlay outside crop box
        ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
        ctx.fillRect(0, 0, canvas.width, ry);
        ctx.fillRect(0, ry + rh, canvas.width, canvas.height - (ry + rh));
        ctx.fillRect(0, ry, rx, rh);
        ctx.fillRect(rx + rw, ry, canvas.width - (rx + rw), rh);

        // Rule of thirds + border
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.strokeRect(rx, ry, rw, rh);
        ctx.strokeStyle = "rgba(255,255,255,0.4)";
        ctx.lineWidth = 1;
        for (var k = 1; k <= 2; k++) {
          ctx.beginPath(); ctx.moveTo(rx + (rw * k) / 3, ry); ctx.lineTo(rx + (rw * k) / 3, ry + rh); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(rx, ry + (rh * k) / 3); ctx.lineTo(rx + rw, ry + (rh * k) / 3); ctx.stroke();
        }
        // Corner handles
        var hs = 12;
        ctx.fillStyle = "#2563eb";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        [[rx, ry], [rx + rw, ry], [rx, ry + rh], [rx + rw, ry + rh]].forEach(function (ptc) {
          ctx.fillRect(ptc[0] - hs / 2, ptc[1] - hs / 2, hs, hs);
          ctx.strokeRect(ptc[0] - hs / 2, ptc[1] - hs / 2, hs, hs);
        });

        var pxW = Math.max(1, Math.round(state.crop.w * srcCanvas.width));
        var pxH = Math.max(1, Math.round(state.crop.h * srcCanvas.height));
        var outInfo = (state.targetW && document.getElementById("cr-exact").checked)
          ? " → " + state.targetW + "×" + state.targetH + " px"
          : "";
        document.getElementById("cr-meta").innerHTML =
          "<strong>" + (pt ? "Recorte:" : "Crop:") + "</strong> " + pxW + "×" + pxH + " px" + outInfo +
          ' <span style="color:var(--text-light)">(' + (pt ? "Original" : "Source") + ": " + srcCanvas.width + "×" + srcCanvas.height + ")</span>";
      }

      function getNormPos(ev) {
        var r = canvas.getBoundingClientRect();
        var cx = ev.touches ? ev.touches[0].clientX : ev.clientX;
        var cy = ev.touches ? ev.touches[0].clientY : ev.clientY;
        return {
          x: Math.max(0, Math.min(1, (cx - r.left) / r.width)),
          y: Math.max(0, Math.min(1, (cy - r.top) / r.height))
        };
      }

      function hitTest(p) {
        var c = state.crop;
        var tolX = 20 / canvas.width, tolY = 20 / canvas.height;
        if (Math.abs(p.x - c.x) < tolX && Math.abs(p.y - c.y) < tolY) return "tl";
        if (Math.abs(p.x - (c.x + c.w)) < tolX && Math.abs(p.y - c.y) < tolY) return "tr";
        if (Math.abs(p.x - c.x) < tolX && Math.abs(p.y - (c.y + c.h)) < tolY) return "bl";
        if (Math.abs(p.x - (c.x + c.w)) < tolX && Math.abs(p.y - (c.y + c.h)) < tolY) return "br";
        if (p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h) return "move";
        return null;
      }

      function onDown(ev) {
        var p = getNormPos(ev);
        var mode = hitTest(p);
        if (!mode) return;
        ev.preventDefault();
        state.dragging = mode;
        state.startPt = p;
        state.startCrop = { x: state.crop.x, y: state.crop.y, w: state.crop.w, h: state.crop.h };
      }

      function onMove(ev) {
        if (!state.dragging) return;
        ev.preventDefault();
        var p = getNormPos(ev);
        var dx = p.x - state.startPt.x;
        var dy = p.y - state.startPt.y;
        var sc = state.startCrop;
        var minS = 0.08;
        var imgAspect = srcCanvas.width / srcCanvas.height;
        var normRatio = state.ratio ? (state.ratio / imgAspect) : 0;

        if (state.dragging === "move") {
          state.crop.x = Math.max(0, Math.min(1 - sc.w, sc.x + dx));
          state.crop.y = Math.max(0, Math.min(1 - sc.h, sc.y + dy));
        } else {
          var nx = sc.x, ny = sc.y, nw = sc.w, nh = sc.h;
          if (state.dragging === "br") { nw = Math.max(minS, Math.min(1 - sc.x, sc.w + dx)); nh = normRatio ? nw / normRatio : Math.max(minS, Math.min(1 - sc.y, sc.h + dy)); }
          else if (state.dragging === "bl") { nw = Math.max(minS, Math.min(sc.x + sc.w, sc.w - dx)); nx = sc.x + sc.w - nw; nh = normRatio ? nw / normRatio : Math.max(minS, Math.min(1 - sc.y, sc.h + dy)); }
          else if (state.dragging === "tr") { nw = Math.max(minS, Math.min(1 - sc.x, sc.w + dx)); nh = normRatio ? nw / normRatio : Math.max(minS, Math.min(sc.y + sc.h, sc.h - dy)); ny = sc.y + sc.h - nh; }
          else if (state.dragging === "tl") { nw = Math.max(minS, Math.min(sc.x + sc.w, sc.w - dx)); nh = normRatio ? nw / normRatio : Math.max(minS, Math.min(sc.y + sc.h, sc.h - dy)); nx = sc.x + sc.w - nw; ny = sc.y + sc.h - nh; }

          if (nx < 0) { nw += nx; nx = 0; if (normRatio) nh = nw / normRatio; }
          if (ny < 0) { nh += ny; ny = 0; if (normRatio) nw = nh * normRatio; }
          if (nx + nw > 1) { nw = 1 - nx; if (normRatio) nh = nw / normRatio; }
          if (ny + nh > 1) { nh = 1 - ny; if (normRatio) nw = nh * normRatio; }
          if (nw >= minS && nh >= minS && nx >= 0 && ny >= 0 && nx + nw <= 1.001 && ny + nh <= 1.001) {
            state.crop = { x: nx, y: ny, w: nw, h: nh };
          }
        }
        draw();
      }

      function onUp() { state.dragging = null; }

      if (state._cleanup) { state._cleanup(); state._cleanup = null; }
      canvas.addEventListener("mousedown", onDown);
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
      canvas.addEventListener("touchstart", onDown, { passive: false });
      window.addEventListener("touchmove", onMove, { passive: false });
      window.addEventListener("touchend", onUp);
      state._cleanup = function () {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
        window.removeEventListener("touchmove", onMove);
        window.removeEventListener("touchend", onUp);
      };

      root.querySelectorAll(".cr-pre").forEach(function (btn) {
        btn.onclick = function () {
          root.querySelectorAll(".cr-pre").forEach(function (b) { b.classList.remove("active"); });
          btn.classList.add("active");
          var pid = btn.getAttribute("data-pid");
          var pr = PRESETS.find(function (x) { return x.id === pid; });
          if (pr) {
            state.targetW = pr.w; state.targetH = pr.h;
            if (pr.ratio) applyRatio(pr.ratio);
            else state.ratio = 0;
            draw();
          }
        };
      });

      document.getElementById("cr-rot-l").onclick = function () { state.rot = (state.rot + 270) % 360; srcCanvas = buildTransformedSource(); if (state.ratio) applyRatio(state.ratio); draw(); };
      document.getElementById("cr-rot-r").onclick = function () { state.rot = (state.rot + 90) % 360; srcCanvas = buildTransformedSource(); if (state.ratio) applyRatio(state.ratio); draw(); };
      document.getElementById("cr-fh").onclick = function () { state.flipH = !state.flipH; srcCanvas = buildTransformedSource(); draw(); };
      document.getElementById("cr-fv").onclick = function () { state.flipV = !state.flipV; srcCanvas = buildTransformedSource(); draw(); };
      document.getElementById("cr-full").onclick = function () { state.ratio = 0; state.targetW = 0; state.targetH = 0; state.crop = { x: 0, y: 0, w: 1, h: 1 }; draw(); };
      document.getElementById("cr-exact").onchange = draw;
      document.getElementById("cr-q").oninput = function (e) { document.getElementById("cr-qv").textContent = Math.round(e.target.value * 100) + "%"; };
      document.getElementById("cr-reset").onclick = function () { if (state._cleanup) { state._cleanup(); state._cleanup = null; } state.img = null; renderDropzone(); };

      document.getElementById("cr-dl").onclick = function () {
        track("process_started", { tool: "crop-image" });
        try {
          var sx = Math.round(state.crop.x * srcCanvas.width);
          var sy = Math.round(state.crop.y * srcCanvas.height);
          var sw = Math.max(1, Math.round(state.crop.w * srcCanvas.width));
          var sh = Math.max(1, Math.round(state.crop.h * srcCanvas.height));
          var useExact = state.targetW > 0 && document.getElementById("cr-exact").checked;
          var ow = useExact ? state.targetW : sw;
          var oh = useExact ? state.targetH : sh;
          var outC = document.createElement("canvas");
          outC.width = ow; outC.height = oh;
          var octx = outC.getContext("2d");
          var fmt = document.getElementById("cr-fmt").value;
          var q = parseFloat(document.getElementById("cr-q").value) || 0.9;
          if (fmt === "image/jpeg") { octx.fillStyle = "#ffffff"; octx.fillRect(0, 0, ow, oh); }
          octx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, ow, oh);
          var ext = fmt === "image/png" ? "png" : (fmt === "image/webp" ? "webp" : "jpg");
          outC.toBlob(function (blob) {
            if (!blob) { track("process_error", { tool: "crop-image", error_code: "blob_null" }); return; }
            track("process_success", { tool: "crop-image", format: ext });
            downloadBlob(blob, state.fileName + "-cropped." + ext, "crop-image", ext);
          }, fmt, q);
        } catch (err) {
          track("process_error", { tool: "crop-image", error_code: "export_failed" });
        }
      };

      draw();
    }

    renderDropzone();
  }

  /* ========================================================================
     2. ONLINE RECEIPT PDF GENERATOR (AUTO VALOR POR EXTENSO PT-BR & EN)
     ======================================================================== */
  function numberToWordsPT(val) {
    var n = Math.round(Math.max(0, Math.min(999999999.99, Number(val) || 0)) * 100);
    var reais = Math.floor(n / 100);
    var cents = n % 100;
    var u = ["", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove"];
    var teens = ["dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
    var tens = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
    var hund = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];

    function grp(num) {
      if (num === 0) return "";
      if (num === 100) return "cem";
      var c = Math.floor(num / 100), r = num % 100, d = Math.floor(r / 10), un = r % 10;
      var parts = [];
      if (c > 0) parts.push(hund[c]);
      if (r >= 10 && r <= 19) parts.push(teens[r - 10]);
      else {
        if (d >= 2) parts.push(tens[d]);
        if (un > 0) parts.push(u[un]);
      }
      return parts.join(" e ");
    }

    function intPart(num) {
      if (num === 0) return "zero";
      var milhoes = Math.floor(num / 1000000);
      var milhares = Math.floor((num % 1000000) / 1000);
      var resto = num % 1000;
      var segs = [];
      if (milhoes > 0) segs.push(grp(milhoes) + (milhoes === 1 ? " milhão" : " milhões"));
      if (milhares > 0) segs.push((milhares === 1 ? "mil" : grp(milhares) + " mil"));
      if (resto > 0) segs.push(grp(resto));
      if (segs.length === 1) return segs[0];
      var last = segs.pop();
      var sep = (resto > 0 && (resto < 100 || resto % 100 === 0)) ? " e " : ", ";
      return segs.join(", ") + sep + last;
    }

    var out = [];
    if (reais > 0 || cents === 0) {
      var pre = (reais >= 1000000 && reais % 1000000 === 0) ? " de " : " ";
      out.push(intPart(reais) + pre + (reais === 1 ? "real" : "reais"));
    }
    if (cents > 0) {
      out.push(grp(cents) + " " + (cents === 1 ? "centavo" : "centavos"));
    }
    return out.join(" e ");
  }

  function numberToWordsEN(val) {
    var n = Math.round(Math.max(0, Math.min(999999999.99, Number(val) || 0)) * 100);
    var dollars = Math.floor(n / 100);
    var cents = n % 100;
    var u = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
    var tens = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
    function grp(num) {
      var s = [];
      if (num >= 100) { s.push(u[Math.floor(num / 100)] + " hundred"); num %= 100; }
      if (num >= 20) { s.push(tens[Math.floor(num / 10)] + (num % 10 ? "-" + u[num % 10] : "")); }
      else if (num > 0) s.push(u[num]);
      return s.join(" ");
    }
    function intPart(num) {
      if (num === 0) return "zero";
      var m = Math.floor(num / 1000000), k = Math.floor((num % 1000000) / 1000), r = num % 1000;
      var parts = [];
      if (m) parts.push(grp(m) + " million");
      if (k) parts.push(grp(k) + " thousand");
      if (r) parts.push(grp(r));
      return parts.join(" ");
    }
    var out = [intPart(dollars) + " " + (dollars === 1 ? "dollar" : "dollars")];
    if (cents > 0) out.push("and " + grp(cents) + " " + (cents === 1 ? "cent" : "cents"));
    return out.join(" ");
  }

  function initReceiptTool(root, locale, color) {
    var pt = locale === "pt";
    root.innerHTML =
      '<div class="vf-split-grid">' +
      '  <div class="vf-panel">' +
      '    <div class="option-grid">' +
      '      <div><label class="field-label">' + (pt ? "Nº do Recibo" : "Receipt #") + '</label><input id="rc-num" class="field-input" value="001/2026"></div>' +
      '      <div><label class="field-label">' + (pt ? "Valor (R$)" : "Amount (USD)") + '</label><input id="rc-val" type="number" step="0.01" min="0" value="350.00" class="field-input"></div>' +
      '      <div><label class="field-label">' + (pt ? "Forma de Pagamento" : "Payment Method") + '</label><select id="rc-pay" class="field-input">' +
      (pt ? "<option>Pix</option><option>Dinheiro</option><option>Transferência Bancária</option><option>Cartão de Crédito</option><option>Cartão de Débito</option><option>Boleto</option>"
          : "<option>Bank Transfer</option><option>Cash</option><option>Credit Card</option><option>Debit Card</option><option>Check</option><option>PayPal / Instant</option>") +
      "      </select></div>" +
      '      <div><label class="field-label">' + (pt ? "Data" : "Date") + '</label><input id="rc-date" type="date" class="field-input" value="' + localTodayISO() + '"></div>' +
      "    </div>" +
      '    <div style="margin-top:10px"><label class="field-label">' + (pt ? "Valor por extenso (automático)" : "Amount in words (auto)") + '</label><input id="rc-ext" class="field-input" readonly style="background:#eef2ff;font-weight:600;color:#312e81"></div>' +
      '    <div class="option-grid" style="margin-top:10px">' +
      '      <div><label class="field-label">' + (pt ? "Recebemos de (Pagador)" : "Received From (Payer)") + '</label><input id="rc-payer" class="field-input" placeholder="' + (pt ? "Nome completo ou Empresa" : "Full Name or Company") + '"></div>' +
      '      <div><label class="field-label">' + (pt ? "CPF / CNPJ do Pagador (opcional)" : "Payer Tax ID (optional)") + '</label><input id="rc-payer-doc" class="field-input" placeholder="000.000.000-00"></div>' +
      "    </div>" +
      '    <div style="margin-top:10px"><label class="field-label">' + (pt ? "Referente a (Descrição do Serviço / Produto)" : "For (Description of Service / Goods)") + '</label><textarea id="rc-ref" class="field-input" rows="2" placeholder="' + (pt ? "Ex.: Prestação de serviços de design gráfico / manutenção..." : "e.g. Graphic design services / consulting...") + '"></textarea></div>' +
      '    <div class="option-grid" style="margin-top:10px">' +
      '      <div><label class="field-label">' + (pt ? "Emissor / Recebedor" : "Issued By (Recipient)") + '</label><input id="rc-issuer" class="field-input" placeholder="' + (pt ? "Seu Nome ou Razão Social" : "Your Name or Business") + '"></div>' +
      '      <div><label class="field-label">' + (pt ? "CPF / CNPJ do Emissor" : "Issuer Tax ID (optional)") + '</label><input id="rc-issuer-doc" class="field-input" placeholder="00.000.000/0001-00"></div>' +
      '      <div><label class="field-label">' + (pt ? "Cidade / UF" : "City / State") + '</label><input id="rc-city" class="field-input" value="' + (pt ? "São Paulo - SP" : "New York, NY") + '"></div>' +
      '      <div style="display:flex;align-items:flex-end"><label class="vf-check"><input id="rc-two" type="checkbox" checked> ' + (pt ? "Gerar 2 vias na mesma folha A4" : "Print 2 copies on 1 A4 page") + "</label></div>" +
      "    </div>" +
      "  </div>" +
      '  <div class="vf-panel">' +
      '    <label class="field-label">' + (pt ? "Pré-visualização do Recibo" : "Live Receipt Preview") + "</label>" +
      '    <div id="rc-preview" class="vf-receipt-box"></div>' +
      '    <div class="vf-dl-stack" style="margin-top:14px">' +
      '      <button type="button" id="rc-pdf" class="btn btn-lg btn-' + color + '">⬇ ' + (pt ? "Baixar Recibo em PDF" : "Download Receipt PDF") + "</button>" +
      '      <button type="button" id="rc-print" class="btn btn-outline">🖨 ' + (pt ? "Imprimir Direto" : "Print Receipt") + "</button>" +
      "    </div>" +
      "  </div>" +
      "</div>";

    function getData() {
      var val = parseFloat(document.getElementById("rc-val").value) || 0;
      var ext = pt ? numberToWordsPT(val) : numberToWordsEN(val);
      document.getElementById("rc-ext").value = ext;
      var dtRaw = document.getElementById("rc-date").value || localTodayISO();
      var dp = dtRaw.split("-");
      var dtFmt = pt ? (dp[2] + "/" + dp[1] + "/" + dp[0]) : (dp[1] + "/" + dp[2] + "/" + dp[0]);
      var valFmt = pt
        ? "R$ " + val.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        : "$ " + val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      return {
        num: document.getElementById("rc-num").value.trim() || "001",
        val: val,
        valFmt: valFmt,
        ext: ext,
        pay: document.getElementById("rc-pay").value,
        date: dtFmt,
        payer: document.getElementById("rc-payer").value.trim() || (pt ? "____________________________" : "____________________________"),
        payerDoc: document.getElementById("rc-payer-doc").value.trim(),
        ref: document.getElementById("rc-ref").value.trim() || (pt ? "Serviços prestados conforme combinado." : "Services rendered as agreed."),
        issuer: document.getElementById("rc-issuer").value.trim() || (pt ? "____________________________" : "____________________________"),
        issuerDoc: document.getElementById("rc-issuer-doc").value.trim(),
        city: document.getElementById("rc-city").value.trim(),
        two: document.getElementById("rc-two").checked
      };
    }

    function renderPreview() {
      var d = getData();
      var box = document.getElementById("rc-preview");
      if (pt) {
        box.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:12px">' +
          '  <div><strong style="font-size:18px;letter-spacing:0.04em">RECIBO</strong><div style="font-size:12px;color:#475569">Nº ' + esc(d.num) + "</div></div>" +
          '  <div style="font-size:18px;font-weight:900;background:#eef2ff;color:#1e1b4b;padding:6px 12px;border-radius:8px">' + esc(d.valFmt) + "</div>" +
          "</div>" +
          '<p style="margin:6px 0;font-size:13.5px;line-height:1.6">Recebi(emos) de <strong>' + esc(d.payer) + "</strong>" + (d.payerDoc ? " (CPF/CNPJ: " + esc(d.payerDoc) + ")" : "") +
          " a importância de <strong>" + esc(d.valFmt) + "</strong> (<em>" + esc(d.ext) + "</em>), referente a:</p>" +
          '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;font-size:13.5px;margin:8px 0">' + esc(d.ref) + "</div>" +
          '<p style="margin:6px 0;font-size:12.5px;color:#475569">Forma de pagamento: <strong>' + esc(d.pay) + "</strong> • Para maior clareza, firmo(amos) o presente recibo dando plena quitação.</p>" +
          '<div style="margin-top:16px;text-align:right;font-size:12.5px;color:#334155">' + esc(d.city) + ", " + esc(d.date) + "</div>" +
          '<div style="margin-top:26px;text-align:center"><div style="border-top:1px solid #0f172a;width:72%;margin:0 auto 4px"></div><strong style="font-size:13px">' + esc(d.issuer) + "</strong>" + (d.issuerDoc ? '<div style="font-size:11.5px;color:#475569">CPF/CNPJ: ' + esc(d.issuerDoc) + "</div>" : "") + "</div>";
      } else {
        box.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:12px">' +
          '  <div><strong style="font-size:18px;letter-spacing:0.04em">PAYMENT RECEIPT</strong><div style="font-size:12px;color:#475569">No. ' + esc(d.num) + "</div></div>" +
          '  <div style="font-size:18px;font-weight:900;background:#eef2ff;color:#1e1b4b;padding:6px 12px;border-radius:8px">' + esc(d.valFmt) + "</div>" +
          "</div>" +
          '<p style="margin:6px 0;font-size:13.5px;line-height:1.6">Received from <strong>' + esc(d.payer) + "</strong>" + (d.payerDoc ? " (ID: " + esc(d.payerDoc) + ")" : "") +
          " the sum of <strong>" + esc(d.valFmt) + "</strong> (<em>" + esc(d.ext) + "</em>), in payment for:</p>" +
          '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;font-size:13.5px;margin:8px 0">' + esc(d.ref) + "</div>" +
          '<p style="margin:6px 0;font-size:12.5px;color:#475569">Payment Method: <strong>' + esc(d.pay) + "</strong> • Paid in full.</p>" +
          '<div style="margin-top:16px;text-align:right;font-size:12.5px;color:#334155">' + esc(d.city) + ", " + esc(d.date) + "</div>" +
          '<div style="margin-top:26px;text-align:center"><div style="border-top:1px solid #0f172a;width:72%;margin:0 auto 4px"></div><strong style="font-size:13px">' + esc(d.issuer) + "</strong>" + (d.issuerDoc ? '<div style="font-size:11.5px;color:#475569">ID: ' + esc(d.issuerDoc) + "</div>" : "") + "</div>";
      }
    }

    root.querySelectorAll("input, select, textarea").forEach(function (el) {
      el.addEventListener("input", renderPreview);
      el.addEventListener("change", renderPreview);
    });

    document.getElementById("rc-print").onclick = function () {
      var d = getData();
      var one = document.getElementById("rc-preview").innerHTML;
      var w = window.open("", "_blank");
      if (!w) { alert(pt ? "Permita pop-ups para imprimir." : "Please allow pop-ups to print."); return; }
      var block = '<div style="border:1.5px solid #0f172a;border-radius:10px;padding:22px;margin-bottom:24px;font-family:sans-serif">' + one + "</div>";
      var body = d.two ? (block + '<hr style="border:none;border-top:1px dashed #94a3b8;margin:18px 0">' + block) : block;
      w.document.write("<html><head><title>Recibo " + esc(d.num) + "</title></head><body style='max-width:720px;margin:20px auto'>" + body + "<script>window.print();</" + "script></body></html>");
      w.document.close();
      track("process_success", { tool: "receipt-pdf", format: "print" });
    };

    document.getElementById("rc-pdf").onclick = async function () {
      var btn = this;
      var orig = btn.textContent;
      btn.disabled = true;
      btn.textContent = pt ? "Gerando PDF..." : "Building PDF...";
      track("process_started", { tool: "receipt-pdf" });
      try {
        if (!window.PDFLib) {
          await loadScript("https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js");
        }
        var d = getData();
        var doc = await window.PDFLib.PDFDocument.create();
        var page = doc.addPage([595.28, 841.89]); // A4
        var font = await doc.embedFont(window.PDFLib.StandardFonts.Helvetica);
        var bold = await doc.embedFont(window.PDFLib.StandardFonts.HelveticaBold);
        var rgb = window.PDFLib.rgb;

        function winAnsi(s) {
          return String(s || "").replace(/[^\x20-\xFF]/g, " ");
        }
        function wrapLines(text, maxChars) {
          var words = winAnsi(text).split(/\s+/), lines = [], cur = "";
          words.forEach(function (w) {
            if ((cur + " " + w).trim().length > maxChars) { if (cur) lines.push(cur); cur = w; }
            else cur = (cur + " " + w).trim();
          });
          if (cur) lines.push(cur);
          return lines;
        }

        function drawReceipt(topY, viaLabel) {
          var x = 42, w = 511, h = 355;
          page.drawRectangle({ x: x, y: topY - h, width: w, height: h, borderColor: rgb(0.1, 0.15, 0.25), borderWidth: 1.4, color: rgb(1, 1, 1) });
          page.drawRectangle({ x: x, y: topY - 48, width: w, height: 48, color: rgb(0.95, 0.96, 0.99) });
          page.drawText(pt ? "RECIBO DE PAGAMENTO" : "PAYMENT RECEIPT", { x: x + 16, y: topY - 26, size: 15, font: bold, color: rgb(0.06, 0.09, 0.16) });
          page.drawText(winAnsi((pt ? "Nº " : "No. ") + d.num + "   •   " + viaLabel), { x: x + 16, y: topY - 41, size: 9.5, font: font, color: rgb(0.35, 0.4, 0.48) });
          page.drawText(winAnsi(d.valFmt), { x: x + w - 155, y: topY - 30, size: 16, font: bold, color: rgb(0.15, 0.25, 0.72) });

          var y = topY - 72;
          var mainText = pt
            ? ("Recebi(emos) de " + d.payer + (d.payerDoc ? " (CPF/CNPJ: " + d.payerDoc + ")" : "") + " a importância de " + d.valFmt + " (" + d.ext + "), referente a:")
            : ("Received from " + d.payer + (d.payerDoc ? " (ID: " + d.payerDoc + ")" : "") + " the sum of " + d.valFmt + " (" + d.ext + "), in payment for:");
          wrapLines(mainText, 78).slice(0, 4).forEach(function (ln) {
            page.drawText(ln, { x: x + 16, y: y, size: 10.5, font: font, color: rgb(0.1, 0.12, 0.18) });
            y -= 15;
          });

          y -= 6;
          page.drawRectangle({ x: x + 16, y: y - 48, width: w - 32, height: 54, color: rgb(0.97, 0.98, 0.99), borderColor: rgb(0.85, 0.88, 0.92), borderWidth: 0.8 });
          var ry = y - 10;
          wrapLines(d.ref, 74).slice(0, 3).forEach(function (ln) {
            page.drawText(ln, { x: x + 24, y: ry, size: 10.5, font: bold, color: rgb(0.08, 0.1, 0.16) });
            ry -= 14;
          });

          y -= 68;
          var payLine = pt
            ? ("Forma de pagamento: " + d.pay + "   |   Dando plena e geral quitação.")
            : ("Payment Method: " + d.pay + "   |   Paid in full.");
          page.drawText(winAnsi(payLine), { x: x + 16, y: y, size: 9.5, font: font, color: rgb(0.3, 0.35, 0.45) });

          y -= 24;
          page.drawText(winAnsi((d.city ? d.city + ", " : "") + d.date), { x: x + 16, y: y, size: 10, font: font, color: rgb(0.15, 0.2, 0.28) });

          var sigY = topY - h + 44;
          page.drawLine({ start: { x: x + 130, y: sigY }, end: { x: x + w - 130, y: sigY }, thickness: 0.9, color: rgb(0.15, 0.2, 0.28) });
          page.drawText(winAnsi(d.issuer), { x: x + 150, y: sigY - 14, size: 10.5, font: bold, color: rgb(0.06, 0.09, 0.16) });
          if (d.issuerDoc) {
            page.drawText(winAnsi((pt ? "CPF/CNPJ: " : "ID: ") + d.issuerDoc), { x: x + 150, y: sigY - 27, size: 9, font: font, color: rgb(0.35, 0.4, 0.48) });
          }
        }

        drawReceipt(805, pt ? "1ª Via — Pagador" : "Copy 1 — Payer");
        if (d.two) {
          page.drawLine({ start: { x: 42, y: 422 }, end: { x: 553, y: 422 }, thickness: 0.7, dashArray: [4, 4], color: rgb(0.6, 0.65, 0.72) });
          drawReceipt(396, pt ? "2ª Via — Emissor" : "Copy 2 — Issuer");
        }

        var pdfBytes = await doc.save();
        var fname = (pt ? "recibo-" : "receipt-") + d.num.replace(/[^a-z0-9_-]/gi, "_") + ".pdf";
        track("process_success", { tool: "receipt-pdf", format: "pdf" });
        downloadBlob(new Blob([pdfBytes], { type: "application/pdf" }), fname, "receipt-pdf", "pdf");
      } catch (err) {
        track("process_error", { tool: "receipt-pdf", error_code: "pdf_gen_failed" });
        alert(pt ? "Erro ao gerar PDF do recibo." : "Error generating receipt PDF.");
      } finally {
        btn.disabled = false;
        btn.textContent = orig;
      }
    };

    renderPreview();
  }

  /* ========================================================================
     3. FILL & EDIT PDF (TEXT, CHECKMARKS, DATE & WHITEOUT OVERLAY)
     ======================================================================== */
  function initEditPdfTool(root, locale, color) {
    var pt = locale === "pt";
    var state = {
      bytes: null,
      pdfJsDoc: null,
      fileName: "document",
      pageNum: 1,
      numPages: 0,
      toolMode: "text",
      fontSize: 15,
      hexColor: "#0f172a",
      items: [] // { page, type: 'text'|'whiteout', text, xNorm, yNorm, wNorm, hNorm, size, color }
    };

    function renderDropzone() {
      root.innerHTML =
        '<input id="ep-in" type="file" accept="application/pdf,.pdf" style="display:none">' +
        '<div id="ep-dz" class="dropzone">' +
        '  <div class="drop-icon icon-' + color + '">✏️</div>' +
        '  <button type="button" class="btn btn-lg btn-' + color + '">' + (pt ? "Selecionar PDF para Preencher / Editar" : "Select PDF to Fill & Edit") + "</button>" +
        '  <p class="drop-hint">' + (pt ? "Escreva textos, adicione marcações (✓/✕), data ou tarja branca (corretivo) direto no navegador — sem upload." : "Type text, add checkmarks (✓/✕), dates, or whiteout masks directly in your browser — zero upload.") + "</p>" +
        "</div>";
      var dz = document.getElementById("ep-dz"), inp = document.getElementById("ep-in");
      dz.onclick = function () { inp.click(); };
      dz.ondragover = function (e) { e.preventDefault(); dz.classList.add("dragover"); };
      dz.ondragleave = function () { dz.classList.remove("dragover"); };
      dz.ondrop = function (e) { e.preventDefault(); dz.classList.remove("dragover"); if (e.dataTransfer.files[0]) loadPdf(e.dataTransfer.files[0]); };
      inp.onchange = function () { if (inp.files[0]) loadPdf(inp.files[0]); };
    }

    async function loadPdf(file) {
      track("file_selected", { tool: "edit-pdf", file_count: 1 });
      root.innerHTML = '<div class="progress-box"><strong>' + (pt ? "Carregando PDF..." : "Loading PDF...") + "</strong></div>";
      try {
        if (window.pdfjsLib && !window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
        }
        var ab = await file.arrayBuffer();
        state.bytes = new Uint8Array(ab);
        state.fileName = (file.name || "document").replace(/\.pdf$/i, "");
        state.pdfJsDoc = await window.pdfjsLib.getDocument({ data: state.bytes.slice() }).promise;
        state.numPages = state.pdfJsDoc.numPages;
        state.pageNum = 1;
        state.items = [];
        renderEditor();
      } catch (e) {
        track("process_error", { tool: "edit-pdf", error_code: "pdf_load_failed" });
        root.innerHTML = '<div class="alert-error">' + (pt ? "Não foi possível abrir este PDF (verifique se não está protegido por senha)." : "Could not open this PDF (check if it is password-protected).") + '</div><div style="margin-top:12px"><button type="button" id="ep-retry" class="btn btn-outline">' + (pt ? "Tentar outro arquivo" : "Try another file") + "</button></div>";
        document.getElementById("ep-retry").onclick = renderDropzone;
      }
    }

    async function renderEditor() {
      root.innerHTML =
        '<div class="toolbar">' +
        '  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
        '    <button type="button" id="ep-prev" class="btn btn-outline btn-sm">◀</button>' +
        '    <strong id="ep-pg-lbl"></strong>' +
        '    <button type="button" id="ep-next" class="btn btn-outline btn-sm">▶</button>' +
        "  </div>" +
        '  <button type="button" id="ep-reset" class="btn-ghost-danger">' + (pt ? "Trocar PDF" : "Change PDF") + "</button>" +
        "</div>" +
        '<div class="vf-panel" style="margin-bottom:14px">' +
        '  <div class="option-grid">' +
        '    <div><label class="field-label">' + (pt ? "Ferramenta ao clicar na página" : "Click Tool") + '</label><select id="ep-mode" class="field-input">' +
        '      <option value="text">' + (pt ? "Texto livre" : "Custom Text") + "</option>" +
        '      <option value="check">' + (pt ? "Marcação ✓ (Check)" : "Checkmark ✓") + "</option>" +
        '      <option value="cross">' + (pt ? "Marcação ✕ (X)" : "Cross ✕") + "</option>" +
        '      <option value="date">' + (pt ? "Data de hoje" : "Today's Date") + "</option>" +
        '      <option value="whiteout">' + (pt ? "Tarja Branca (Corretivo)" : "Whiteout Mask") + "</option>" +
        "    </select></div>" +
        '    <div><label class="field-label">' + (pt ? "Texto para inserir" : "Text to insert") + '</label><input id="ep-txt" class="field-input" value="' + (pt ? "Vinícius / Texto aqui" : "Your text here") + '"></div>' +
        '    <div><label class="field-label">' + (pt ? "Tamanho (pt)" : "Font Size") + '</label><input id="ep-sz" type="number" min="8" max="48" value="15" class="field-input"></div>' +
        '    <div><label class="field-label">' + (pt ? "Cor" : "Color") + '</label><select id="ep-col" class="field-input"><option value="#0f172a">' + (pt ? "Preto" : "Black") + '</option><option value="#1d4ed8">' + (pt ? "Azul caneta" : "Blue Ink") + '</option><option value="#dc2626">' + (pt ? "Vermelho" : "Red") + "</option></select></div>" +
        "  </div>" +
        '  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px">' +
        '    <span class="vf-hint" style="margin:0">' + (pt ? "Clique em qualquer ponto da página abaixo para posicionar. Clique num item na lista para removê-lo." : "Click anywhere on the page below to place an item. Remove items anytime from the list.") + "</span>" +
        '    <button type="button" id="ep-undo" class="btn btn-outline btn-sm" style="margin-left:auto">' + (pt ? "Desfazer último" : "Undo last") + "</button>" +
        "  </div>" +
        "</div>" +
        '<div class="vf-pdf-stage"><div id="ep-wrap" class="vf-pdf-canvas-wrap"><canvas id="ep-canvas"></canvas><div id="ep-overlay"></div></div></div>' +
        '<div id="ep-list" style="margin-top:12px;display:flex;flex-wrap:wrap;gap:6px"></div>' +
        '<div style="margin-top:16px"><button type="button" id="ep-save" class="btn btn-lg btn-' + color + '" style="width:100%">⬇ ' + (pt ? "Salvar e Baixar PDF Editado" : "Save & Download Edited PDF") + "</button></div>";

      var canvas = document.getElementById("ep-canvas");
      var overlay = document.getElementById("ep-overlay");

      var renderSeq = 0;
      async function drawPage() {
        var mySeq = ++renderSeq;
        document.getElementById("ep-pg-lbl").textContent = (pt ? "Página " : "Page ") + state.pageNum + " / " + state.numPages;
        var page = await state.pdfJsDoc.getPage(state.pageNum);
        var vp1 = page.getViewport({ scale: 1 });
        var targetW = Math.min(720, Math.max(300, (canvas.parentElement.parentElement.clientWidth || 680) - 16));
        var scale = targetW / vp1.width;
        var vp = page.getViewport({ scale: scale });
        canvas.width = Math.round(vp.width);
        canvas.height = Math.round(vp.height);
        if (mySeq !== renderSeq) return;
        await page.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
        if (mySeq === renderSeq) renderOverlays();
      }

      function renderOverlays() {
        overlay.innerHTML = "";
        var listEl = document.getElementById("ep-list");
        listEl.innerHTML = "";
        var pageItems = state.items.filter(function (it) { return it.page === state.pageNum; });
        pageItems.forEach(function (it) {
          var div = document.createElement("div");
          div.style.position = "absolute";
          div.style.left = (it.xNorm * 100) + "%";
          div.style.top = (it.yNorm * 100) + "%";
          div.style.pointerEvents = "none";
          if (it.type === "whiteout") {
            div.style.width = (it.wNorm * 100) + "%";
            div.style.height = (it.hNorm * 100) + "%";
            div.style.background = "#ffffff";
            div.style.border = "1px dashed #94a3b8";
          } else {
            div.style.color = it.color;
            div.style.fontWeight = "600";
            div.style.fontFamily = "Helvetica, Arial, sans-serif";
            div.style.fontSize = Math.round((it.size / 595) * canvas.width) + "px";
            div.style.lineHeight = "1";
            div.style.whiteSpace = "nowrap";
            div.textContent = it.text;
          }
          overlay.appendChild(div);

          var chip = document.createElement("span");
          chip.className = "fx-color-tag";
          chip.innerHTML = esc(it.type === "whiteout" ? (pt ? "Tarja branca" : "Whiteout") : it.text.slice(0, 24)) + ' <button type="button">×</button>';
          chip.querySelector("button").onclick = function () {
            var idx = state.items.indexOf(it);
            if (idx !== -1) state.items.splice(idx, 1);
            renderOverlays();
          };
          listEl.appendChild(chip);
        });
      }

      canvas.addEventListener("click", function (ev) {
        var r = canvas.getBoundingClientRect();
        var xn = Math.max(0.01, Math.min(0.95, (ev.clientX - r.left) / r.width));
        var yn = Math.max(0.01, Math.min(0.95, (ev.clientY - r.top) / r.height));
        var mode = document.getElementById("ep-mode").value;
        var sz = Math.max(8, Math.min(48, parseInt(document.getElementById("ep-sz").value, 10) || 15));
        var col = document.getElementById("ep-col").value;

        if (mode === "whiteout") {
          state.items.push({ page: state.pageNum, type: "whiteout", xNorm: xn, yNorm: yn, wNorm: 0.22, hNorm: 0.038, size: sz, color: "#ffffff" });
        } else {
          var txt = document.getElementById("ep-txt").value || "";
          if (mode === "check") txt = "✓";
          else if (mode === "cross") txt = "X";
          else if (mode === "date") {
            var d = localTodayISO().split("-");
            txt = pt ? (d[2] + "/" + d[1] + "/" + d[0]) : (d[1] + "/" + d[2] + "/" + d[0]);
          }
          if (!txt.trim()) return;
          state.items.push({ page: state.pageNum, type: "text", text: txt, xNorm: xn, yNorm: yn, size: sz, color: col });
        }
        renderOverlays();
      });

      document.getElementById("ep-prev").onclick = function () { if (state.pageNum > 1) { state.pageNum--; drawPage(); } };
      document.getElementById("ep-next").onclick = function () { if (state.pageNum < state.numPages) { state.pageNum++; drawPage(); } };
      document.getElementById("ep-undo").onclick = function () { state.items.pop(); renderOverlays(); };
      document.getElementById("ep-reset").onclick = renderDropzone;

      document.getElementById("ep-save").onclick = async function () {
        var btn = this;
        var orig = btn.textContent;
        btn.disabled = true;
        btn.textContent = pt ? "Salvando PDF..." : "Saving PDF...";
        track("process_started", { tool: "edit-pdf" });
        try {
          var doc = await window.PDFLib.PDFDocument.load(state.bytes.slice());
          var font = await doc.embedFont(window.PDFLib.StandardFonts.HelveticaBold);
          var rgb = window.PDFLib.rgb;
          function hexRgb(h) {
            var c = parseInt(h.replace("#", ""), 16);
            return rgb(((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255);
          }
          var pages = doc.getPages();
          state.items.forEach(function (it) {
            var pg = pages[it.page - 1];
            if (!pg) return;
            var sz = pg.getSize();
            var px = it.xNorm * sz.width;
            var py = sz.height - it.yNorm * sz.height;
            if (it.type === "whiteout") {
              var rw = it.wNorm * sz.width, rh = it.hNorm * sz.height;
              pg.drawRectangle({ x: px, y: py - rh, width: rw, height: rh, color: rgb(1, 1, 1) });
            } else if (it.text === "✓") {
              // Draw crisp vector checkmark so StandardFont WinAnsi never drops Unicode check
              var s = it.size;
              var col = hexRgb(it.color);
              pg.drawLine({ start: { x: px, y: py - s * 0.5 }, end: { x: px + s * 0.35, y: py - s * 0.85 }, thickness: 2, color: col });
              pg.drawLine({ start: { x: px + s * 0.35, y: py - s * 0.85 }, end: { x: px + s * 0.95, y: py - s * 0.1 }, thickness: 2, color: col });
            } else {
              var safeTxt = String(it.text).replace(/[^\x20-\xFF]/g, " ");
              pg.drawText(safeTxt, { x: px, y: py - it.size * 0.85, size: it.size, font: font, color: hexRgb(it.color) });
            }
          });
          var outBytes = await doc.save();
          track("process_success", { tool: "edit-pdf", items: state.items.length });
          downloadBlob(new Blob([outBytes], { type: "application/pdf" }), state.fileName + "-edited.pdf", "edit-pdf", "pdf");
        } catch (err) {
          track("process_error", { tool: "edit-pdf", error_code: "pdf_save_failed" });
          alert(pt ? "Erro ao salvar o PDF editado." : "Failed to save edited PDF.");
        } finally {
          btn.disabled = false;
          btn.textContent = orig;
        }
      };

      drawPage();
    }

    renderDropzone();
  }

  /* ========================================================================
     4. QR CODE & BARCODE SCANNER (CAMERA + IMAGE UPLOAD)
     ======================================================================== */
  function initScannerTool(root, locale, color) {
    var pt = locale === "pt";
    var html5Qr = null;
    var scanning = false;
    var history = [];

    root.innerHTML =
      '<div class="vf-tabs">' +
      '  <button type="button" class="vf-tab-btn active" data-tab="file">' + (pt ? "Ler de Imagem / Print" : "Scan from Image File") + "</button>" +
      '  <button type="button" class="vf-tab-btn" data-tab="cam">' + (pt ? "Ler pela Câmera" : "Scan with Camera") + "</button>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="file">' +
      '  <input id="sc-in" type="file" accept="image/*" style="display:none">' +
      '  <div id="sc-dz" class="dropzone">' +
      '    <div class="drop-icon icon-' + color + '">📷</div>' +
      '    <button type="button" class="btn btn-lg btn-' + color + '">' + (pt ? "Selecionar Foto com QR Code ou Código de Barras" : "Select QR Code or Barcode Image") + "</button>" +
      '    <p class="drop-hint">' + (pt ? "Lê QR Code, EAN-13, Code 128, UPC, ITF e mais — 100% local." : "Reads QR Code, EAN-13, Code 128, UPC, ITF & more — 100% local.") + "</p>" +
      "  </div>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="cam" style="display:none;text-align:center">' +
      '  <div style="display:flex;justify-content:center;gap:10px;margin-bottom:12px">' +
      '    <button type="button" id="sc-start" class="btn btn-' + color + '">' + (pt ? "Ativar Câmera" : "Start Camera") + "</button>" +
      '    <button type="button" id="sc-stop" class="btn btn-outline" style="display:none">' + (pt ? "Parar Câmera" : "Stop Camera") + "</button>" +
      "  </div>" +
      '  <div id="sc-reader" style="max-width:460px;margin:0 auto;border-radius:14px;overflow:hidden"></div>' +
      "</div>" +
      '<div id="sc-file-reader" style="display:none"></div>' +
      '<div id="sc-res" class="vf-result-box" style="margin-top:16px;display:none"></div>' +
      '<div id="sc-hist" style="margin-top:14px"></div>';

    bindTabs(root);

    async function ensureLib() {
      if (!window.Html5Qrcode) {
        await loadScript("https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js");
      }
    }

    function showDecoded(text, fmt) {
      track("process_success", { tool: "qr-barcode-scanner", format: fmt || "detected" });
      var isUrl = /^https?:\/\//i.test(text);
      var res = document.getElementById("sc-res");
      res.style.display = "block";
      res.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">' +
        '  <span class="tool-ribbon badge-emerald">' + esc(fmt || "Decoded") + "</span>" +
        '  <div style="display:flex;gap:8px">' +
        '    <button type="button" id="sc-cp" class="btn btn-' + color + ' btn-sm">' + (pt ? "Copiar Resultado" : "Copy Result") + "</button>" +
        (isUrl ? '<a href="' + esc(text) + '" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">' + (pt ? "Abrir Link ↗" : "Open Link ↗") + "</a>" : "") +
        "  </div>" +
        "</div>" +
        '<div style="margin-top:10px;font-family:monospace;font-size:15px;word-break:break-all;background:#fff;padding:12px;border-radius:10px;border:1px solid var(--border)">' + esc(text) + "</div>";
      document.getElementById("sc-cp").onclick = function () { copyText(text, this, pt ? "Copiado!" : "Copied!"); };

      if (!history.length || history[0].text !== text) {
        history.unshift({ text: text, fmt: fmt || "Code", time: new Date().toLocaleTimeString() });
        if (history.length > 10) history.pop();
        document.getElementById("sc-hist").innerHTML =
          '<strong style="font-size:13px;color:var(--text-muted)">' + (pt ? "Histórico desta sessão:" : "Session History:") + "</strong>" +
          '<div style="margin-top:6px;display:flex;flex-direction:column;gap:6px">' +
          history.map(function (h) {
            return '<div style="font-size:13px;padding:8px 10px;background:#f8fafc;border:1px solid var(--border);border-radius:8px;display:flex;justify-content:space-between;gap:8px"><span style="font-family:monospace;word-break:break-all">' + esc(h.text) + '</span><span style="color:var(--text-light);white-space:nowrap">' + esc(h.fmt) + "</span></div>";
          }).join("") + "</div>";
      }
    }

    async function scanFile(file) {
      track("file_selected", { tool: "qr-barcode-scanner", file_count: 1 });
      track("process_started", { tool: "qr-barcode-scanner", mode: "file" });
      var res = document.getElementById("sc-res");
      res.style.display = "block";
      res.innerHTML = "<strong>" + (pt ? "Lendo código na imagem..." : "Scanning image...") + "</strong>";
      // 1. Try native BarcodeDetector first if supported
      if ("BarcodeDetector" in window) {
        try {
          var bmp = await createImageBitmap(file);
          var det = new window.BarcodeDetector();
          var found = await det.detect(bmp);
          if (found && found.length) {
            showDecoded(found[0].rawValue, found[0].format);
            return;
          }
        } catch (e) {}
      }
      // 2. Fallback to html5-qrcode (ZXing)
      try {
        await ensureLib();
        var reader = new window.Html5Qrcode("sc-file-reader");
        var decoded = await reader.scanFileV2(file, false);
        showDecoded(decoded.decodedText, decoded.result && decoded.result.format ? decoded.result.format.formatName : "Code");
      } catch (err) {
        track("process_error", { tool: "qr-barcode-scanner", error_code: "not_found" });
        res.innerHTML = '<div class="alert-error">' + (pt ? "Nenhum QR Code ou código de barras nítido foi encontrado nesta imagem. Tente uma foto mais próxima e bem iluminada." : "No clear QR code or barcode detected in this image. Try a closer, well-lit image.") + "</div>";
      }
    }

    var dz = document.getElementById("sc-dz"), inp = document.getElementById("sc-in");
    dz.onclick = function () { inp.click(); };
    dz.ondragover = function (e) { e.preventDefault(); dz.classList.add("dragover"); };
    dz.ondragleave = function () { dz.classList.remove("dragover"); };
    dz.ondrop = function (e) { e.preventDefault(); dz.classList.remove("dragover"); if (e.dataTransfer.files[0]) scanFile(e.dataTransfer.files[0]); };
    inp.onchange = function () { if (inp.files[0]) scanFile(inp.files[0]); };

    document.getElementById("sc-start").onclick = async function () {
      if (scanning) return;
      track("process_started", { tool: "qr-barcode-scanner", mode: "camera" });
      try {
        await ensureLib();
        html5Qr = new window.Html5Qrcode("sc-reader");
        await html5Qr.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 180 } },
          function (decodedText, decodedResult) {
            var fmt = decodedResult && decodedResult.result && decodedResult.result.format ? decodedResult.result.format.formatName : "Code";
            showDecoded(decodedText, fmt);
          },
          function () {}
        );
        scanning = true;
        document.getElementById("sc-start").style.display = "none";
        document.getElementById("sc-stop").style.display = "";
      } catch (err) {
        track("process_error", { tool: "qr-barcode-scanner", error_code: "camera_denied" });
        var res = document.getElementById("sc-res");
        res.style.display = "block";
        res.innerHTML = '<div class="alert-error">' + (pt ? "Não foi possível acessar a câmera (verifique permissão HTTPS ou use a aba Ler de Imagem)." : "Could not access camera (check browser permissions or use the Image File tab).") + "</div>";
      }
    };

    async function stopCamera() {
      if (html5Qr && scanning) {
        try { await html5Qr.stop(); } catch (e) {}
        scanning = false;
        var stBtn = document.getElementById("sc-start");
        var spBtn = document.getElementById("sc-stop");
        if (stBtn) stBtn.style.display = "";
        if (spBtn) spBtn.style.display = "none";
      }
    }
    document.getElementById("sc-stop").onclick = stopCamera;
    root.querySelectorAll(".vf-tab-btn").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.getAttribute("data-tab") !== "cam") stopCamera();
      });
    });
  }

  /* ========================================================================
     5. HOURS, OVERTIME & TIMESHEET CALCULATOR
     ======================================================================== */
  function initHoursTool(root, locale, color) {
    var pt = locale === "pt";
    root.innerHTML =
      '<div class="vf-tabs">' +
      '  <button type="button" class="vf-tab-btn active" data-tab="shift">' + (pt ? "Ponto & Hora Extra" : "Shift & Overtime") + "</button>" +
      '  <button type="button" class="vf-tab-btn" data-tab="sum">' + (pt ? "Somar / Subtrair Horas" : "Add / Subtract Hours") + "</button>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="shift">' +
      '  <div class="option-grid">' +
      '    <div><label class="field-label">' + (pt ? "Entrada" : "Clock In") + '</label><input id="hr-in" type="time" value="08:00" class="field-input"></div>' +
      '    <div><label class="field-label">' + (pt ? "Saída Almoço" : "Lunch Out") + '</label><input id="hr-lo" type="time" value="12:00" class="field-input"></div>' +
      '    <div><label class="field-label">' + (pt ? "Volta Almoço" : "Lunch In") + '</label><input id="hr-li" type="time" value="13:00" class="field-input"></div>' +
      '    <div><label class="field-label">' + (pt ? "Saída Final" : "Clock Out") + '</label><input id="hr-out" type="time" value="18:30" class="field-input"></div>' +
      '    <div><label class="field-label">' + (pt ? "Jornada Padrão (HH:MM)" : "Standard Shift (HH:MM)") + '</label><input id="hr-std" type="time" value="08:00" class="field-input"></div>' +
      '    <div><label class="field-label">' + (pt ? "Valor/Hora (opcional)" : "Hourly Rate (optional)") + '</label><input id="hr-rate" type="number" step="0.01" placeholder="0.00" class="field-input"></div>' +
      "  </div>" +
      '  <div id="hr-shift-out" class="fx-result-bar" style="margin-top:16px"></div>' +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="sum" style="display:none">' +
      '  <label class="field-label">' + (pt ? "Digite horários ou durações (um por linha — use sinal - para subtrair, ex: 02:30, 01:45, -00:20)" : "Enter durations one per line (use - to subtract, e.g. 02:30, 01:45, -00:20)") + "</label>" +
      '  <textarea id="hr-lines" class="field-input" rows="5">04:15\n03:50\n01:25</textarea>' +
      '  <div id="hr-sum-out" class="vf-winner-banner" style="margin-top:14px"></div>' +
      "</div>";

    bindTabs(root);

    function toMin(t) {
      if (!t || t.indexOf(":") === -1) return 0;
      var p = t.split(":");
      return (parseInt(p[0], 10) || 0) * 60 + (parseInt(p[1], 10) || 0);
    }
    function fmtMin(m) {
      var sign = m < 0 ? "-" : "";
      var a = Math.abs(Math.round(m));
      return sign + String(Math.floor(a / 60)).padStart(2, "0") + "h " + String(a % 60).padStart(2, "0") + "m";
    }

    function calcShift() {
      var tIn = toMin(document.getElementById("hr-in").value);
      var tLo = toMin(document.getElementById("hr-lo").value);
      var tLi = toMin(document.getElementById("hr-li").value);
      var tOut = toMin(document.getElementById("hr-out").value);
      var tStd = toMin(document.getElementById("hr-std").value);
      var rate = parseFloat(document.getElementById("hr-rate").value) || 0;

      if (tOut < tIn) tOut += 1440; // overnight shift support
      var gross = Math.max(0, tOut - tIn);
      var lunch = (tLi >= tLo && tLo > 0 && tLi > 0) ? (tLi - tLo) : 0;
      var worked = Math.max(0, gross - lunch);
      var balance = worked - tStd;
      var decHrs = (worked / 60).toFixed(2);
      var estPay = rate > 0 ? ((pt ? "R$ " : "$ ") + ((worked / 60) * rate).toFixed(2)) : (decHrs + " h");

      document.getElementById("hr-shift-out").innerHTML =
        '<div class="fx-result-pill"><strong>' + fmtMin(worked) + "</strong><span>" + (pt ? "Horas Trabalhadas" : "Net Worked") + "</span></div>" +
        '<div class="fx-result-pill"><strong>' + fmtMin(lunch) + "</strong><span>" + (pt ? "Intervalo" : "Break Time") + "</span></div>" +
        '<div class="fx-result-pill"><strong>' + (balance >= 0 ? "+" : "") + fmtMin(balance) + "</strong><span>" + (balance >= 0 ? (pt ? "Hora Extra / Saldo" : "Overtime / Balance") : (pt ? "Saldo Negativo" : "Shortfall")) + "</span></div>" +
        '<div class="fx-result-pill"><strong>' + estPay + "</strong><span>" + (rate > 0 ? (pt ? "Valor Estimado" : "Estimated Pay") : (pt ? "Horas Decimais" : "Decimal Hours")) + "</span></div>";
    }

    function calcSum() {
      var lines = document.getElementById("hr-lines").value.split(/\r?\n/);
      var total = 0;
      lines.forEach(function (ln) {
        var s = ln.trim();
        var m = s.match(/^([+-])?\s*(\d+):(\d{1,2})$/);
        if (m) {
          var sign = m[1] === "-" ? -1 : 1;
          total += sign * (parseInt(m[2], 10) * 60 + parseInt(m[3], 10));
        }
      });
      document.getElementById("hr-sum-out").innerHTML =
        (pt ? "Total acumulado: " : "Total duration: ") + "<strong>" + fmtMin(total) + "</strong> (" + (total / 60).toFixed(2) + " h)";
    }

    ["hr-in", "hr-lo", "hr-li", "hr-out", "hr-std", "hr-rate"].forEach(function (id) { document.getElementById(id).oninput = calcShift; });
    document.getElementById("hr-lines").oninput = calcSum;
    calcShift(); calcSum();
  }

  /* ========================================================================
     6. MY IP & IP GEOLOCATION LOOKUP (MULTI-PROVIDER CORS HTTPS)
     ======================================================================== */
  function initIpTool(root, locale, color) {
    var pt = locale === "pt";
    root.innerHTML =
      '<div class="vf-tabs">' +
      '  <button type="button" class="vf-tab-btn active" data-tab="mine">' + (pt ? "Meu IP Atual" : "My Public IP") + "</button>" +
      '  <button type="button" class="vf-tab-btn" data-tab="lookup">' + (pt ? "Localizar Qualquer IP" : "Lookup Any IP") + "</button>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="mine">' +
      '  <div id="ip-mine-box" class="vf-result-box">' + (pt ? "Detectando seu IP público..." : "Detecting your public IP...") + "</div>" +
      '  <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">' +
      '    <button type="button" id="ip-cp" class="btn btn-' + color + ' btn-sm">' + (pt ? "Copiar Meu IP" : "Copy My IP") + "</button>" +
      '    <button type="button" id="ip-refresh" class="btn btn-outline btn-sm">' + (pt ? "Atualizar" : "Refresh") + "</button>" +
      "  </div>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="lookup" style="display:none">' +
      '  <label class="field-label">' + (pt ? "Endereço IP (IPv4 ou IPv6)" : "IP Address (IPv4 or IPv6)") + "</label>" +
      '  <div style="display:flex;gap:8px"><input id="ip-q" class="field-input" placeholder="8.8.8.8"><button type="button" id="ip-go" class="btn btn-' + color + '">' + (pt ? "Localizar IP" : "Lookup IP") + "</button></div>" +
      '  <div id="ip-lk-box" class="vf-result-box" style="margin-top:14px;display:none"></div>' +
      "</div>";

    bindTabs(root);
    var currentIp = "";

    async function fetchIpInfo(targetIp) {
      var clean = targetIp ? encodeURIComponent(targetIp.trim()) : "";
      // Provider 1: ipwho.is (CORS *, free, no key)
      try {
        var r1 = await fetch("https://ipwho.is/" + clean);
        if (r1.ok) {
          var j1 = await r1.json();
          if (j1 && j1.success !== false && j1.ip) {
            return {
              ip: j1.ip,
              type: j1.type || "",
              city: j1.city || "",
              region: j1.region || "",
              country: j1.country || "",
              countryCode: j1.country_code || "",
              isp: (j1.connection && (j1.connection.isp || j1.connection.org)) || "",
              asn: (j1.connection && j1.connection.asn) ? ("AS" + j1.connection.asn) : "",
              tz: (j1.timezone && j1.timezone.id) || "",
              lat: j1.latitude,
              lon: j1.longitude
            };
          }
        }
      } catch (e1) {}
      // Provider 2: ipapi.co
      try {
        var r2 = await fetch("https://ipapi.co/" + (clean ? clean + "/json/" : "json/"));
        if (r2.ok) {
          var j2 = await r2.json();
          if (j2 && !j2.error && j2.ip) {
            return {
              ip: j2.ip,
              type: j2.version || "",
              city: j2.city || "",
              region: j2.region || "",
              country: j2.country_name || "",
              countryCode: j2.country_code || "",
              isp: j2.org || "",
              asn: j2.asn || "",
              tz: j2.timezone || "",
              lat: j2.latitude,
              lon: j2.longitude
            };
          }
        }
      } catch (e2) {}
      // Provider 3: ipify (IP only fallback for self)
      if (!clean) {
        var r3 = await fetch("https://api.ipify.org?format=json");
        if (r3.ok) {
          var j3 = await r3.json();
          if (j3 && j3.ip) return { ip: j3.ip };
        }
      }
      throw new Error("lookup_failed");
    }

    function renderIpCard(el, info) {
      var mapLink = (info.lat != null && info.lon != null)
        ? ' <a href="https://www.openstreetmap.org/?mlat=' + encodeURIComponent(info.lat) + "&mlon=" + encodeURIComponent(info.lon) + '#map=11/' + encodeURIComponent(info.lat) + "/" + encodeURIComponent(info.lon) + '" target="_blank" rel="noopener noreferrer" style="color:var(--blue);font-weight:700">' + (pt ? "Ver no mapa ↗" : "View on map ↗") + "</a>"
        : "";
      el.innerHTML =
        '<div style="font-size:28px;font-weight:900;font-family:monospace;color:#0f172a;word-break:break-all">' + esc(info.ip) + "</div>" +
        '<div class="vf-spec-wrap" style="margin-top:12px"><table class="vf-spec-table"><tbody>' +
        '<tr><th>' + (pt ? "Localização" : "Location") + "</th><td>" + esc([info.city, info.region, info.country].filter(Boolean).join(", ") || "—") + mapLink + "</td></tr>" +
        '<tr><th>' + (pt ? "Provedor / ISP" : "ISP / Organization") + "</th><td>" + esc(info.isp || "—") + (info.asn ? " (" + esc(info.asn) + ")" : "") + "</td></tr>" +
        '<tr><th>' + (pt ? "Fuso Horário" : "Timezone") + "</th><td>" + esc(info.tz || "—") + "</td></tr>" +
        '<tr><th>' + (pt ? "Protocolo" : "IP Version") + "</th><td>" + esc(info.type || (info.ip.indexOf(":") !== -1 ? "IPv6" : "IPv4")) + "</td></tr>" +
        "</tbody></table></div>";
    }

    async function loadMine() {
      var box = document.getElementById("ip-mine-box");
      box.textContent = pt ? "Consultando seu IP..." : "Detecting your IP...";
      track("process_started", { tool: "my-ip", mode: "self" });
      try {
        var info = await fetchIpInfo("");
        currentIp = info.ip;
        renderIpCard(box, info);
        track("process_success", { tool: "my-ip", mode: "self" });
      } catch (e) {
        track("process_error", { tool: "my-ip", error_code: "fetch_failed" });
        box.innerHTML = '<div class="alert-error">' + (pt ? "Não foi possível consultar o IP (verifique se algum bloqueador de rede está impedindo a consulta)." : "Could not detect IP (check if an ad/tracker blocker blocked the lookup).") + "</div>";
      }
    }

    document.getElementById("ip-cp").onclick = function () { copyText(currentIp, this, pt ? "IP Copiado!" : "IP Copied!"); };
    document.getElementById("ip-refresh").onclick = loadMine;
    document.getElementById("ip-go").onclick = async function () {
      var q = document.getElementById("ip-q").value.trim();
      if (!q) return;
      var box = document.getElementById("ip-lk-box");
      box.style.display = "block";
      box.textContent = pt ? "Localizando IP..." : "Looking up IP...";
      track("process_started", { tool: "my-ip", mode: "lookup" });
      try {
        var info = await fetchIpInfo(q);
        renderIpCard(box, info);
        track("process_success", { tool: "my-ip", mode: "lookup" });
      } catch (e) {
        track("process_error", { tool: "my-ip", error_code: "ip_not_found" });
        box.innerHTML = '<div class="alert-error">' + (pt ? "IP inválido ou consulta indisponível no momento." : "Invalid IP address or lookup temporarily unavailable.") + "</div>";
      }
    };

    loadMine();
  }

  /* ========================================================================
     7. DNS LOOKUP (CLOUDFLARE DoH + GOOGLE DoH FALLBACK)
     ======================================================================== */
  function initDnsTool(root, locale, color) {
    var pt = locale === "pt";
    var TYPES = ["A", "AAAA", "CNAME", "MX", "TXT", "NS", "SOA", "CAA"];
    root.innerHTML =
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '  <input id="dn-dom" class="field-input" style="flex:1;min-width:220px" value="example.com" placeholder="' + (pt ? "exemplo.com.br" : "example.com") + '">' +
      '  <select id="dn-type" class="field-input" style="max-width:150px"><option value="ALL">' + (pt ? "Todos (ALL)" : "All Records") + "</option>" +
      TYPES.map(function (t) { return '<option value="' + t + '">' + t + "</option>"; }).join("") + "</select>" +
      '  <button type="button" id="dn-go" class="btn btn-' + color + '">' + (pt ? "Consultar DNS" : "Lookup DNS") + "</button>" +
      "</div>" +
      '<p class="vf-hint">' + (pt ? "Consulta em tempo real via Cloudflare DNS-over-HTTPS (com fallback Google Public DNS)." : "Live queries via Cloudflare DNS-over-HTTPS (with Google Public DNS fallback).") + "</p>" +
      '<div id="dn-out" style="margin-top:16px"></div>';

    var TYPE_NAMES = { 1: "A", 2: "NS", 5: "CNAME", 6: "SOA", 15: "MX", 16: "TXT", 28: "AAAA", 257: "CAA" };

    async function queryType(domain, type) {
      var urls = [
        { u: "https://cloudflare-dns.com/dns-query?name=" + encodeURIComponent(domain) + "&type=" + type, h: { Accept: "application/dns-json" } },
        { u: "https://dns.google/resolve?name=" + encodeURIComponent(domain) + "&type=" + type, h: {} }
      ];
      for (var i = 0; i < urls.length; i++) {
        try {
          var r = await fetch(urls[i].u, { headers: urls[i].h });
          if (r.ok) {
            var j = await r.json();
            return (j.Answer || []).map(function (a) {
              return { type: TYPE_NAMES[a.type] || type, name: a.name, ttl: a.TTL, data: a.data };
            });
          }
        } catch (e) {}
      }
      return [];
    }

    async function run() {
      var raw = document.getElementById("dn-dom").value.trim().toLowerCase().replace(/^https?:\/\//, "").split("/")[0].replace(/\.$/, "");
      if (!raw || raw.indexOf(".") === -1) return;
      var sel = document.getElementById("dn-type").value;
      var list = sel === "ALL" ? TYPES : [sel];
      var out = document.getElementById("dn-out");
      out.innerHTML = '<div class="progress-box"><strong>' + (pt ? "Consultando registros DNS..." : "Querying DNS records...") + "</strong></div>";
      track("process_started", { tool: "dns-lookup", record_type: sel });
      try {
        var results = await Promise.all(list.map(function (t) { return queryType(raw, t); }));
        var rows = [];
        results.forEach(function (arr) { arr.forEach(function (item) { rows.push(item); }); });
        if (!rows.length) {
          out.innerHTML = '<div class="vf-result-box">' + (pt ? "Nenhum registro encontrado para " : "No DNS records found for ") + "<strong>" + esc(raw) + "</strong>.</div>";
          track("process_success", { tool: "dns-lookup", count: 0 });
          return;
        }
        out.innerHTML =
          '<div class="vf-spec-wrap"><table class="vf-spec-table"><thead><tr><th>' + (pt ? "Tipo" : "Type") + "</th><th>Host</th><th>TTL</th><th>" + (pt ? "Valor / Destino" : "Value / Target") + "</th></tr></thead><tbody>" +
          rows.map(function (r) {
            return '<tr><td><span class="tool-ribbon badge-blue">' + esc(r.type) + '</span></td><td style="font-family:monospace">' + esc(r.name) + "</td><td>" + esc(r.ttl) + 's</td><td style="font-family:monospace;word-break:break-all">' + esc(r.data) + "</td></tr>";
          }).join("") + "</tbody></table></div>";
        track("process_success", { tool: "dns-lookup", count: rows.length });
      } catch (err) {
        track("process_error", { tool: "dns-lookup", error_code: "doh_failed" });
        out.innerHTML = '<div class="alert-error">' + (pt ? "Falha ao consultar DNS." : "DNS lookup failed.") + "</div>";
      }
    }

    document.getElementById("dn-go").onclick = run;
    document.getElementById("dn-dom").addEventListener("keydown", function (e) { if (e.key === "Enter") run(); });
    run();
  }

  /* ========================================================================
     8. WHOIS / RDAP DOMAIN LOOKUP (REGISTRO.BR + VERISIGN + RDAP.ORG)
     ======================================================================== */
  function initWhoisTool(root, locale, color) {
    var pt = locale === "pt";
    root.innerHTML =
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '  <input id="wh-dom" class="field-input" style="flex:1;min-width:220px" value="" placeholder="' + (pt ? "ex.: exemplo.com.br ou example.com" : "e.g. example.com") + '">' +
      '  <button type="button" id="wh-go" class="btn btn-' + color + '">' + (pt ? "Consultar Whois / RDAP" : "Lookup Whois / RDAP") + "</button>" +
      "</div>" +
      '<p class="vf-hint">' + (pt ? "Usa o protocolo oficial RDAP (substituto moderno do Whois em HTTPS) direto no Registro.br (.br) e rdap.org (.com, .net, .org, .io, etc.)." : "Queries official HTTPS RDAP endpoints (Registro.br for .br, Verisign for .com/.net, and rdap.org for global TLDs).") + "</p>" +
      '<div id="wh-out" style="margin-top:16px"></div>';

    async function fetchRdap(domain) {
      var urls = [];
      if (domain.endsWith(".br")) urls.push("https://rdap.registro.br/domain/" + encodeURIComponent(domain));
      else if (domain.endsWith(".com")) urls.push("https://rdap.verisign.com/com/v1/domain/" + encodeURIComponent(domain));
      else if (domain.endsWith(".net")) urls.push("https://rdap.verisign.com/net/v1/domain/" + encodeURIComponent(domain));
      urls.push("https://rdap.org/domain/" + encodeURIComponent(domain));

      var lastStatus = 0;
      for (var i = 0; i < urls.length; i++) {
        try {
          var r = await fetch(urls[i], { headers: { Accept: "application/rdap+json, application/json" } });
          lastStatus = r.status;
          if (r.status === 404) return { available: true };
          if (r.ok) {
            var j = await r.json();
            if (j && j.objectClassName === "domain") return { available: false, data: j };
            if (domain.endsWith(".br") && (!j || !j.objectClassName)) return { reserved: true };
          }
        } catch (e) {}
      }
      throw new Error("rdap_status_" + lastStatus);
    }

    function extractEntityName(entities) {
      if (!Array.isArray(entities)) return "";
      for (var i = 0; i < entities.length; i++) {
        var vc = entities[i].vcardArray;
        if (Array.isArray(vc) && Array.isArray(vc[1])) {
          for (var k = 0; k < vc[1].length; k++) {
            if (vc[1][k][0] === "fn" && vc[1][k][3]) return String(vc[1][k][3]);
          }
        }
        if (entities[i].handle) return entities[i].handle;
      }
      return "";
    }

    function isBlockedDomain(d) {
      var clean = String(d || "").toLowerCase().replace(/\.+$/, "").split(":")[0];
      var blocked = ["vincofer.com", "vincofer.com.br"];
      for (var i = 0; i < blocked.length; i++) {
        if (clean === blocked[i] || clean.endsWith("." + blocked[i])) return true;
      }
      return false;
    }

    async function run() {
      var dom = document.getElementById("wh-dom").value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0].replace(/\.+$/, "").split(":")[0];
      if (!dom || dom.indexOf(".") === -1) return;
      var out = document.getElementById("wh-out");
      if (isBlockedDomain(dom)) {
        out.innerHTML = '<div class="vf-result-box">' + (pt ? "A consulta Whois/RDAP para este domínio está desativada nesta ferramenta." : "Whois/RDAP lookup is disabled for this domain in this tool.") + "</div>";
        return;
      }
      out.innerHTML = '<div class="progress-box"><strong>' + (pt ? "Consultando RDAP / Whois..." : "Querying RDAP / Whois...") + "</strong></div>";
      track("process_started", { tool: "whois-lookup" });
      try {
        var res = await fetchRdap(dom);
        if (res.available) {
          out.innerHTML = '<div class="vf-winner-banner" style="background:#ecfdf5;border-color:#a7f3d0;color:#065f46"><strong>✓ ' + esc(dom) + "</strong> — " + (pt ? "Domínio aparentemente DISPONÍVEL para registro (HTTP 404 no RDAP)." : "Domain appears AVAILABLE for registration (RDAP 404).") + "</div>";
          track("process_success", { tool: "whois-lookup", status: "available" });
          return;
        }
        if (res.reserved) {
          out.innerHTML = '<div class="vf-result-box"><strong>' + esc(dom) + "</strong> — " + (pt ? "Domínio em fila / aguardando processo de liberação no Registro.br." : "Domain is in a pending release/waiting state.") + "</div>";
          return;
        }
        var d = res.data;
        var evs = {};
        (d.events || []).forEach(function (ev) {
          if (ev.eventAction && ev.eventDate) evs[ev.eventAction] = new Date(ev.eventDate).toLocaleString(pt ? "pt-BR" : "en-US");
        });
        var ns = (d.nameservers || []).map(function (n) { return n.ldhName; }).filter(Boolean).join(", ");
        var st = (d.status || []).join(", ");
        var holder = extractEntityName(d.entities);

        out.innerHTML =
          '<div class="vf-spec-wrap"><table class="vf-spec-table"><tbody>' +
          '<tr><th>' + (pt ? "Domínio" : "Domain") + '</th><td><strong>' + esc(d.ldhName || dom) + '</strong> <span class="tool-ribbon badge-amber">' + (pt ? "Registrado" : "Registered") + "</span></td></tr>" +
          '<tr><th>' + (pt ? "Titular / Registrar" : "Holder / Registrar") + "</th><td>" + esc(holder || "—") + "</td></tr>" +
          '<tr><th>' + (pt ? "Criação / Registro" : "Created") + "</th><td>" + esc(evs.registration || "—") + "</td></tr>" +
          '<tr><th>' + (pt ? "Última Alteração" : "Last Updated") + "</th><td>" + esc(evs["last changed"] || evs["last update of RDAP database"] || "—") + "</td></tr>" +
          '<tr><th>' + (pt ? "Expiração" : "Expires") + "</th><td>" + esc(evs.expiration || "—") + "</td></tr>" +
          '<tr><th>Status</th><td style="font-family:monospace">' + esc(st || "—") + "</td></tr>" +
          '<tr><th>Nameservers (DNS)</th><td style="font-family:monospace">' + esc(ns || "—") + "</td></tr>" +
          "</tbody></table></div>";
        track("process_success", { tool: "whois-lookup", status: "registered" });
      } catch (err) {
        track("process_error", { tool: "whois-lookup", error_code: "rdap_unavailable" });
        out.innerHTML = '<div class="alert-error">' + (pt ? "Este TLD não permitiu consulta RDAP direta pelo navegador ou atingiu limite temporário. Tente novamente ou use a Consulta DNS." : "This TLD did not allow direct browser RDAP or hit a rate limit. Try again or check DNS Lookup.") + "</div>";
      }
    }

    document.getElementById("wh-go").onclick = run;
    document.getElementById("wh-dom").addEventListener("keydown", function (e) { if (e.key === "Enter") run(); });
  }

  /* ========================================================================
     9. WHATSAPP LINK + HTML BUTTON + QR CODE GENERATOR
     ======================================================================== */
  function initWaLinkTool(root, locale, color) {
    var pt = locale === "pt";
    root.innerHTML =
      '<div class="vf-split-grid">' +
      '  <div class="vf-panel">' +
      '    <div class="option-grid">' +
      '      <div><label class="field-label">' + (pt ? "DDI (País)" : "Country Code") + '</label><input id="wa-cc" class="field-input" value="' + (pt ? "55" : "1") + '" placeholder="55"></div>' +
      '      <div><label class="field-label">' + (pt ? "WhatsApp (DDD + Número)" : "Phone Number") + '</label><input id="wa-num" class="field-input" placeholder="' + (pt ? "11 99999-9999" : "555 123 4567") + '"></div>' +
      "    </div>" +
      '    <div style="margin-top:10px"><label class="field-label">' + (pt ? "Mensagem inicial automática (opcional)" : "Pre-filled Message (optional)") + '</label><textarea id="wa-msg" class="field-input" rows="3" placeholder="' + (pt ? "Olá! Vim pelo site e gostaria de um orçamento." : "Hi! I found your site and would like a quote.") + '"></textarea></div>' +
      '    <div style="margin-top:12px"><label class="field-label">' + (pt ? "Seu Link Direto (wa.me)" : "Your Direct Link (wa.me)") + '</label>' +
      '      <div style="display:flex;gap:8px"><input id="wa-link" class="field-input" readonly style="font-family:monospace;background:#fff"><button type="button" id="wa-cp" class="btn btn-' + color + ' btn-sm">' + (pt ? "Copiar" : "Copy") + "</button></div>" +
      "    </div>" +
      '    <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">' +
      '      <a id="wa-test" href="#" target="_blank" rel="noopener noreferrer" class="btn btn-emerald btn-sm">' + (pt ? "Testar no WhatsApp ↗" : "Open in WhatsApp ↗") + "</a>" +
      '      <button type="button" id="wa-cp-html" class="btn btn-outline btn-sm">' + (pt ? "Copiar Botão HTML" : "Copy HTML Button") + "</button>" +
      "    </div>" +
      "  </div>" +
      '  <div class="vf-panel" style="text-align:center">' +
      '    <label class="field-label">' + (pt ? "Prévia da Mensagem & QR Code" : "Message Preview & QR Code") + "</label>" +
      '    <div id="wa-bubble" class="vf-wa-bubble"></div>' +
      '    <div id="wa-qr" style="display:inline-block;padding:12px;background:#fff;border-radius:12px;border:1px solid var(--border);margin-top:12px"></div>' +
      '    <div style="margin-top:10px"><button type="button" id="wa-dl-qr" class="btn btn-outline btn-sm">⬇ ' + (pt ? "Baixar QR Code PNG" : "Download QR PNG") + "</button></div>" +
      "  </div>" +
      "</div>";

    var qrReady = false;
    loadScript("https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js").then(function () { qrReady = true; update(); }).catch(function () {});

    function buildUrl() {
      var cc = document.getElementById("wa-cc").value.replace(/\D/g, "");
      var num = document.getElementById("wa-num").value.replace(/\D/g, "");
      var msg = document.getElementById("wa-msg").value.trim();
      var full = cc + num;
      if (!full) return "";
      return "https://wa.me/" + full + (msg ? "?text=" + encodeURIComponent(msg) : "");
    }

    function update() {
      var url = buildUrl();
      var msg = document.getElementById("wa-msg").value.trim();
      document.getElementById("wa-link").value = url || (pt ? "Digite seu número acima..." : "Enter phone number above...");
      var testA = document.getElementById("wa-test");
      testA.href = url || "#";
      document.getElementById("wa-bubble").textContent = msg || (pt ? "Olá! Gostaria de mais informações." : "Hi! I'd like more information.");
      var qrBox = document.getElementById("wa-qr");
      qrBox.innerHTML = "";
      if (url && qrReady && window.QRCode) {
        new window.QRCode(qrBox, { text: url, width: 164, height: 164, correctLevel: window.QRCode.CorrectLevel.M });
      }
    }

    ["wa-cc", "wa-num", "wa-msg"].forEach(function (id) { document.getElementById(id).oninput = update; });
    document.getElementById("wa-cp").onclick = function () {
      var u = buildUrl();
      if (!u) return;
      copyText(u, this, pt ? "Copiado!" : "Copied!");
      track("process_success", { tool: "whatsapp-link" });
    };
    document.getElementById("wa-cp-html").onclick = function () {
      var u = buildUrl();
      if (!u) return;
      var snippet = '<a href="' + u + '" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#25D366;color:#fff;padding:12px 20px;border-radius:999px;font-weight:700;text-decoration:none">' + (pt ? "Falar no WhatsApp" : "Chat on WhatsApp") + "</a>";
      copyText(snippet, this, pt ? "HTML Copiado!" : "HTML Copied!");
    };
    document.getElementById("wa-dl-qr").onclick = function () {
      var c = document.querySelector("#wa-qr canvas");
      var im = document.querySelector("#wa-qr img");
      if (c) {
        c.toBlob(function (b) { downloadBlob(b, "whatsapp-qrcode.png", "whatsapp-link", "png"); }, "image/png");
      } else if (im && im.src) {
        var a = document.createElement("a"); a.href = im.src; a.download = "whatsapp-qrcode.png"; a.click();
        track("file_download", { tool: "whatsapp-link", format: "png" });
      }
    };
    update();
  }

  /* ========================================================================
     10. INSTAGRAM UNFOLLOWERS ANALYZER (100% LOCAL OFFICIAL META EXPORT)
     ======================================================================== */
  function initIgCheckerTool(root, locale, color) {
    var pt = locale === "pt";
    root.innerHTML =
      '<div class="vf-tabs">' +
      '  <button type="button" class="vf-tab-btn active" data-tab="nf">' + (pt ? "Não Te Seguem de Volta" : "Not Following Back") + "</button>" +
      '  <button type="button" class="vf-tab-btn" data-tab="diff">' + (pt ? "Quem Deixou de me Seguir?" : "Who Unfollowed Me?") + "</button>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="nf">' +
      '  <div class="option-grid">' +
      '    <div class="vf-panel"><label class="field-label">1. ' + (pt ? "Arquivo de Seguidores (followers_1.json ou .html)" : "Followers file (followers_1.json or .html)") + '</label><input id="ig-f1" type="file" accept=".json,.html,.htm" multiple class="field-input"><p id="ig-f1-st" class="vf-hint"></p></div>' +
      '    <div class="vf-panel"><label class="field-label">2. ' + (pt ? "Arquivo de Seguindo (following.json ou .html)" : "Following file (following.json or .html)") + '</label><input id="ig-f2" type="file" accept=".json,.html,.htm" multiple class="field-input"><p id="ig-f2-st" class="vf-hint"></p></div>' +
      "  </div>" +
      '  <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap">' +
      '    <button type="button" id="ig-run" class="btn btn-' + color + '">' + (pt ? "Comparar Localmente (Sem Senha)" : "Compare Locally (No Password)") + "</button>" +
      '    <button type="button" id="ig-csv" class="btn btn-outline" style="display:none">⬇ ' + (pt ? "Baixar CSV" : "Download CSV") + "</button>" +
      "  </div>" +
      '  <div id="ig-out" style="margin-top:16px"></div>' +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="diff" style="display:none">' +
      '  <div class="option-grid">' +
      '    <div class="vf-panel"><label class="field-label">1. ' + (pt ? "Seguidores ANTERIOR (exportação antiga)" : "OLDER Followers export (.json/.html)") + '</label><input id="ig-old" type="file" accept=".json,.html,.htm" multiple class="field-input"></div>' +
      '    <div class="vf-panel"><label class="field-label">2. ' + (pt ? "Seguidores ATUAL (exportação recente)" : "NEWER Followers export (.json/.html)") + '</label><input id="ig-new" type="file" accept=".json,.html,.htm" multiple class="field-input"></div>' +
      "  </div>" +
      '  <div style="margin-top:12px"><button type="button" id="ig-diff-run" class="btn btn-' + color + '">' + (pt ? "Descobrir Quem Saiu / Entrou" : "Compare Snapshots") + "</button></div>" +
      '  <div id="ig-diff-out" style="margin-top:16px"></div>' +
      "</div>";

    bindTabs(root);

    function extractUsernamesFromObj(obj, outSet) {
      if (!obj) return;
      if (Array.isArray(obj)) {
        obj.forEach(function (it) { extractUsernamesFromObj(it, outSet); });
      } else if (typeof obj === "object") {
        if (typeof obj.title === "string" && obj.title.trim() && /^[a-z0-9._]{1,35}$/i.test(obj.title.trim()) && Array.isArray(obj.string_list_data)) {
          outSet.add(obj.title.trim().toLowerCase());
        }
        if (Array.isArray(obj.string_list_data)) {
          obj.string_list_data.forEach(function (entry) {
            if (entry && typeof entry.value === "string" && entry.value.trim()) {
              outSet.add(entry.value.trim().toLowerCase());
            } else if (entry && typeof entry.href === "string") {
              var m = entry.href.match(/instagram\.com\/(?:_u\/)?([a-z0-9._]+)/i);
              if (m && m[1]) outSet.add(m[1].toLowerCase());
            }
          });
        }
        Object.keys(obj).forEach(function (k) {
          if (k !== "string_list_data") extractUsernamesFromObj(obj[k], outSet);
        });
      }
    }

    async function parseExportFiles(fileList) {
      var set = new Set();
      for (var i = 0; i < fileList.length; i++) {
        var txt = await fileList[i].text();
        var trimmed = txt.trim();
        if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
          try {
            extractUsernamesFromObj(JSON.parse(trimmed), set);
            continue;
          } catch (e) {}
        }
        // HTML export fallback: parse instagram.com/username links
        var re = /instagram\.com\/(?:_u\/)?([a-z0-9._]{1,35})/gi;
        var m;
        while ((m = re.exec(txt)) !== null) {
          var u = m[1].toLowerCase();
          if (u !== "p" && u !== "reel" && u !== "explore" && u !== "accounts" && u !== "stories") set.add(u);
        }
      }
      return set;
    }

    function renderUserList(title, arr, badgeCls) {
      if (!arr.length) return '<div class="vf-result-box" style="margin-top:10px"><strong>' + esc(title) + " (0)</strong></div>";
      return (
        '<details open class="vf-faq-item" style="margin-top:10px"><summary>' + esc(title) + ' <span class="tool-ribbon ' + badgeCls + '">' + arr.length + "</span></summary>" +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;max-height:320px;overflow-y:auto">' +
        arr.map(function (u) {
          return '<a class="chip" href="https://www.instagram.com/' + encodeURIComponent(u) + '/" target="_blank" rel="noopener noreferrer">@' + esc(u) + "</a>";
        }).join("") + "</div></details>"
      );
    }

    var lastCsv = "";
    document.getElementById("ig-f1").onchange = function () {
      if (this.files.length) track("file_selected", { tool: "ig-checker", file_count: this.files.length });
    };
    document.getElementById("ig-f2").onchange = function () {
      if (this.files.length) track("file_selected", { tool: "ig-checker", file_count: this.files.length });
    };

    document.getElementById("ig-run").onclick = async function () {
      var f1 = document.getElementById("ig-f1").files;
      var f2 = document.getElementById("ig-f2").files;
      var out = document.getElementById("ig-out");
      if (!f1.length || !f2.length) {
        out.innerHTML = '<div class="alert-error">' + (pt ? "Selecione ambos os arquivos: Seguidores (followers_1) e Seguindo (following)." : "Please select both files: Followers (followers_1) and Following (following).") + "</div>";
        return;
      }
      track("process_started", { tool: "ig-checker", mode: "not_following_back" });
      try {
        var followers = await parseExportFiles(f1);
        var following = await parseExportFiles(f2);
        var notBack = Array.from(following).filter(function (u) { return !followers.has(u); }).sort();
        var fans = Array.from(followers).filter(function (u) { return !following.has(u); }).sort();
        var mutual = Array.from(following).filter(function (u) { return followers.has(u); }).sort();

        out.innerHTML =
          '<div class="fx-result-bar">' +
          '  <div class="fx-result-pill"><strong>' + followers.size + "</strong><span>" + (pt ? "Seguidores" : "Followers") + "</span></div>" +
          '  <div class="fx-result-pill"><strong>' + following.size + "</strong><span>" + (pt ? "Seguindo" : "Following") + "</span></div>" +
          '  <div class="fx-result-pill"><strong>' + notBack.length + "</strong><span>" + (pt ? "Não seguem de volta" : "Not following back") + "</span></div>" +
          '  <div class="fx-result-pill"><strong>' + mutual.length + "</strong><span>" + (pt ? "Mútuos" : "Mutuals") + "</span></div>" +
          "</div>" +
          renderUserList(pt ? "Não te seguem de volta" : "Not following you back", notBack, "badge-rose") +
          renderUserList(pt ? "Fãs (te seguem e você não segue)" : "Fans (you don't follow back)", fans, "badge-blue");

        lastCsv = "username,profile_url\n" + notBack.map(function (u) { return u + ",https://www.instagram.com/" + u + "/"; }).join("\n");
        document.getElementById("ig-csv").style.display = notBack.length ? "" : "none";
        track("process_success", { tool: "ig-checker", mode: "not_following_back" });
      } catch (err) {
        track("process_error", { tool: "ig-checker", error_code: "parse_failed" });
        out.innerHTML = '<div class="alert-error">' + (pt ? "Não foi possível ler os arquivos. Use o JSON ou HTML oficial baixado na Central de Contas do Instagram." : "Could not parse files. Use the official JSON or HTML export from Instagram Accounts Center.") + "</div>";
      }
    };

    document.getElementById("ig-csv").onclick = function () {
      if (!lastCsv) return;
      downloadBlob(new Blob([lastCsv], { type: "text/csv;charset=utf-8" }), "not-following-back.csv", "ig-checker", "csv");
    };

    document.getElementById("ig-diff-run").onclick = async function () {
      var fo = document.getElementById("ig-old").files;
      var fn = document.getElementById("ig-new").files;
      var out = document.getElementById("ig-diff-out");
      if (!fo.length || !fn.length) {
        out.innerHTML = '<div class="alert-error">' + (pt ? "Selecione a exportação antiga e a exportação mais recente." : "Select both an older and newer followers export.") + "</div>";
        return;
      }
      track("process_started", { tool: "ig-checker", mode: "diff" });
      try {
        var oldSet = await parseExportFiles(fo);
        var newSet = await parseExportFiles(fn);
        var unfollowed = Array.from(oldSet).filter(function (u) { return !newSet.has(u); }).sort();
        var gained = Array.from(newSet).filter(function (u) { return !oldSet.has(u); }).sort();
        out.innerHTML =
          renderUserList(pt ? "Deixaram de te seguir (ou desativaram)" : "Unfollowed you (or deactivated)", unfollowed, "badge-rose") +
          renderUserList(pt ? "Novos seguidores" : "New followers", gained, "badge-emerald");
        track("process_success", { tool: "ig-checker", mode: "diff" });
      } catch (e) {
        track("process_error", { tool: "ig-checker", error_code: "diff_parse_failed" });
      }
    };
  }

  /* ========================================================================
     BOOTSTRAP
     ======================================================================== */
  window.addEventListener("DOMContentLoaded", function () {
    var root = document.getElementById("v17-workspace");
    if (!root) return;
    var engine = root.getAttribute("data-engine");
    var locale = root.getAttribute("data-locale") === "pt" ? "pt" : "en";
    var color = root.getAttribute("data-color") || "blue";

    track("tool_open", { tool: engine, locale: locale });

    if (engine === "crop-tool") initCropTool(root, locale, color);
    else if (engine === "receipt-tool") initReceiptTool(root, locale, color);
    else if (engine === "edit-pdf-tool") initEditPdfTool(root, locale, color);
    else if (engine === "scanner-tool") initScannerTool(root, locale, color);
    else if (engine === "hours-tool") initHoursTool(root, locale, color);
    else if (engine === "ip-tool") initIpTool(root, locale, color);
    else if (engine === "dns-tool") initDnsTool(root, locale, color);
    else if (engine === "whois-tool") initWhoisTool(root, locale, color);
    else if (engine === "wa-link-tool") initWaLinkTool(root, locale, color);
    else if (engine === "ig-checker-tool") initIgCheckerTool(root, locale, color);
  });
})();
