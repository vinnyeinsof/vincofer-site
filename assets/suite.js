/* ==========================================================================
   VINCOFER TOOLS v16 — BARCODE, TEXT, DIFF, ENCODER, RANDOM, DEV, DATE & CALC
   100% Client-Side, Zero Upload, Privacy-First
   ========================================================================== */
(function () {
  "use strict";

  function track(eventName, params) {
    try {
      if (typeof window.gtag === "function") {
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

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 200);
  }

  function playBeep(freq, dur) {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      var ctx = new Ctx();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq || 740;
      gain.gain.setValueAtTime(0.14, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (dur || 0.25));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + (dur || 0.25));
    } catch (e) {}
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

  /* ========================================================================
     1. BARCODE GENERATOR 1D (PNG + SVG VECTOR + ROTATION + BATCH)
     ======================================================================== */
  async function initBarcodeTool(root, locale, color) {
    var pt = locale === "pt";
    root.innerHTML = '<div class="progress-box"><strong>' + (pt ? "Carregando gerador de código de barras..." : "Loading barcode engine...") + "</strong></div>";

    try {
      if (!window.JsBarcode) {
        try {
          await loadScript("https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js");
        } catch (e1) {
          await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jsbarcode/3.11.6/JsBarcode.all.min.js");
        }
      }
    } catch (e) {
      root.innerHTML = '<div class="alert-error">' + (pt ? "Não foi possível carregar a biblioteca de código de barras." : "Could not load barcode library.") + "</div>";
      return;
    }

    var FORMATS = {
      CODE128: {
        label: "Code 128",
        jsb: "CODE128",
        sample: "VINCOFER-2026",
        hintPt: "Letras, números e símbolos ASCII. O mais usado em logística, etiquetas e indústria.",
        hintEn: "Letters, numbers, and ASCII symbols. Most versatile standard for logistics & labels."
      },
      EAN13: {
        label: "EAN-13",
        jsb: "EAN13",
        sample: "7891234567895",
        hintPt: "12 ou 13 dígitos numéricos (o 13º dígito verificador é calculado automaticamente). Padrão de varejo no Brasil e Europa.",
        hintEn: "12 or 13 digits (check digit auto-calculated if 12 digits). Standard retail barcode worldwide."
      },
      EAN8: {
        label: "EAN-8",
        jsb: "EAN8",
        sample: "78912342",
        hintPt: "7 ou 8 dígitos numéricos. Ideal para embalagens pequenas.",
        hintEn: "7 or 8 digits. Compact retail barcode for small packages."
      },
      UPC: {
        label: "UPC-A",
        jsb: "UPC",
        sample: "036000291452",
        hintPt: "11 ou 12 dígitos numéricos. Padrão de varejo nos EUA e Canadá.",
        hintEn: "11 or 12 digits. Standard North American retail barcode."
      },
      UPCE: {
        label: "UPC-E",
        jsb: "UPCE",
        sample: "01234565",
        hintPt: "6 a 8 dígitos (começando com 0). Versão compacta do UPC-A.",
        hintEn: "6 to 8 digits (starting with 0). Compressed UPC barcode for small items."
      },
      GS1128: {
        label: "GS1-128 (EAN-128)",
        jsb: "CODE128",
        ean128: true,
        sample: "0107891234567895",
        hintPt: "Code 128 com caractere FNC1 para logística, caixas e rastreabilidade GS1.",
        hintEn: "Code 128 with FNC1 for GS1 supply chain, cartons, and pallet labels."
      },
      ISBN13: {
        label: "ISBN-13 (Livros)",
        jsb: "EAN13",
        sample: "9788535902778",
        hintPt: "12 ou 13 dígitos iniciados por 978 ou 979 (hífens são removidos automaticamente).",
        hintEn: "12 or 13 digits starting with 978 or 979 (hyphens stripped automatically)."
      },
      CODE39: {
        label: "Code 39",
        jsb: "CODE39",
        sample: "VINCOFER-39",
        hintPt: "Letras maiúsculas (A–Z), números (0–9) e - . $ / + % espaço.",
        hintEn: "Uppercase letters (A–Z), digits (0–9), and - . $ / + % space."
      },
      ITF: {
        label: "Interleaved 2 of 5 (ITF)",
        jsb: "ITF",
        sample: "1234567890",
        hintPt: "Somente números com quantidade par de dígitos. Muito usado em boletos e caixas.",
        hintEn: "Digits only with an even number of characters. Common in warehousing."
      },
      ITF14: {
        label: "ITF-14 (DUN-14)",
        jsb: "ITF14",
        sample: "17891234567892",
        hintPt: "13 ou 14 dígitos numéricos com moldura externa. Padrão para caixas master de transporte.",
        hintEn: "13 or 14 digits with bearer bars. Standard for outer shipping cartons (GTIN-14)."
      },
      MSI: {
        label: "MSI Plessey",
        jsb: "MSI",
        sample: "12345678",
        hintPt: "Somente dígitos numéricos. Usado em prateleiras e controle de estoque.",
        hintEn: "Numeric digits only. Used in inventory shelves and warehouse bins."
      },
      codabar: {
        label: "Codabar",
        jsb: "codabar",
        sample: "A123456B",
        hintPt: "Números e símbolos - $ : / . + (início/fim opcionais com A–D). Usado em bibliotecas e laboratórios.",
        hintEn: "Digits and - $ : / . + (optional A–D start/stop). Used in labs & libraries."
      },
      pharmacode: {
        label: "Pharmacode",
        jsb: "pharmacode",
        sample: "12345",
        hintPt: "Número inteiro entre 3 e 131070. Usado em embalagens farmacêuticas.",
        hintEn: "Integer from 3 to 131070. Used on pharmaceutical packaging."
      },
      EAN5: {
        label: "EAN-5 (Extensão 5 dígitos)",
        jsb: "EAN5",
        sample: "52495",
        hintPt: "5 dígitos numéricos. Complemento de preço/edição ao lado do EAN-13 ou UPC.",
        hintEn: "5 numeric digits. Price/edition add-on next to EAN-13 or UPC barcodes."
      },
      EAN2: {
        label: "EAN-2 (Extensão 2 dígitos)",
        jsb: "EAN2",
        sample: "05",
        hintPt: "2 dígitos numéricos. Complemento de edição para revistas e jornais.",
        hintEn: "2 numeric digits. Issue number add-on for magazines and periodicals."
      }
    };

    var optsHtml = Object.keys(FORMATS).map(function (k) {
      return '<option value="' + k + '">' + esc(FORMATS[k].label) + "</option>";
    }).join("");

    root.innerHTML =
      '<div class="vf-tabs">' +
      '  <button type="button" class="vf-tab-btn active" data-tab="single">' + (pt ? "Código Único" : "Single Barcode") + "</button>" +
      '  <button type="button" class="vf-tab-btn" data-tab="batch">' + (pt ? "Gerador em Lote" : "Batch Generator") + "</button>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="single">' +
      '  <div class="vf-split-grid">' +
      '    <div class="vf-panel">' +
      '      <label class="field-label">' + (pt ? "Código" : "Barcode Value") + "</label>" +
      '      <div style="display:flex;gap:8px">' +
      '        <input id="bc-val" class="field-input" value="VINCOFER-2026" placeholder="' + (pt ? "Ex.: VINCOFER-2026" : "e.g. VINCOFER-2026") + '">' +
      '        <button type="button" id="bc-sample" class="btn btn-outline btn-sm" style="white-space:nowrap">' + (pt ? "Exemplo" : "Sample") + "</button>" +
      "      </div>" +
      '      <p id="bc-hint" class="vf-hint"></p>' +
      '      <div class="option-grid" style="margin-top:12px">' +
      '        <div><label class="field-label">' + (pt ? "Tipo (Padrão)" : "Format") + '</label><select id="bc-fmt" class="field-input">' + optsHtml + "</select></div>" +
      '        <div><label class="field-label">' + (pt ? "Rotação" : "Rotation") + '</label><select id="bc-rot" class="field-input"><option value="0">0°</option><option value="90">90°</option><option value="180">180°</option><option value="270">270°</option></select></div>' +
      '        <div><label class="field-label">' + (pt ? "Largura da barra (px)" : "Bar Width (px)") + '</label><input id="bc-w" type="number" min="1" max="6" step="0.5" value="2" class="field-input"></div>' +
      '        <div><label class="field-label">' + (pt ? "Altura (px)" : "Height (px)") + '</label><input id="bc-h" type="number" min="20" max="240" value="70" class="field-input"></div>' +
      '        <div><label class="field-label">' + (pt ? "Texto abaixo das barras" : "Text Below Bars") + '</label><div style="display:flex;gap:8px"><select id="bc-show-txt" class="field-input"><option value="1">' + (pt ? "Mostrar" : "Show") + '</option><option value="0">' + (pt ? "Ocultar" : "Hide") + '</option></select><input id="bc-fsize" type="number" min="8" max="36" value="14" class="field-input" style="max-width:78px" title="Font px"></div></div>' +
      '        <div><label class="field-label">' + (pt ? "Margem / Quiet Zone (px)" : "Quiet Zone Margin (px)") + '</label><input id="bc-margin" type="number" min="0" max="40" value="12" class="field-input"></div>' +
      '        <div><label class="field-label">' + (pt ? "Cor das barras" : "Bar Color") + '</label><div class="vf-color-row"><input id="bc-fg-txt" class="field-input" value="#000000"><input id="bc-fg-pick" type="color" value="#000000"></div></div>' +
      '        <div><label class="field-label">' + (pt ? "Cor do fundo" : "Background Color") + '</label><div class="vf-color-row"><input id="bc-bg-txt" class="field-input" value="#ffffff"><input id="bc-bg-pick" type="color" value="#ffffff"></div>' +
      '          <label class="vf-check"><input id="bc-trans" type="checkbox"> ' + (pt ? "Fundo transparente (ideal p/ vetor/gráfica)" : "Transparent background (ideal for print/SVG)") + "</label>" +
      "        </div>" +
      "      </div>" +
      '      <div style="margin-top:16px"><button type="button" id="bc-gen" class="btn btn-' + color + '" style="width:100%">' + (pt ? "Gerar Código de Barras" : "Generate Barcode") + "</button></div>" +
      "    </div>" +
      '    <div class="vf-panel">' +
      '      <label class="field-label">' + (pt ? "Pré-visualização em Vetor (SVG)" : "Live Vector Preview (SVG)") + "</label>" +
      '      <div id="bc-preview-box" class="vf-bc-preview"><svg id="bc-svg"></svg></div>' +
      '      <div id="bc-err" class="alert-error" style="display:none;margin-top:10px"></div>' +
      '      <div class="vf-dl-stack" style="margin-top:14px">' +
      '        <div class="vf-png-row"><select id="bc-png-scale" class="field-input" style="max-width:128px" title="PNG Scale"><option value="2">PNG 2x</option><option value="3" selected>PNG 3x</option><option value="4">PNG 4x (Print)</option></select><button type="button" id="bc-dl-png" class="btn btn-blue" style="flex:1">' + (pt ? "Baixar PNG" : "Download PNG") + "</button></div>" +
      '        <button type="button" id="bc-dl-svg" class="btn btn-emerald">' + (pt ? "Baixar SVG (Vetor p/ Impressão)" : "Download SVG (Print Vector)") + "</button>" +
      '        <button type="button" id="bc-copy-svg" class="btn btn-outline">' + (pt ? "Copiar Código SVG" : "Copy SVG Markup") + "</button>" +
      "      </div>" +
      '      <ul class="vf-mini-notes">' +
      "        <li>" + (pt ? "SVG vetorial puro: abra direto no Illustrator, CorelDRAW ou Figma sem perder nitidez." : "Pure vector SVG: opens crisply in Illustrator, CorelDRAW, or Figma at any scale.") + "</li>" +
      "        <li>" + (pt ? "PNG 3x nítido: pronto para etiquetas térmicas, Word, Excel e documentos." : "Crisp 3x PNG: ready for labels, documents, and spreadsheets.") + "</li>" +
      "      </ul>" +
      "    </div>" +
      "  </div>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="batch" style="display:none">' +
      '  <label class="field-label">' + (pt ? "Lista de códigos (um por linha — usa o formato e as cores configurados ao lado)" : "List of codes (one per line — uses the format & colors from Single tab)") + "</label>" +
      '  <textarea id="bc-batch-in" class="field-input" rows="5" placeholder="VINCOFER-001&#10;VINCOFER-002&#10;VINCOFER-003">VINCOFER-001\nVINCOFER-002\nVINCOFER-003</textarea>' +
      '  <div style="margin-top:10px;display:flex;gap:10px;flex-wrap:wrap">' +
      '    <button type="button" id="bc-batch-gen" class="btn btn-' + color + '">' + (pt ? "Gerar Lote" : "Generate Batch") + "</button>" +
      '    <button type="button" id="bc-batch-print" class="btn btn-outline">' + (pt ? "Imprimir / Salvar PDF do Lote" : "Print / Save Batch as PDF") + "</button>" +
      "  </div>" +
      '  <div id="bc-batch-out" class="vf-batch-grid" style="margin-top:16px"></div>' +
      "</div>";

    bindTabs(root);

    var valEl = document.getElementById("bc-val");
    var fmtEl = document.getElementById("bc-fmt");
    var rotEl = document.getElementById("bc-rot");
    var wEl = document.getElementById("bc-w");
    var hEl = document.getElementById("bc-h");
    var showEl = document.getElementById("bc-show-txt");
    var fsizeEl = document.getElementById("bc-fsize");
    var marginEl = document.getElementById("bc-margin");
    var fgTxt = document.getElementById("bc-fg-txt");
    var fgPick = document.getElementById("bc-fg-pick");
    var bgTxt = document.getElementById("bc-bg-txt");
    var bgPick = document.getElementById("bc-bg-pick");
    var transEl = document.getElementById("bc-trans");
    var hintEl = document.getElementById("bc-hint");
    var errEl = document.getElementById("bc-err");
    var svgEl = document.getElementById("bc-svg");

    function syncColor(txt, pick) {
      pick.addEventListener("input", function () { txt.value = pick.value; render(); });
      txt.addEventListener("input", function () {
        if (/^#[0-9a-f]{6}$/i.test(txt.value.trim())) pick.value = txt.value.trim();
        render();
      });
    }
    syncColor(fgTxt, fgPick);
    syncColor(bgTxt, bgPick);

    function normalizeCode(fmtKey, raw) {
      var s = String(raw || "").trim();
      if (fmtKey === "ISBN13" || fmtKey === "EAN13" || fmtKey === "EAN8" || fmtKey === "UPC" || fmtKey === "UPCE" || fmtKey === "ITF14" || fmtKey === "ITF" || fmtKey === "MSI" || fmtKey === "EAN5" || fmtKey === "EAN2") {
        s = s.replace(/[-\s]/g, "");
      }
      return s;
    }

    function buildOptions(fmtKey) {
      var def = FORMATS[fmtKey] || FORMATS.CODE128;
      var opts = {
        format: def.jsb,
        width: Math.max(1, Math.min(6, parseFloat(wEl.value) || 2)),
        height: Math.max(20, Math.min(240, parseInt(hEl.value, 10) || 70)),
        displayValue: showEl.value === "1",
        fontSize: Math.max(8, Math.min(36, parseInt(fsizeEl.value, 10) || 14)),
        margin: Math.max(0, Math.min(40, parseInt(marginEl.value, 10) || 12)),
        lineColor: fgTxt.value.trim() || "#000000",
        background: transEl.checked ? "rgba(0,0,0,0)" : (bgTxt.value.trim() || "#ffffff"),
        font: "monospace"
      };
      if (def.ean128) opts.ean128 = true;
      return opts;
    }

    function getRotatedSvgString(rawSvgEl, angle, stripBg) {
      var clone = rawSvgEl.cloneNode(true);
      clone.removeAttribute("style");
      clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      if (stripBg) {
        var firstRect = clone.querySelector("rect");
        if (firstRect && firstRect.getAttribute("x") === "0" && firstRect.getAttribute("y") === "0") {
          firstRect.parentNode.removeChild(firstRect);
        }
      }
      var w = parseFloat(clone.getAttribute("width")) || 300;
      var h = parseFloat(clone.getAttribute("height")) || 120;
      if (!angle) {
        clone.setAttribute("viewBox", "0 0 " + w + " " + h);
        return { svg: new XMLSerializer().serializeToString(clone), width: w, height: h };
      }
      var inner = clone.innerHTML;
      var outW = (angle === 90 || angle === 270) ? h : w;
      var outH = (angle === 90 || angle === 270) ? w : h;
      var tf = "";
      if (angle === 90) tf = "translate(" + h + ", 0) rotate(90)";
      else if (angle === 180) tf = "translate(" + w + ", " + h + ") rotate(180)";
      else if (angle === 270) tf = "translate(0, " + w + ") rotate(270)";
      var wrapped =
        '<svg xmlns="http://www.w3.org/2000/svg" width="' + outW + '" height="' + outH + '" viewBox="0 0 ' + outW + " " + outH + '">' +
        '<g transform="' + tf + '">' + inner + "</g></svg>";
      return { svg: wrapped, width: outW, height: outH };
    }

    function render() {
      var fmtKey = fmtEl.value;
      var def = FORMATS[fmtKey] || FORMATS.CODE128;
      hintEl.textContent = pt ? def.hintPt : def.hintEn;
      var val = normalizeCode(fmtKey, valEl.value);
      errEl.style.display = "none";
      if (!val) {
        svgEl.innerHTML = "";
        return;
      }
      try {
        svgEl.innerHTML = "";
        window.JsBarcode(svgEl, val, buildOptions(fmtKey));
        var angle = parseInt(rotEl.value, 10) || 0;
        svgEl.style.transform = angle ? "rotate(" + angle + "deg)" : "none";
        var box = document.getElementById("bc-preview-box");
        box.style.background = transEl.checked
          ? "repeating-conic-gradient(#e2e8f0 0% 25%, #ffffff 0% 50%) 50% / 16px 16px"
          : (bgTxt.value.trim() || "#ffffff");
        if (angle === 90 || angle === 270) {
          var rectW = parseFloat(svgEl.getAttribute("width")) || 240;
          box.style.minHeight = Math.min(420, Math.max(200, rectW + 40)) + "px";
        } else {
          box.style.minHeight = "180px";
        }
      } catch (err) {
        svgEl.innerHTML = "";
        errEl.textContent = (pt ? "Código inválido para o padrão " : "Invalid value for ") + def.label + ". " + (pt ? def.hintPt : def.hintEn);
        errEl.style.display = "block";
        track("process_error", { tool: "barcode", error_code: "invalid_value" });
      }
    }

    fmtEl.addEventListener("change", function () {
      var def = FORMATS[fmtEl.value];
      if (def) {
        // Check if current value fails with new format; if so, load sample automatically
        try {
          var testSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          window.JsBarcode(testSvg, normalizeCode(fmtEl.value, valEl.value), buildOptions(fmtEl.value));
        } catch (e) {
          valEl.value = def.sample;
        }
      }
      render();
    });

    document.getElementById("bc-sample").addEventListener("click", function () {
      var def = FORMATS[fmtEl.value];
      if (def) valEl.value = def.sample;
      render();
    });

    [valEl, rotEl, wEl, hEl, showEl, fsizeEl, marginEl, transEl].forEach(function (el) {
      el.addEventListener("input", render);
      el.addEventListener("change", render);
    });
    document.getElementById("bc-gen").addEventListener("click", function () {
      render();
      track("process_started", { tool: "barcode", format: fmtEl.value }); track("process_success", { tool: "barcode", format: fmtEl.value });
    });

    document.getElementById("bc-dl-svg").addEventListener("click", function () {
      if (!svgEl.innerHTML) return;
      var angle = parseInt(rotEl.value, 10) || 0;
      var res = getRotatedSvgString(svgEl, angle, transEl.checked);
      var fname = "barcode-" + (valEl.value.trim().replace(/[^a-z0-9_-]/gi, "_") || "code") + ".svg";
      downloadBlob(new Blob([res.svg], { type: "image/svg+xml;charset=utf-8" }), fname);
      track("file_download", { tool: "barcode", format: "svg" });
    });

    document.getElementById("bc-copy-svg").addEventListener("click", function () {
      if (!svgEl.innerHTML) return;
      var angle = parseInt(rotEl.value, 10) || 0;
      var res = getRotatedSvgString(svgEl, angle, transEl.checked);
      copyText(res.svg, this, pt ? "SVG Copiado!" : "SVG Copied!");
    });

    document.getElementById("bc-dl-png").addEventListener("click", function () {
      if (!svgEl.innerHTML) return;
      var angle = parseInt(rotEl.value, 10) || 0;
      var res = getRotatedSvgString(svgEl, angle, transEl.checked);
      var scale = parseInt((document.getElementById("bc-png-scale") || {}).value, 10) || 3;
      var img = new Image();
      var blob = new Blob([res.svg], { type: "image/svg+xml;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      img.onload = function () {
        var canvas = document.createElement("canvas");
        canvas.width = Math.round(res.width * scale);
        canvas.height = Math.round(res.height * scale);
        var ctx = canvas.getContext("2d");
        if (!transEl.checked) {
          ctx.fillStyle = bgTxt.value.trim() || "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        canvas.toBlob(function (pngBlob) {
          var fname = "barcode-" + (valEl.value.trim().replace(/[^a-z0-9_-]/gi, "_") || "code") + ".png";
          downloadBlob(pngBlob, fname);
          track("file_download", { tool: "barcode", format: "png" });
        }, "image/png");
      };
      img.src = url;
    });

    // Batch mode
    document.getElementById("bc-batch-gen").addEventListener("click", function () {
      var lines = document.getElementById("bc-batch-in").value.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean).slice(0, 60);
      var out = document.getElementById("bc-batch-out");
      out.innerHTML = "";
      var fmtKey = fmtEl.value;
      var opts = buildOptions(fmtKey);
      lines.forEach(function (line, idx) {
        var card = document.createElement("div");
        card.className = "vf-batch-card";
        var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        try {
          window.JsBarcode(s, normalizeCode(fmtKey, line), opts);
          card.appendChild(s);
          var row = document.createElement("div");
          row.className = "vf-batch-actions";
          var bSvg = document.createElement("button");
          bSvg.type = "button";
          bSvg.className = "btn btn-outline btn-sm";
          bSvg.textContent = "SVG";
          bSvg.onclick = function () {
            var r = getRotatedSvgString(s, 0, transEl.checked);
            downloadBlob(new Blob([r.svg], { type: "image/svg+xml;charset=utf-8" }), "barcode-" + (idx + 1) + ".svg");
          };
          var bPng = document.createElement("button");
          bPng.type = "button";
          bPng.className = "btn btn-blue btn-sm";
          bPng.textContent = "PNG";
          bPng.onclick = function () {
            var r = getRotatedSvgString(s, 0, transEl.checked);
            var im = new Image();
            var bl = new Blob([r.svg], { type: "image/svg+xml;charset=utf-8" });
            var u = URL.createObjectURL(bl);
            im.onload = function () {
              var c = document.createElement("canvas");
              c.width = Math.round(r.width * 3);
              c.height = Math.round(r.height * 3);
              var ctx = c.getContext("2d");
              if (!transEl.checked) { ctx.fillStyle = bgTxt.value.trim() || "#ffffff"; ctx.fillRect(0, 0, c.width, c.height); }
              ctx.drawImage(im, 0, 0, c.width, c.height);
              URL.revokeObjectURL(u);
              c.toBlob(function (pb) { downloadBlob(pb, "barcode-" + (idx + 1) + ".png"); }, "image/png");
            };
            im.src = u;
          };
          row.appendChild(bPng);
          row.appendChild(bSvg);
          card.appendChild(row);
        } catch (e) {
          card.innerHTML = '<div class="alert-error" style="font-size:12px">' + esc(line) + " — " + (pt ? "inválido" : "invalid") + "</div>";
        }
        out.appendChild(card);
      });
      track("process_started", { tool: "barcode_batch" }); track("process_success", { tool: "barcode_batch", count: lines.length });
    });

    document.getElementById("bc-batch-print").addEventListener("click", function () {
      var out = document.getElementById("bc-batch-out");
      if (!out.children.length) document.getElementById("bc-batch-gen").click();
      var w = window.open("", "_blank");
      if (!w) { alert(pt ? "Permita pop-ups para imprimir ou salvar o lote em PDF." : "Please allow pop-ups to print or save the batch as PDF."); return; }
      var svgs = Array.from(out.querySelectorAll("svg")).map(function (el) {
        return '<div style="display:inline-block;margin:10px;padding:8px;border:1px solid #ddd">' + el.outerHTML + "</div>";
      }).join("");
      w.document.write("<html><head><title>Vincofer Barcodes</title></head><body style='font-family:sans-serif;text-align:center'>" + svgs + "<script>window.print();</" + "script></body></html>");
      w.document.close();
    });

    render();
  }

  /* ========================================================================
     2. TEXT MANIPULATION STUDIO
     ======================================================================== */
  function initTextTools(root, locale, color) {
    var pt = locale === "pt";
    var FLIP_MAP = {
      a:"ɐ",b:"q",c:"ɔ",d:"p",e:"ǝ",f:"ɟ",g:"ƃ",h:"ɥ",i:"ᴉ",j:"ɾ",k:"ʞ",l:"l",m:"ɯ",
      n:"u",o:"o",p:"d",q:"b",r:"ɹ",s:"s",t:"ʇ",u:"n",v:"ʌ",w:"ʍ",x:"x",y:"ʎ",z:"z",
      A:"∀",B:"𐐒",C:"Ɔ",D:"ᗡ",E:"Ǝ",F:"Ⅎ",G:"פ",H:"H",I:"I",J:"ſ",K:"ʞ",L:"˥",M:"W",
      N:"N",O:"O",P:"Ԁ",Q:"Q",R:"ᴚ",S:"S",T:"⊥",U:"∩",V:"Λ",W:"M",X:"X",Y:"⅄",Z:"Z",
      "1":"Ɩ","2":"ᄅ","3":"Ɛ","4":"ㄣ","5":"ϛ","6":"9","7":"ㄥ","8":"8","9":"6","0":"0",
      ".":"˙",",":"'","?":"¿","!":"¡","(":")",")":"(","[":"]","]":"["
    };

    root.innerHTML =
      '<div class="vf-stats-bar" id="tx-stats"></div>' +
      '<textarea id="tx-area" class="field-input" rows="8" placeholder="' + (pt ? "Cole ou digite seu texto aqui..." : "Paste or type your text here...") + '"></textarea>' +
      '<div class="vf-btn-grid" style="margin-top:12px">' +
      '  <button type="button" class="btn btn-outline btn-sm" data-act="upper">' + (pt ? "MAIÚSCULAS" : "UPPERCASE") + "</button>" +
      '  <button type="button" class="btn btn-outline btn-sm" data-act="lower">' + (pt ? "minúsculas" : "lowercase") + "</button>" +
      '  <button type="button" class="btn btn-outline btn-sm" data-act="title">' + (pt ? "Primeiras Maiúsculas" : "Title Case") + "</button>" +
      '  <button type="button" class="btn btn-outline btn-sm" data-act="sentence">' + (pt ? "Frase normal" : "Sentence case") + "</button>" +
      '  <button type="button" class="btn btn-outline btn-sm" data-act="invert">' + (pt ? "Inverter Texto" : "Reverse Text") + "</button>" +
      '  <button type="button" class="btn btn-outline btn-sm" data-act="upside">' + (pt ? "Cabeça p/ Baixo" : "Upside Down") + "</button>" +
      '  <button type="button" class="btn btn-outline btn-sm" data-act="sort-az">' + (pt ? "Ordem A–Z" : "Sort A–Z") + "</button>" +
      '  <button type="button" class="btn btn-outline btn-sm" data-act="sort-za">' + (pt ? "Ordem Z–A" : "Sort Z–A") + "</button>" +
      '  <button type="button" class="btn btn-outline btn-sm" data-act="dedup">' + (pt ? "Remover Duplicadas" : "Remove Duplicates") + "</button>" +
      '  <button type="button" class="btn btn-outline btn-sm" data-act="empty">' + (pt ? "Remover Linhas Vazias" : "Remove Blank Lines") + "</button>" +
      '  <button type="button" class="btn btn-outline btn-sm" data-act="spaces">' + (pt ? "Limpar Espaços Extras" : "Clean Extra Spaces") + "</button>" +
      '  <button type="button" class="btn btn-outline btn-sm" data-act="accents">' + (pt ? "Remover Acentos" : "Remove Accents") + "</button>" +
      "</div>" +
      '<div class="vf-inline-tools">' +
      '  <div class="vf-mini-card"><strong>' + (pt ? "Localizar e Substituir" : "Find & Replace") + '</strong>' +
      '    <div class="vf-row-3"><input id="tx-find" class="field-input" placeholder="' + (pt ? "Localizar..." : "Find...") + '"><input id="tx-repl" class="field-input" placeholder="' + (pt ? "Substituir por..." : "Replace with...") + '"><button type="button" id="tx-do-repl" class="btn btn-' + color + ' btn-sm">' + (pt ? "Substituir" : "Replace All") + "</button></div>" +
      "  </div>" +
      '  <div class="vf-mini-card"><strong>' + (pt ? "Prefixo e Sufixo por Linha" : "Add Prefix & Suffix per Line") + '</strong>' +
      '    <div class="vf-row-3"><input id="tx-pre" class="field-input" placeholder="' + (pt ? "Prefixo (ex: - )" : "Prefix (e.g. - )") + '"><input id="tx-suf" class="field-input" placeholder="' + (pt ? "Sufixo (ex: ;)" : "Suffix (e.g. ;)") + '"><button type="button" id="tx-do-ps" class="btn btn-' + color + ' btn-sm">' + (pt ? "Aplicar" : "Apply") + "</button></div>" +
      "  </div>" +
      "</div>" +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">' +
      '  <button type="button" id="tx-copy" class="btn btn-' + color + '">' + (pt ? "Copiar Texto" : "Copy Text") + "</button>" +
      '  <button type="button" id="tx-undo" class="btn btn-outline">' + (pt ? "Desfazer" : "Undo") + "</button>" +
      '  <button type="button" id="tx-dl" class="btn btn-outline">' + (pt ? "Baixar .TXT" : "Download .TXT") + "</button>" +
      '  <button type="button" id="tx-clear" class="btn btn-ghost-danger">' + (pt ? "Limpar" : "Clear") + "</button>" +
      "</div>";

    var ta = document.getElementById("tx-area");
    var stats = document.getElementById("tx-stats");
    var history = [];

    function pushHist() {
      history.push(ta.value);
      if (history.length > 30) history.shift();
    }

    function updateStats() {
      var v = ta.value;
      var chars = v.length;
      var noSp = v.replace(/\s/g, "").length;
      var words = v.trim() ? v.trim().split(/\s+/).length : 0;
      var lines = v ? v.split(/\r?\n/).length : 0;
      stats.innerHTML =
        "<span><strong>" + words + "</strong> " + (pt ? "palavras" : "words") + "</span>" +
        "<span><strong>" + chars + "</strong> " + (pt ? "caracteres" : "chars") + "</span>" +
        "<span><strong>" + noSp + "</strong> " + (pt ? "sem espaços" : "no spaces") + "</span>" +
        "<span><strong>" + lines + "</strong> " + (pt ? "linhas" : "lines") + "</span>";
    }

    root.querySelectorAll("[data-act]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var act = btn.getAttribute("data-act");
        pushHist();
        var v = ta.value;
        if (act === "upper") ta.value = v.toUpperCase();
        else if (act === "lower") ta.value = v.toLowerCase();
        else if (act === "title") ta.value = v.toLowerCase().replace(/(^|[\s\n])(\S)/g, function (m, p1, p2) { return p1 + p2.toUpperCase(); });
        else if (act === "sentence") ta.value = v.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, function (c) { return c.toUpperCase(); });
        else if (act === "invert") ta.value = Array.from(v).reverse().join("");
        else if (act === "upside") ta.value = Array.from(v).reverse().map(function (c) { return FLIP_MAP[c] || c; }).join("");
        else if (act === "sort-az") ta.value = v.split(/\r?\n/).sort(function (a, b) { return a.localeCompare(b, pt ? "pt" : "en"); }).join("\n");
        else if (act === "sort-za") ta.value = v.split(/\r?\n/).sort(function (a, b) { return b.localeCompare(a, pt ? "pt" : "en"); }).join("\n");
        else if (act === "dedup") {
          var seen = {};
          ta.value = v.split(/\r?\n/).filter(function (l) {
            if (seen[l]) return false;
            seen[l] = true;
            return true;
          }).join("\n");
        } else if (act === "empty") ta.value = v.split(/\r?\n/).filter(function (l) { return l.trim() !== ""; }).join("\n");
        else if (act === "spaces") ta.value = v.replace(/[ \t]+/g, " ").replace(/^\s+|\s+$/gm, "");
        else if (act === "accents") ta.value = v.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        updateStats();
        track("process_success", { tool: "text_tools", action: act });
      });
    });

    document.getElementById("tx-do-repl").addEventListener("click", function () {
      var f = document.getElementById("tx-find").value;
      if (!f) return;
      pushHist();
      ta.value = ta.value.split(f).join(document.getElementById("tx-repl").value);
      updateStats();
    });
    document.getElementById("tx-do-ps").addEventListener("click", function () {
      var pre = document.getElementById("tx-pre").value;
      var suf = document.getElementById("tx-suf").value;
      pushHist();
      ta.value = ta.value.split(/\r?\n/).map(function (l) { return pre + l + suf; }).join("\n");
      updateStats();
    });
    document.getElementById("tx-copy").addEventListener("click", function () { copyText(ta.value, this, pt ? "Copiado!" : "Copied!"); });
    document.getElementById("tx-undo").addEventListener("click", function () { if (history.length) { ta.value = history.pop(); updateStats(); } });
    document.getElementById("tx-dl").addEventListener("click", function () { downloadBlob(new Blob([ta.value], { type: "text/plain;charset=utf-8" }), "vincofer-text.txt"); track("file_download", { tool: "text_tools", format: "txt" }); });
    document.getElementById("tx-clear").addEventListener("click", function () { pushHist(); ta.value = ""; updateStats(); });
    ta.addEventListener("input", updateStats);
    updateStats();
  }

  /* ========================================================================
     3. COMPARE TEXTS (LINE DIFF CHECKER)
     ======================================================================== */
  function initDiffTool(root, locale, color) {
    var pt = locale === "pt";
    root.innerHTML =
      '<div class="vf-split-grid">' +
      '  <div><label class="field-label">' + (pt ? "Texto Original (A)" : "Original Text (A)") + '</label><textarea id="df-a" class="field-input" rows="8" placeholder="' + (pt ? "Cole o primeiro texto..." : "Paste original text...") + '"></textarea></div>' +
      '  <div><label class="field-label">' + (pt ? "Texto Modificado (B)" : "Modified Text (B)") + '</label><textarea id="df-b" class="field-input" rows="8" placeholder="' + (pt ? "Cole o segundo texto..." : "Paste modified text...") + '"></textarea></div>' +
      "</div>" +
      '<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin:12px 0">' +
      '  <button type="button" id="df-run" class="btn btn-' + color + '">' + (pt ? "Comparar Textos" : "Compare Texts") + "</button>" +
      '  <label class="vf-check"><input type="checkbox" id="df-icase"> ' + (pt ? "Ignorar maiúsculas/minúsculas" : "Ignore case") + "</label>" +
      '  <label class="vf-check"><input type="checkbox" id="df-itrim"> ' + (pt ? "Ignorar espaços nas pontas" : "Ignore edge spaces") + "</label>" +
      '  <button type="button" id="df-swap" class="btn btn-outline btn-sm">' + (pt ? "Inverter A ↔ B" : "Swap A ↔ B") + "</button>" +
      "</div>" +
      '<div id="df-summary" class="vf-stats-bar" style="display:none"></div>' +
      '<div id="df-out" class="vf-diff-box"></div>';

    function norm(line, ic, it) {
      var s = it ? line.trim() : line;
      return ic ? s.toLowerCase() : s;
    }

    function runDiff() {
      var a = document.getElementById("df-a").value.split(/\r?\n/);
      var b = document.getElementById("df-b").value.split(/\r?\n/);
      var ic = document.getElementById("df-icase").checked;
      var it = document.getElementById("df-itrim").checked;
      var n = a.length, m = b.length;

      // LCS dynamic programming (capped safely for huge pastes)
      var diff = [];
      if (n * m <= 250000) {
        var dp = Array(n + 1);
        for (var i = 0; i <= n; i++) dp[i] = new Int32Array(m + 1);
        for (var i2 = n - 1; i2 >= 0; i2--) {
          for (var j2 = m - 1; j2 >= 0; j2--) {
            if (norm(a[i2], ic, it) === norm(b[j2], ic, it)) dp[i2][j2] = 1 + dp[i2 + 1][j2 + 1];
            else dp[i2][j2] = dp[i2 + 1][j2] >= dp[i2][j2 + 1] ? dp[i2 + 1][j2] : dp[i2][j2 + 1];
          }
        }
        var x = 0, y = 0;
        while (x < n && y < m) {
          if (norm(a[x], ic, it) === norm(b[y], ic, it)) {
            diff.push({ type: "eq", text: b[y], la: x + 1, lb: y + 1 });
            x++; y++;
          } else if (dp[x + 1][y] >= dp[x][y + 1]) {
            diff.push({ type: "del", text: a[x], la: x + 1, lb: "" });
            x++;
          } else {
            diff.push({ type: "add", text: b[y], la: "", lb: y + 1 });
            y++;
          }
        }
        while (x < n) { diff.push({ type: "del", text: a[x], la: x + 1, lb: "" }); x++; }
        while (y < m) { diff.push({ type: "add", text: b[y], la: "", lb: y + 1 }); y++; }
      } else {
        var maxL = Math.max(n, m);
        for (var k = 0; k < maxL; k++) {
          if (k < n && k < m && norm(a[k], ic, it) === norm(b[k], ic, it)) diff.push({ type: "eq", text: b[k], la: k + 1, lb: k + 1 });
          else {
            if (k < n) diff.push({ type: "del", text: a[k], la: k + 1, lb: "" });
            if (k < m) diff.push({ type: "add", text: b[k], la: "", lb: k + 1 });
          }
        }
      }

      var added = 0, removed = 0, same = 0;
      var html = diff.map(function (d) {
        if (d.type === "add") added++;
        else if (d.type === "del") removed++;
        else same++;
        var sym = d.type === "add" ? "+" : (d.type === "del" ? "-" : " ");
        return '<div class="vf-diff-row vf-diff-' + d.type + '"><span class="vf-diff-ln">' + d.la + '</span><span class="vf-diff-ln">' + d.lb + '</span><span class="vf-diff-sym">' + sym + '</span><span class="vf-diff-txt">' + esc(d.text || " ") + "</span></div>";
      }).join("");

      var sum = document.getElementById("df-summary");
      sum.style.display = "flex";
      sum.innerHTML =
        '<span style="color:#047857"><strong>+' + added + "</strong> " + (pt ? "adicionadas" : "added") + "</span>" +
        '<span style="color:#be123c"><strong>-' + removed + "</strong> " + (pt ? "removidas" : "removed") + "</span>" +
        "<span><strong>" + same + "</strong> " + (pt ? "iguais" : "unchanged") + "</span>";
      document.getElementById("df-out").innerHTML = html;
      track("process_started", { tool: "compare_texts" }); track("process_success", { tool: "compare_texts" });
    }

    document.getElementById("df-run").addEventListener("click", runDiff);
    document.getElementById("df-swap").addEventListener("click", function () {
      var a = document.getElementById("df-a"), b = document.getElementById("df-b");
      var t = a.value; a.value = b.value; b.value = t;
      runDiff();
    });
  }

  /* ========================================================================
     4. BINARY, MORSE, CAESAR CIPHER & BASE64 ENCODER
     ======================================================================== */
  function initEncoderTool(root, locale, color) {
    var pt = locale === "pt";
    var MORSE = {
      A:".-",B:"-...",C:"-.-.",D:"-..",E:".",F:"..-.",G:"--.",H:"....",I:"..",J:".---",
      K:"-.-",L:".-..",M:"--",N:"-.",O:"---",P:".--.",Q:"--.-",R:".-.",S:"...",T:"-",
      U:"..-",V:"...-",W:".--",X:"-..-",Y:"-.--",Z:"--..",
      "0":"-----","1":".----","2":"..---","3":"...--","4":"....-","5":".....",
      "6":"-....","7":"--...","8":"---..","9":"----."," ":"/"
    };
    var MORSE_REV = {};
    Object.keys(MORSE).forEach(function (k) { MORSE_REV[MORSE[k]] = k; });

    root.innerHTML =
      '<div class="vf-tabs">' +
      '  <button type="button" class="vf-tab-btn active" data-tab="bin">' + (pt ? "Binário (0101)" : "Binary") + "</button>" +
      '  <button type="button" class="vf-tab-btn" data-tab="morse">' + (pt ? "Código Morse" : "Morse Code") + "</button>" +
      '  <button type="button" class="vf-tab-btn" data-tab="caesar">' + (pt ? "Cifra de César" : "Caesar Cipher") + "</button>" +
      '  <button type="button" class="vf-tab-btn" data-tab="b64">Base64 / URL</button>' +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="bin">' +
      '  <div class="vf-split-grid">' +
      '    <div><label class="field-label">' + (pt ? "Texto" : "Text") + '</label><textarea id="en-bin-txt" class="field-input" rows="5" placeholder="Vincofer"></textarea></div>' +
      '    <div><label class="field-label">' + (pt ? "Binário (UTF-8)" : "Binary (UTF-8)") + '</label><textarea id="en-bin-out" class="field-input" rows="5" placeholder="01010110 01101001..."></textarea></div>' +
      "  </div>" +
      '  <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">' +
      '    <button type="button" id="en-bin-enc" class="btn btn-' + color + ' btn-sm">' + (pt ? "Texto → Binário" : "Text → Binary") + "</button>" +
      '    <button type="button" id="en-bin-dec" class="btn btn-outline btn-sm">' + (pt ? "Binário → Texto" : "Binary → Text") + "</button>" +
      '    <button type="button" id="en-bin-cp" class="btn btn-outline btn-sm">' + (pt ? "Copiar Binário" : "Copy Binary") + "</button>" +
      "  </div>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="morse" style="display:none">' +
      '  <div class="vf-split-grid">' +
      '    <div><label class="field-label">' + (pt ? "Texto" : "Text") + '</label><textarea id="en-mor-txt" class="field-input" rows="5" placeholder="SOS VINCOFER"></textarea></div>' +
      '    <div><label class="field-label">' + (pt ? "Código Morse" : "Morse Code") + '</label><textarea id="en-mor-out" class="field-input" rows="5" placeholder="... --- ..."></textarea></div>' +
      "  </div>" +
      '  <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">' +
      '    <button type="button" id="en-mor-enc" class="btn btn-' + color + ' btn-sm">' + (pt ? "Texto → Morse" : "Text → Morse") + "</button>" +
      '    <button type="button" id="en-mor-dec" class="btn btn-outline btn-sm">' + (pt ? "Morse → Texto" : "Morse → Text") + "</button>" +
      '    <button type="button" id="en-mor-play" class="btn btn-emerald btn-sm">' + (pt ? "Tocar Áudio Morse" : "Play Morse Audio") + "</button>" +
      '    <button type="button" id="en-mor-cp" class="btn btn-outline btn-sm">' + (pt ? "Copiar Morse" : "Copy Morse") + "</button>" +
      "  </div>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="caesar" style="display:none">' +
      '  <div class="option-grid" style="margin-bottom:10px">' +
      '    <div><label class="field-label">' + (pt ? "Deslocamento (Shift): " : "Shift: ") + '<strong id="en-cs-val">3</strong></label><input id="en-cs-shift" type="range" min="1" max="25" value="3" style="width:100%"></div>' +
      '    <div style="display:flex;align-items:flex-end;gap:8px"><button type="button" id="en-cs-enc" class="btn btn-' + color + ' btn-sm">' + (pt ? "Criptografar" : "Encode") + '</button><button type="button" id="en-cs-dec" class="btn btn-outline btn-sm">' + (pt ? "Descriptografar" : "Decode") + '</button><button type="button" id="en-cs-brute" class="btn btn-outline btn-sm">' + (pt ? "Quebrar (25 opções)" : "Brute-Force (25)") + "</button></div>" +
      "  </div>" +
      '  <div class="vf-split-grid">' +
      '    <div><label class="field-label">' + (pt ? "Entrada" : "Input") + '</label><textarea id="en-cs-in" class="field-input" rows="5"></textarea></div>' +
      '    <div><label class="field-label">' + (pt ? "Resultado" : "Output") + '</label><textarea id="en-cs-out" class="field-input" rows="5" readonly></textarea></div>' +
      "  </div>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="b64" style="display:none">' +
      '  <div class="vf-split-grid">' +
      '    <div><label class="field-label">' + (pt ? "Texto" : "Plain Text") + '</label><textarea id="en-b64-txt" class="field-input" rows="5"></textarea></div>' +
      '    <div><label class="field-label">Base64 / URL</label><textarea id="en-b64-out" class="field-input" rows="5"></textarea></div>' +
      "  </div>" +
      '  <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">' +
      '    <button type="button" id="en-b64-enc" class="btn btn-' + color + ' btn-sm">Base64 Encode</button>' +
      '    <button type="button" id="en-b64-dec" class="btn btn-outline btn-sm">Base64 Decode</button>' +
      '    <button type="button" id="en-url-enc" class="btn btn-outline btn-sm">URL Encode</button>' +
      '    <button type="button" id="en-url-dec" class="btn btn-outline btn-sm">URL Decode</button>' +
      "  </div>" +
      "</div>";

    bindTabs(root);

    // Binary
    document.getElementById("en-bin-enc").onclick = function () {
      var bytes = new TextEncoder().encode(document.getElementById("en-bin-txt").value);
      document.getElementById("en-bin-out").value = Array.from(bytes).map(function (b) { return b.toString(2).padStart(8, "0"); }).join(" ");
    };
    document.getElementById("en-bin-dec").onclick = function () {
      var parts = document.getElementById("en-bin-out").value.trim().split(/\s+/).filter(Boolean);
      var bytes = new Uint8Array(parts.map(function (p) { return parseInt(p, 2) || 0; }));
      document.getElementById("en-bin-txt").value = new TextDecoder().decode(bytes);
    };
    document.getElementById("en-bin-cp").onclick = function () { copyText(document.getElementById("en-bin-out").value, this, pt ? "Copiado!" : "Copied!"); };

    // Morse
    document.getElementById("en-mor-enc").onclick = function () {
      var txt = document.getElementById("en-mor-txt").value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
      document.getElementById("en-mor-out").value = Array.from(txt).map(function (c) { return MORSE[c] || ""; }).filter(Boolean).join(" ");
    };
    document.getElementById("en-mor-dec").onclick = function () {
      var m = document.getElementById("en-mor-out").value.trim().split(/\s+/);
      document.getElementById("en-mor-txt").value = m.map(function (tok) { return MORSE_REV[tok] || ""; }).join("");
    };
    document.getElementById("en-mor-cp").onclick = function () { copyText(document.getElementById("en-mor-out").value, this, pt ? "Copiado!" : "Copied!"); };
    document.getElementById("en-mor-play").onclick = function () {
      var code = document.getElementById("en-mor-out").value.trim();
      if (!code) { document.getElementById("en-mor-enc").click(); code = document.getElementById("en-mor-out").value.trim(); }
      var t = 0;
      Array.from(code.slice(0, 120)).forEach(function (ch) {
        if (ch === ".") { setTimeout(function () { playBeep(680, 0.08); }, t); t += 140; }
        else if (ch === "-") { setTimeout(function () { playBeep(680, 0.24); }, t); t += 320; }
        else if (ch === "/") { t += 360; }
        else { t += 160; }
      });
    };

    // Caesar
    function caesarShift(str, shift) {
      var s = ((shift % 26) + 26) % 26;
      return str.replace(/[a-zA-Z]/g, function (c) {
        var base = c <= "Z" ? 65 : 97;
        return String.fromCharCode(((c.charCodeAt(0) - base + s) % 26) + base);
      });
    }
    var shEl = document.getElementById("en-cs-shift");
    shEl.oninput = function () { document.getElementById("en-cs-val").textContent = shEl.value; };
    document.getElementById("en-cs-enc").onclick = function () {
      document.getElementById("en-cs-out").value = caesarShift(document.getElementById("en-cs-in").value, parseInt(shEl.value, 10));
    };
    document.getElementById("en-cs-dec").onclick = function () {
      document.getElementById("en-cs-out").value = caesarShift(document.getElementById("en-cs-in").value, -parseInt(shEl.value, 10));
    };
    document.getElementById("en-cs-brute").onclick = function () {
      var inp = document.getElementById("en-cs-in").value;
      var lines = [];
      for (var k = 1; k <= 25; k++) lines.push("Shift +" + k + ": " + caesarShift(inp, -k));
      document.getElementById("en-cs-out").value = lines.join("\n");
    };

    // Base64 / URL
    document.getElementById("en-b64-enc").onclick = function () {
      try {
        var bytes = new TextEncoder().encode(document.getElementById("en-b64-txt").value);
        var bin = "";
        bytes.forEach(function (b) { bin += String.fromCharCode(b); });
        document.getElementById("en-b64-out").value = btoa(bin);
      } catch (e) {}
    };
    document.getElementById("en-b64-dec").onclick = function () {
      try {
        var bin = atob(document.getElementById("en-b64-out").value.trim());
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        document.getElementById("en-b64-txt").value = new TextDecoder().decode(bytes);
      } catch (e) { document.getElementById("en-b64-txt").value = pt ? "Base64 inválido" : "Invalid Base64"; }
    };
    document.getElementById("en-url-enc").onclick = function () { document.getElementById("en-b64-out").value = encodeURIComponent(document.getElementById("en-b64-txt").value); };
    document.getElementById("en-url-dec").onclick = function () {
      try { document.getElementById("en-b64-txt").value = decodeURIComponent(document.getElementById("en-b64-out").value); }
      catch (e) { document.getElementById("en-b64-txt").value = pt ? "URL inválida" : "Invalid URL string"; }
    };
  }

  /* ========================================================================
     5. RANDOM PICKER, SPINNING WHEEL & DICE (SORTEIO / ROLETA)
     ======================================================================== */
  function initRandomTool(root, locale, color) {
    var pt = locale === "pt";
    root.innerHTML =
      '<div class="vf-tabs">' +
      '  <button type="button" class="vf-tab-btn active" data-tab="wheel">' + (pt ? "Roleta Online" : "Spinning Wheel") + "</button>" +
      '  <button type="button" class="vf-tab-btn" data-tab="raffle">' + (pt ? "Sorteio de Nomes" : "List Raffle") + "</button>" +
      '  <button type="button" class="vf-tab-btn" data-tab="nums">' + (pt ? "Números & Dado" : "Numbers & Dice") + "</button>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="wheel">' +
      '  <div class="vf-split-grid">' +
      '    <div>' +
      '      <label class="field-label">' + (pt ? "Itens da Roleta (um por linha)" : "Wheel Entries (one per line)") + "</label>" +
      '      <textarea id="rw-list" class="field-input" rows="8">' + (pt ? "Pizza\nHambúrguer\nJaponês\nChurrasco\nMassa\nTacos" : "Pizza\nBurgers\nSushi\nTacos\nPasta\nRamen") + "</textarea>" +
      '      <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">' +
      '        <button type="button" id="rw-spin" class="btn btn-' + color + '">' + (pt ? "Girar Roleta!" : "Spin the Wheel!") + "</button>" +
      '        <label class="vf-check"><input type="checkbox" id="rw-remove"> ' + (pt ? "Remover sorteado" : "Remove winner") + "</label>" +
      "      </div>" +
      "    </div>" +
      '    <div style="text-align:center">' +
      '      <div class="vf-wheel-wrap"><div class="vf-wheel-pointer">▼</div><canvas id="rw-canvas" width="320" height="320"></canvas></div>' +
      '      <div id="rw-winner" class="vf-winner-banner" style="display:none"></div>' +
      "    </div>" +
      "  </div>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="raffle" style="display:none">' +
      '  <label class="field-label">' + (pt ? "Lista de Participantes (um por linha)" : "Participants List (one per line)") + "</label>" +
      '  <textarea id="rf-list" class="field-input" rows="6" placeholder="Ana\nBruno\nCarla\nDiego"></textarea>' +
      '  <div style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;margin-top:10px">' +
      '    <div><label class="field-label">' + (pt ? "Quantos sortear?" : "How many winners?") + '</label><input id="rf-qty" type="number" min="1" max="100" value="1" class="field-input" style="max-width:110px"></div>' +
      '    <button type="button" id="rf-draw" class="btn btn-' + color + '">' + (pt ? "Sortear Agora" : "Pick Winner(s)") + "</button>" +
      '    <button type="button" id="rf-shuf" class="btn btn-outline">' + (pt ? "Embaralhar Lista" : "Shuffle List") + "</button>" +
      "  </div>" +
      '  <div id="rf-out" class="vf-result-box" style="margin-top:14px;display:none"></div>' +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="nums" style="display:none">' +
      '  <div class="option-grid">' +
      '    <div><label class="field-label">' + (pt ? "Mínimo" : "Min") + '</label><input id="rn-min" type="number" value="1" class="field-input"></div>' +
      '    <div><label class="field-label">' + (pt ? "Máximo" : "Max") + '</label><input id="rn-max" type="number" value="100" class="field-input"></div>' +
      '    <div><label class="field-label">' + (pt ? "Quantidade" : "Count") + '</label><input id="rn-qty" type="number" min="1" max="50" value="1" class="field-input"></div>' +
      '    <div style="display:flex;align-items:flex-end"><label class="vf-check"><input id="rn-uniq" type="checkbox" checked> ' + (pt ? "Sem repetição" : "No duplicates") + "</label></div>" +
      "  </div>" +
      '  <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">' +
      '    <button type="button" id="rn-gen" class="btn btn-' + color + '">' + (pt ? "Gerar Números" : "Generate Numbers") + "</button>" +
      '    <button type="button" id="rn-mega" class="btn btn-emerald">' + (pt ? "Surpresinha Mega-Sena (6/60)" : "6/60 Lottery Pick") + "</button>" +
      '    <button type="button" id="rn-dice" class="btn btn-outline">' + (pt ? "Jogar Dado (D6)" : "Roll 6-Sided Die") + "</button>" +
      "  </div>" +
      '  <div id="rn-out" class="vf-num-balls" style="margin-top:16px"></div>' +
      "</div>";

    bindTabs(root);

    // Wheel canvas
    var canvas = document.getElementById("rw-canvas");
    var ctx = canvas.getContext("2d");
    var COLORS = ["#2563eb", "#059669", "#e11d48", "#d97706", "#7c3aed", "#0891b2", "#db2777", "#4f46e5"];
    var angle = 0;
    var spinning = false;

    function getItems() {
      return document.getElementById("rw-list").value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    }

    function drawWheel() {
      var items = getItems();
      var w = canvas.width, h = canvas.height, r = w / 2 - 8;
      ctx.clearRect(0, 0, w, h);
      if (!items.length) return;
      var arc = (Math.PI * 2) / items.length;
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(angle);
      items.forEach(function (item, i) {
        var a0 = i * arc;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r, a0, a0 + arc);
        ctx.closePath();
        ctx.fillStyle = COLORS[i % COLORS.length];
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();

        ctx.save();
        ctx.rotate(a0 + arc / 2);
        ctx.textAlign = "right";
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 13px sans-serif";
        ctx.fillText(item.slice(0, 18), r - 14, 5);
        ctx.restore();
      });
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.restore();
    }

    document.getElementById("rw-list").addEventListener("input", drawWheel);
    document.getElementById("rw-spin").addEventListener("click", function () {
      var items = getItems();
      if (spinning || items.length < 2) return;
      spinning = true;
      var winEl = document.getElementById("rw-winner");
      winEl.style.display = "none";
      var vel = 0.35 + Math.random() * 0.25;
      function frame() {
        angle += vel;
        vel *= 0.985;
        drawWheel();
        if (vel > 0.0025) {
          requestAnimationFrame(frame);
        } else {
          spinning = false;
          var arc = (Math.PI * 2) / items.length;
          // Pointer is at top (-PI/2)
          var norm = (((-Math.PI / 2 - angle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          var idx = Math.floor(norm / arc) % items.length;
          var winner = items[idx];
          winEl.innerHTML = (pt ? "Sorteado: " : "Winner: ") + "<strong>" + esc(winner) + "</strong>";
          winEl.style.display = "block";
          playBeep(880, 0.22);
          if (document.getElementById("rw-remove").checked) {
            items.splice(idx, 1);
            document.getElementById("rw-list").value = items.join("\n");
          }
          track("process_success", { tool: "random_wheel" });
        }
      }
      requestAnimationFrame(frame);
    });
    drawWheel();

    // Raffle
    document.getElementById("rf-draw").onclick = function () {
      var items = document.getElementById("rf-list").value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
      if (!items.length) return;
      var qty = Math.min(items.length, Math.max(1, parseInt(document.getElementById("rf-qty").value, 10) || 1));
      var pool = items.slice();
      var picks = [];
      for (var i = 0; i < qty; i++) {
        var r = Math.floor(Math.random() * pool.length);
        picks.push(pool.splice(r, 1)[0]);
      }
      var out = document.getElementById("rf-out");
      out.style.display = "block";
      out.innerHTML = "<strong>" + (pt ? "Resultado do Sorteio:" : "Picked Winner(s):") + "</strong><ol style='margin:8px 0 0;padding-left:20px'>" + picks.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ol>";
    };
    document.getElementById("rf-shuf").onclick = function () {
      var items = document.getElementById("rf-list").value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
      for (var i = items.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = items[i]; items[i] = items[j]; items[j] = t;
      }
      document.getElementById("rf-list").value = items.join("\n");
    };

    // Numbers & Dice
    function showBalls(arr) {
      document.getElementById("rn-out").innerHTML = arr.map(function (n) {
        return '<span class="vf-ball">' + esc(n) + "</span>";
      }).join("");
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
        while (res.length < qty) {
          var v = Math.floor(Math.random() * (mx - mn + 1)) + mn;
          if (!set[v]) { set[v] = true; res.push(v); }
        }
      } else {
        for (var i = 0; i < qty; i++) res.push(Math.floor(Math.random() * (mx - mn + 1)) + mn);
      }
      showBalls(res);
    };
    document.getElementById("rn-mega").onclick = function () {
      var set = {}, res = [];
      while (res.length < 6) {
        var v = Math.floor(Math.random() * 60) + 1;
        if (!set[v]) { set[v] = true; res.push(v); }
      }
      res.sort(function (a, b) { return a - b; });
      showBalls(res.map(function (n) { return String(n).padStart(2, "0"); }));
    };
    document.getElementById("rn-dice").onclick = function () {
      var faces = ["⚀ 1", "⚁ 2", "⚂ 3", "⚃ 4", "⚄ 5", "⚅ 6"];
      showBalls([faces[Math.floor(Math.random() * 6)]]);
    };
  }

  /* ========================================================================
     6. CPF & CNPJ GENERATOR + VALIDATOR (DEV TESTING)
     ======================================================================== */
  function initCpfCnpjTool(root, locale, color) {
    var pt = locale === "pt";
    function rnd(n) { return Math.floor(Math.random() * n); }
    function genCpf(mask) {
      var d = [];
      for (var i = 0; i < 9; i++) d.push(rnd(10));
      var s1 = 0; for (var i1 = 0; i1 < 9; i1++) s1 += d[i1] * (10 - i1);
      var r1 = 11 - (s1 % 11); d.push(r1 >= 10 ? 0 : r1);
      var s2 = 0; for (var i2 = 0; i2 < 10; i2++) s2 += d[i2] * (11 - i2);
      var r2 = 11 - (s2 % 11); d.push(r2 >= 10 ? 0 : r2);
      var raw = d.join("");
      return mask ? raw.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") : raw;
    }
    function genCnpj(mask) {
      var d = [];
      for (var i = 0; i < 8; i++) d.push(rnd(10));
      d.push(0, 0, 0, 1);
      var w1 = [5,4,3,2,9,8,7,6,5,4,3,2], s1 = 0;
      for (var i1 = 0; i1 < 12; i1++) s1 += d[i1] * w1[i1];
      var r1 = s1 % 11; d.push(r1 < 2 ? 0 : 11 - r1);
      var w2 = [6,5,4,3,2,9,8,7,6,5,4,3,2], s2 = 0;
      for (var i2 = 0; i2 < 13; i2++) s2 += d[i2] * w2[i2];
      var r2 = s2 % 11; d.push(r2 < 2 ? 0 : 11 - r2);
      var raw = d.join("");
      return mask ? raw.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5") : raw;
    }
    function validCpf(str) {
      var s = str.replace(/\D/g, "");
      if (s.length !== 11 || /^(\d)\1+$/.test(s)) return false;
      var sum = 0; for (var i = 0; i < 9; i++) sum += parseInt(s[i], 10) * (10 - i);
      var d1 = 11 - (sum % 11); if (d1 >= 10) d1 = 0;
      if (d1 !== parseInt(s[9], 10)) return false;
      sum = 0; for (var j = 0; j < 10; j++) sum += parseInt(s[j], 10) * (11 - j);
      var d2 = 11 - (sum % 11); if (d2 >= 10) d2 = 0;
      return d2 === parseInt(s[10], 10);
    }
    function genCnpjAlpha(mask) {
      var chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      var body = [];
      for (var i = 0; i < 8; i++) body.push(chars[rnd(chars.length)]);
      body.push("0", "0", "0", "1");
      var vals = body.map(function (c) { return c.charCodeAt(0) - 48; });
      var w1 = [5,4,3,2,9,8,7,6,5,4,3,2], s1 = 0;
      for (var i1 = 0; i1 < 12; i1++) s1 += vals[i1] * w1[i1];
      var r1 = s1 % 11; var d1 = r1 < 2 ? 0 : 11 - r1;
      vals.push(d1); body.push(String(d1));
      var w2 = [6,5,4,3,2,9,8,7,6,5,4,3,2], s2 = 0;
      for (var i2 = 0; i2 < 13; i2++) s2 += vals[i2] * w2[i2];
      var r2 = s2 % 11; var d2 = r2 < 2 ? 0 : 11 - r2;
      body.push(String(d2));
      var raw = body.join("");
      return mask ? raw.replace(/^([A-Z0-9]{2})([A-Z0-9]{3})([A-Z0-9]{3})([A-Z0-9]{4})(\d{2})$/, "$1.$2.$3/$4-$5") : raw;
    }
    function validCnpj(str) {
      var s = String(str || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (s.length !== 14) return false;
      if (!/^[A-Z0-9]{12}[0-9]{2}$/.test(s)) return false;
      if (/^([A-Z0-9])\1{13}$/.test(s)) return false;
      var w1 = [5,4,3,2,9,8,7,6,5,4,3,2], sum = 0;
      for (var i = 0; i < 12; i++) sum += (s.charCodeAt(i) - 48) * w1[i];
      var d1 = sum % 11 < 2 ? 0 : 11 - (sum % 11);
      if (d1 !== (s.charCodeAt(12) - 48)) return false;
      var w2 = [6,5,4,3,2,9,8,7,6,5,4,3,2]; sum = 0;
      for (var j = 0; j < 13; j++) sum += (s.charCodeAt(j) - 48) * w2[j];
      var d2 = sum % 11 < 2 ? 0 : 11 - (sum % 11);
      return d2 === (s.charCodeAt(13) - 48);
    }

    root.innerHTML =
      '<div class="vf-tabs">' +
      '  <button type="button" class="vf-tab-btn active" data-tab="gen">' + (pt ? "Gerar CPF / CNPJ" : "Generate CPF / CNPJ") + "</button>" +
      '  <button type="button" class="vf-tab-btn" data-tab="val">' + (pt ? "Validar CPF / CNPJ" : "Validate CPF / CNPJ") + "</button>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="gen">' +
      '  <div class="option-grid">' +
      '    <div><label class="field-label">' + (pt ? "Tipo" : "Document Type") + '</label><select id="br-type" class="field-input"><option value="cpf">CPF (11 dígitos)</option><option value="cnpj">CNPJ Numérico (14 dígitos)</option><option value="cnpj-alpha">CNPJ Alfanumérico (novo padrão 2026)</option></select></div>' +
      '    <div><label class="field-label">' + (pt ? "Quantidade" : "Quantity") + '</label><input id="br-qty" type="number" min="1" max="50" value="5" class="field-input"></div>' +
      '    <div style="display:flex;align-items:flex-end"><label class="vf-check"><input id="br-mask" type="checkbox" checked> ' + (pt ? "Com pontuação (máscara)" : "Formatted with punctuation") + "</label></div>" +
      "  </div>" +
      '  <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap">' +
      '    <button type="button" id="br-gen" class="btn btn-' + color + '">' + (pt ? "Gerar para Testes" : "Generate Test Numbers") + "</button>" +
      '    <button type="button" id="br-cp" class="btn btn-outline">' + (pt ? "Copiar Todos" : "Copy All") + "</button>" +
      "  </div>" +
      '  <textarea id="br-out" class="field-input" rows="6" readonly style="margin-top:12px;font-family:monospace;font-size:15px"></textarea>' +
      '  <p class="vf-hint">' + (pt ? "Uso exclusivo para testes de software, QA e homologação de sistemas. Números gerados matematicamente pelo algoritmo Módulo 11." : "Strictly for software development, QA, and checkout testing. Generated locally using Brazil's Mod-11 check-digit algorithm.") + "</p>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="val" style="display:none">' +
      '  <label class="field-label">' + (pt ? "Digite o CPF ou CNPJ para validar" : "Enter CPF or CNPJ to validate") + "</label>" +
      '  <div style="display:flex;gap:10px"><input id="br-v-in" class="field-input" placeholder="000.000.000-00 ou 12.ABC.345/01DE-35"><button type="button" id="br-v-btn" class="btn btn-' + color + '">' + (pt ? "Validar" : "Validate") + "</button></div>" +
      '  <div id="br-v-res" class="vf-result-box" style="margin-top:12px;display:none"></div>' +
      "</div>";

    bindTabs(root);

    function runGen() {
      var t = document.getElementById("br-type").value;
      var q = Math.min(50, Math.max(1, parseInt(document.getElementById("br-qty").value, 10) || 1));
      var m = document.getElementById("br-mask").checked;
      var arr = [];
      for (var i = 0; i < q; i++) arr.push(t === "cpf" ? genCpf(m) : (t === "cnpj-alpha" ? genCnpjAlpha(m) : genCnpj(m)));
      document.getElementById("br-out").value = arr.join("\n");
    }
    document.getElementById("br-gen").onclick = function () { runGen(); track("process_success", { tool: "cpf_cnpj" }); };
    document.getElementById("br-cp").onclick = function () { copyText(document.getElementById("br-out").value, this, pt ? "Copiado!" : "Copied!"); };
    document.getElementById("br-v-btn").onclick = function () {
      var v = document.getElementById("br-v-in").value;
      var cleaned = v.toUpperCase().replace(/[^A-Z0-9]/g, "");
      var res = document.getElementById("br-v-res");
      res.style.display = "block";
      if (/^\d{11}$/.test(cleaned)) {
        var ok = validCpf(cleaned);
        track("process_success", { tool: "cpf_cnpj_validate", type: "cpf" });
        res.innerHTML = ok ? '<strong style="color:#047857">✓ ' + (pt ? "CPF matematicamente VÁLIDO" : "Mathematically VALID CPF") + "</strong>" : '<strong style="color:#be123c">✕ ' + (pt ? "CPF INVÁLIDO" : "INVALID CPF") + "</strong>";
      } else if (cleaned.length === 14) {
        var isAlpha = /[A-Z]/.test(cleaned.slice(0, 12));
        var ok2 = validCnpj(cleaned);
        track("process_success", { tool: "cpf_cnpj_validate", type: isAlpha ? "cnpj_alpha" : "cnpj" });
        var tag = isAlpha ? (pt ? " (Alfanumérico 2026)" : " (Alphanumeric 2026)") : "";
        res.innerHTML = ok2 ? '<strong style="color:#047857">✓ ' + (pt ? "CNPJ" + tag + " matematicamente VÁLIDO" : "Mathematically VALID CNPJ" + tag) + "</strong>" : '<strong style="color:#be123c">✕ ' + (pt ? "CNPJ" + tag + " INVÁLIDO" : "INVALID CNPJ" + tag) + "</strong>";
      } else {
        track("process_error", { tool: "cpf_cnpj_validate", error_code: "bad_length" });
        res.innerHTML = '<strong style="color:#b45309">' + (pt ? "Informe 11 dígitos (CPF) ou 14 caracteres (CNPJ numérico ou alfanumérico, ex: 12.ABC.345/01DE-35)." : "Enter 11 digits (CPF) or 14 characters (numeric or 2026 alphanumeric CNPJ, e.g. 12.ABC.345/01DE-35).") + "</strong>";
      }
    };
    runGen();
  }

  /* ========================================================================
     7. DEVELOPER GENERATORS (UUID v4, LOREM IPSUM, UNIX TIMESTAMP)
     ======================================================================== */
  function initDevGenTool(root, locale, color) {
    var pt = locale === "pt";
    var LOREM = [
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
      "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
      "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.",
      "Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.",
      "Curabitur pretium tincidunt lacus. Nulla gravida orci a odio. Nullam varius, turpis et commodo pharetra, est eros bibendum elit.",
      "Integer in mauris eu nibh euismod gravida. Duis ac tellus et risus vulputate vehicula. Donec lobortis risus a elit."
    ];

    function makeUuid() {
      if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
      return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
        var r = Math.random() * 16 | 0, v = c === "x" ? r : (r & 3 | 8);
        return v.toString(16);
      });
    }

    root.innerHTML =
      '<div class="vf-tabs">' +
      '  <button type="button" class="vf-tab-btn active" data-tab="uuid">UUID v4</button>' +
      '  <button type="button" class="vf-tab-btn" data-tab="lorem">Lorem Ipsum</button>' +
      '  <button type="button" class="vf-tab-btn" data-tab="ts">Unix Timestamp</button>' +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="uuid">' +
      '  <div style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap">' +
      '    <div><label class="field-label">' + (pt ? "Quantidade" : "Count") + '</label><input id="dg-uq" type="number" min="1" max="100" value="5" class="field-input" style="max-width:110px"></div>' +
      '    <label class="vf-check"><input id="dg-uup" type="checkbox"> UPPERCASE</label>' +
      '    <button type="button" id="dg-ug" class="btn btn-' + color + '">' + (pt ? "Gerar UUIDs" : "Generate UUIDs") + "</button>" +
      '    <button type="button" id="dg-uc" class="btn btn-outline">' + (pt ? "Copiar" : "Copy") + "</button>" +
      "  </div>" +
      '  <textarea id="dg-uo" class="field-input" rows="6" readonly style="margin-top:12px;font-family:monospace"></textarea>' +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="lorem" style="display:none">' +
      '  <div style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap">' +
      '    <div><label class="field-label">' + (pt ? "Parágrafos" : "Paragraphs") + '</label><input id="dg-lq" type="number" min="1" max="20" value="3" class="field-input" style="max-width:110px"></div>' +
      '    <button type="button" id="dg-lg" class="btn btn-' + color + '">' + (pt ? "Gerar Texto" : "Generate Text") + "</button>" +
      '    <button type="button" id="dg-lc" class="btn btn-outline">' + (pt ? "Copiar" : "Copy") + "</button>" +
      "  </div>" +
      '  <textarea id="dg-lo" class="field-input" rows="7" readonly style="margin-top:12px"></textarea>' +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="ts" style="display:none">' +
      '  <div class="vf-stats-bar"><span>' + (pt ? "Timestamp atual (segundos): " : "Current Unix Timestamp (s): ") + '<strong id="dg-now"></strong></span></div>' +
      '  <div class="option-grid" style="margin-top:10px">' +
      '    <div><label class="field-label">Unix Timestamp (s / ms)</label><input id="dg-ts-in" class="field-input" value="' + Math.floor(Date.now() / 1000) + '"></div>' +
      '    <div style="display:flex;align-items:flex-end"><button type="button" id="dg-ts-btn" class="btn btn-' + color + '">' + (pt ? "Converter para Data" : "Convert to Date") + "</button></div>" +
      "  </div>" +
      '  <div id="dg-ts-out" class="vf-result-box" style="margin-top:12px"></div>' +
      "</div>";

    bindTabs(root);

    function runUuid() {
      var q = Math.min(100, Math.max(1, parseInt(document.getElementById("dg-uq").value, 10) || 1));
      var up = document.getElementById("dg-uup").checked;
      var arr = [];
      for (var i = 0; i < q; i++) { var u = makeUuid(); arr.push(up ? u.toUpperCase() : u); }
      document.getElementById("dg-uo").value = arr.join("\n");
    }
    function runLorem() {
      var q = Math.min(20, Math.max(1, parseInt(document.getElementById("dg-lq").value, 10) || 3));
      var arr = [];
      for (var i = 0; i < q; i++) arr.push(LOREM[i % LOREM.length] + " " + LOREM[(i + 2) % LOREM.length]);
      document.getElementById("dg-lo").value = arr.join("\n\n");
    }
    function runTs() {
      var raw = parseInt(document.getElementById("dg-ts-in").value, 10);
      if (isNaN(raw)) return;
      var ms = String(Math.abs(raw)).length >= 12 ? raw : raw * 1000;
      var d = new Date(ms);
      document.getElementById("dg-ts-out").innerHTML =
        "<div><strong>UTC / ISO:</strong> " + esc(d.toISOString()) + "</div>" +
        "<div><strong>" + (pt ? "Hora Local:" : "Local Time:") + "</strong> " + esc(d.toLocaleString(pt ? "pt-BR" : "en-US")) + "</div>";
    }
    document.getElementById("dg-ug").onclick = runUuid;
    document.getElementById("dg-uc").onclick = function () { copyText(document.getElementById("dg-uo").value, this, pt ? "Copiado!" : "Copied!"); };
    document.getElementById("dg-lg").onclick = runLorem;
    document.getElementById("dg-lc").onclick = function () { copyText(document.getElementById("dg-lo").value, this, pt ? "Copiado!" : "Copied!"); };
    document.getElementById("dg-ts-btn").onclick = runTs;
    setInterval(function () {
      var el = document.getElementById("dg-now");
      if (el) el.textContent = Math.floor(Date.now() / 1000);
    }, 1000);
    document.getElementById("dg-now").textContent = Math.floor(Date.now() / 1000);
    runUuid(); runLorem(); runTs();
  }

  /* ========================================================================
     8. DATE DIFFERENCE, BUSINESS DAYS & AGE CALCULATOR
     ======================================================================== */
  function initDateTool(root, locale, color) {
    var pt = locale === "pt";
    var _now = new Date(); var todayStr = _now.getFullYear() + "-" + String(_now.getMonth() + 1).padStart(2, "0") + "-" + String(_now.getDate()).padStart(2, "0");
    root.innerHTML =
      '<div class="vf-tabs">' +
      '  <button type="button" class="vf-tab-btn active" data-tab="diff">' + (pt ? "Dias & Dias Úteis" : "Days & Business Days") + "</button>" +
      '  <button type="button" class="vf-tab-btn" data-tab="add">' + (pt ? "Somar / Subtrair Dias" : "Add / Subtract Days") + "</button>" +
      '  <button type="button" class="vf-tab-btn" data-tab="age">' + (pt ? "Calcular Idade" : "Age Calculator") + "</button>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="diff">' +
      '  <div class="option-grid">' +
      '    <div><label class="field-label">' + (pt ? "Data Inicial" : "Start Date") + '</label><input id="dt-d1" type="date" class="field-input" value="' + todayStr + '"></div>' +
      '    <div><label class="field-label">' + (pt ? "Data Final" : "End Date") + '</label><input id="dt-d2" type="date" class="field-input" value="2027-01-31"></div>' +
      "  </div>" +
      '  <div style="margin-top:8px"><label class="vf-check"><input type="checkbox" id="dt-brhol" ' + (pt ? "checked" : "") + '> ' + (pt ? "Descontar feriados nacionais do Brasil (incl. Sexta-feira Santa e Consciência Negra)" : "Exclude Brazilian national holidays (incl. Good Friday)") + "</label></div>" +
      '  <div id="dt-diff-out" class="fx-result-bar" style="margin-top:16px"></div>' +
      '  <div id="dt-hol-list" class="vf-hint" style="margin-top:8px"></div>' +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="add" style="display:none">' +
      '  <div class="option-grid">' +
      '    <div><label class="field-label">' + (pt ? "Data Base" : "Base Date") + '</label><input id="dt-base" type="date" class="field-input" value="' + todayStr + '"></div>' +
      '    <div><label class="field-label">' + (pt ? "Operação" : "Action") + '</label><select id="dt-op" class="field-input"><option value="1">' + (pt ? "Somar (+)" : "Add (+)") + '</option><option value="-1">' + (pt ? "Subtrair (-)" : "Subtract (-)") + "</option></select></div>" +
      '    <div><label class="field-label">' + (pt ? "Quantidade de Dias" : "Number of Days") + '</label><input id="dt-days" type="number" value="30" class="field-input"></div>' +
      "  </div>" +
      '  <div id="dt-add-out" class="vf-result-box" style="margin-top:14px"></div>' +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="age" style="display:none">' +
      '  <div class="option-grid">' +
      '    <div><label class="field-label">' + (pt ? "Data de Nascimento" : "Date of Birth") + '</label><input id="dt-dob" type="date" class="field-input" value="2000-01-01"></div>' +
      "  </div>" +
      '  <div id="dt-age-out" class="fx-result-bar" style="margin-top:16px"></div>' +
      "</div>";

    bindTabs(root);

    function parseLocal(s) {
      var p = s.split("-");
      return new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
    }

    function brHolidaysForYear(y) {
      var a = y % 19, b = Math.floor(y / 100), c = y % 100;
      var d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
      var h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
      var l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
      var mo = Math.floor((h + l - 7 * m + 114) / 31), dy = ((h + l - 7 * m + 114) % 31) + 1;
      var easter = new Date(y, mo - 1, dy);
      function key(dt) { return dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0"); }
      var gf = new Date(easter); gf.setDate(easter.getDate() - 2);
      var map = {};
      map[y + "-01-01"] = pt ? "Confraternização Universal" : "New Year's Day";
      map[key(gf)] = pt ? "Sexta-feira Santa" : "Good Friday";
      map[y + "-04-21"] = "Tiradentes";
      map[y + "-05-01"] = pt ? "Dia do Trabalho" : "Labor Day";
      map[y + "-09-07"] = pt ? "Independência do Brasil" : "Independence Day";
      map[y + "-10-12"] = pt ? "Nossa Sra. Aparecida" : "Our Lady of Aparecida";
      map[y + "-11-02"] = pt ? "Finados" : "All Souls' Day";
      map[y + "-11-15"] = pt ? "Proclamação da República" : "Republic Day";
      map[y + "-11-20"] = pt ? "Consciência Negra" : "Black Awareness Day";
      map[y + "-12-25"] = pt ? "Natal" : "Christmas";
      return map;
    }

    function calcDiff() {
      var v1 = document.getElementById("dt-d1").value, v2 = document.getElementById("dt-d2").value;
      if (!v1 || !v2) return;
      var d1 = parseLocal(v1), d2 = parseLocal(v2);
      if (d2 < d1) { var t = d1; d1 = d2; d2 = t; }
      var useHol = document.getElementById("dt-brhol") && document.getElementById("dt-brhol").checked;
      var holCache = {};
      if (useHol) {
        for (var y = d1.getFullYear(); y <= d2.getFullYear(); y++) Object.assign(holCache, brHolidaysForYear(y));
      }
      var totalDays = Math.round((d2 - d1) / 86400000);
      var biz = 0, cur = new Date(d1), skippedHols = [];
      while (cur < d2) {
        var day = cur.getDay();
        var k = cur.getFullYear() + "-" + String(cur.getMonth() + 1).padStart(2, "0") + "-" + String(cur.getDate()).padStart(2, "0");
        if (day !== 0 && day !== 6) {
          if (useHol && holCache[k]) skippedHols.push(k.split("-").reverse().join("/") + " (" + holCache[k] + ")");
          else biz++;
        }
        cur.setDate(cur.getDate() + 1);
      }
      var weeks = (totalDays / 7).toFixed(1);
      var months = (totalDays / 30.4375).toFixed(1);
      document.getElementById("dt-diff-out").innerHTML =
        '<div class="fx-result-pill"><strong>' + totalDays + "</strong><span>" + (pt ? "Dias corridos" : "Calendar Days") + "</span></div>" +
        '<div class="fx-result-pill"><strong>' + biz + "</strong><span>" + (useHol ? (pt ? "Dias úteis (c/ feriados)" : "Business Days (ex. BR hol.)") : (pt ? "Dias úteis (Seg–Sex)" : "Business Days")) + "</span></div>" +
        '<div class="fx-result-pill"><strong>' + weeks + "</strong><span>" + (pt ? "Semanas" : "Weeks") + "</span></div>" +
        '<div class="fx-result-pill"><strong>' + months + "</strong><span>" + (pt ? "Meses aprox." : "Approx. Months") + "</span></div>";
      var hlEl = document.getElementById("dt-hol-list");
      if (hlEl) {
        hlEl.innerHTML = (useHol && skippedHols.length)
          ? "<strong>" + (pt ? "Feriados úteis descontados (" : "Weekday holidays excluded (") + skippedHols.length + "):</strong> " + esc(skippedHols.slice(0, 12).join(" • ")) + (skippedHols.length > 12 ? " ..." : "")
          : "";
      }
    }

    function calcAdd() {
      var vb = document.getElementById("dt-base").value;
      if (!vb) return;
      var d = parseLocal(vb);
      var delta = (parseInt(document.getElementById("dt-days").value, 10) || 0) * parseInt(document.getElementById("dt-op").value, 10);
      d.setDate(d.getDate() + delta);
      document.getElementById("dt-add-out").innerHTML =
        "<strong>" + (pt ? "Data resultante: " : "Resulting Date: ") + "</strong>" +
        esc(d.toLocaleDateString(pt ? "pt-BR" : "en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" }));
    }

    function calcAge() {
      var v = document.getElementById("dt-dob").value;
      if (!v) return;
      var dob = parseLocal(v), now = new Date();
      var yrs = now.getFullYear() - dob.getFullYear();
      var mos = now.getMonth() - dob.getMonth();
      var dys = now.getDate() - dob.getDate();
      if (dys < 0) { mos--; dys += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
      if (mos < 0) { yrs--; mos += 12; }
      var lived = Math.max(0, Math.floor((now - dob) / 86400000));
      var nextB = new Date(now.getFullYear(), dob.getMonth(), dob.getDate());
      if (nextB < now) nextB.setFullYear(now.getFullYear() + 1);
      var toNext = Math.ceil((nextB - now) / 86400000);
      document.getElementById("dt-age-out").innerHTML =
        '<div class="fx-result-pill"><strong>' + yrs + "</strong><span>" + (pt ? "Anos" : "Years") + "</span></div>" +
        '<div class="fx-result-pill"><strong>' + mos + "m " + dys + "d</strong><span>" + (pt ? "Meses e dias" : "Months & Days") + "</span></div>" +
        '<div class="fx-result-pill"><strong>' + lived.toLocaleString(pt ? "pt-BR" : "en-US") + "</strong><span>" + (pt ? "Dias vividos" : "Days Lived") + "</span></div>" +
        '<div class="fx-result-pill"><strong>' + toNext + "d</strong><span>" + (pt ? "Próx. aniversário" : "Next Birthday") + "</span></div>";
    }

    ["dt-d1", "dt-d2", "dt-brhol"].forEach(function (id) { var el = document.getElementById(id); if (el) { el.oninput = calcDiff; el.onchange = calcDiff; } });
    ["dt-base", "dt-op", "dt-days"].forEach(function (id) { document.getElementById(id).oninput = calcAdd; });
    document.getElementById("dt-dob").oninput = calcAge;
    calcDiff(); calcAdd(); calcAge();
  }

  /* ========================================================================
     9. POMODORO TIMER & STOPWATCH
     ======================================================================== */
  function initPomodoroTool(root, locale, color) {
    var pt = locale === "pt";
    var origTitle = document.title;
    root.innerHTML =
      '<div class="vf-tabs">' +
      '  <button type="button" class="vf-tab-btn active" data-tab="pomo">Pomodoro Timer</button>' +
      '  <button type="button" class="vf-tab-btn" data-tab="sw">' + (pt ? "Cronômetro" : "Stopwatch") + "</button>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="pomo" style="text-align:center">' +
      '  <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap">' +
      '    <button type="button" class="btn btn-outline btn-sm" data-pm="25">' + (pt ? "Foco (25m)" : "Focus (25m)") + "</button>" +
      '    <button type="button" class="btn btn-outline btn-sm" data-pm="5">' + (pt ? "Pausa Curta (5m)" : "Short Break (5m)") + "</button>" +
      '    <button type="button" class="btn btn-outline btn-sm" data-pm="15">' + (pt ? "Pausa Longa (15m)" : "Long Break (15m)") + "</button>" +
      "  </div>" +
      '  <div id="pm-disp" class="vf-big-clock">25:00</div>' +
      '  <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap">' +
      '    <button type="button" id="pm-start" class="btn btn-' + color + '">' + (pt ? "Iniciar" : "Start") + "</button>" +
      '    <button type="button" id="pm-pause" class="btn btn-outline">' + (pt ? "Pausar" : "Pause") + "</button>" +
      '    <button type="button" id="pm-reset" class="btn btn-outline">' + (pt ? "Resetar" : "Reset") + "</button>" +
      "  </div>" +
      '  <p class="vf-hint" style="margin-top:12px">' + (pt ? "Ciclos concluídos hoje: " : "Completed sessions: ") + '<strong id="pm-cyc">0</strong></p>' +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="sw" style="display:none;text-align:center">' +
      '  <div id="sw-disp" class="vf-big-clock">00:00.00</div>' +
      '  <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap">' +
      '    <button type="button" id="sw-start" class="btn btn-' + color + '">' + (pt ? "Iniciar" : "Start") + "</button>" +
      '    <button type="button" id="sw-lap" class="btn btn-outline">' + (pt ? "Volta (Lap)" : "Lap") + "</button>" +
      '    <button type="button" id="sw-reset" class="btn btn-outline">' + (pt ? "Zerar" : "Reset") + "</button>" +
      "  </div>" +
      '  <ol id="sw-laps" style="text-align:left;max-width:340px;margin:14px auto 0;font-family:monospace"></ol>' +
      "</div>";

    bindTabs(root);

    var rem = 25 * 60, curMin = 25, pmInt = null, cycles = 0;
    function showPm() {
      var m = String(Math.floor(rem / 60)).padStart(2, "0");
      var s = String(rem % 60).padStart(2, "0");
      document.getElementById("pm-disp").textContent = m + ":" + s;
      if (pmInt) document.title = m + ":" + s + " — Vincofer";
    }
    root.querySelectorAll("[data-pm]").forEach(function (b) {
      b.onclick = function () {
        clearInterval(pmInt); pmInt = null; document.title = origTitle;
        curMin = parseInt(b.getAttribute("data-pm"), 10);
        rem = curMin * 60;
        showPm();
      };
    });
    document.getElementById("pm-start").onclick = function () {
      if (pmInt) return;
      pmInt = setInterval(function () {
        rem--;
        showPm();
        if (rem <= 0) {
          clearInterval(pmInt); pmInt = null; document.title = origTitle;
          cycles++; document.getElementById("pm-cyc").textContent = cycles;
          playBeep(780, 0.4); setTimeout(function () { playBeep(980, 0.4); }, 450);
        }
      }, 1000);
    };
    document.getElementById("pm-pause").onclick = function () { clearInterval(pmInt); pmInt = null; document.title = origTitle; };
    document.getElementById("pm-reset").onclick = function () { clearInterval(pmInt); pmInt = null; document.title = origTitle; rem = curMin * 60; showPm(); };

    // Stopwatch
    var swStart = 0, swAcc = 0, swInt = null;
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
        this.textContent = pt ? "Continuar" : "Resume";
      } else {
        swStart = Date.now();
        this.textContent = pt ? "Pausar" : "Pause";
        swInt = setInterval(function () {
          document.getElementById("sw-disp").textContent = fmtSw(swAcc + (Date.now() - swStart));
        }, 31);
      }
    };
    document.getElementById("sw-lap").onclick = function () {
      var t = swInt ? swAcc + (Date.now() - swStart) : swAcc;
      if (!t) return;
      var li = document.createElement("li");
      li.textContent = fmtSw(t);
      document.getElementById("sw-laps").appendChild(li);
    };
    document.getElementById("sw-reset").onclick = function () {
      clearInterval(swInt); swInt = null; swAcc = 0;
      document.getElementById("sw-disp").textContent = "00:00.00";
      document.getElementById("sw-start").textContent = pt ? "Iniciar" : "Start";
      document.getElementById("sw-laps").innerHTML = "";
    };
  }

  /* ========================================================================
     10. UNIT CONVERTER (LENGTH, WEIGHT, TEMP, AREA, VOLUME, SPEED, DATA)
     ======================================================================== */
  function initUnitTool(root, locale) {
    var pt = locale === "pt";
    var CATS = {
      length: {
        name: pt ? "Comprimento (incl. Gráfica)" : "Length (incl. Print)",
        units: { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344, pt: 0.000352778 }
      },
      weight: {
        name: pt ? "Massa / Peso" : "Weight / Mass",
        units: { mg: 0.001, g: 1, kg: 1000, t: 1000000, oz: 28.3495, lb: 453.592 }
      },
      temp: {
        name: pt ? "Temperatura" : "Temperature",
        units: { C: 1, F: 1, K: 1 }
      },
      speed: {
        name: pt ? "Velocidade" : "Speed",
        units: { "km/h": 1 / 3.6, "m/s": 1, mph: 0.44704, kn: 0.514444 }
      },
      volume: {
        name: pt ? "Volume" : "Volume",
        units: { mL: 0.001, L: 1, m3: 1000, "fl oz (US)": 0.0295735, "gal (US)": 3.78541 }
      },
      area: {
        name: pt ? "Área" : "Area",
        units: { "mm²": 1e-6, "cm²": 1e-4, "m²": 1, "km²": 1e6, "in²": 0.00064516, "ft²": 0.092903, ha: 10000, ac: 4046.8564224 }
      },
      data: {
        name: pt ? "Armazenamento Digital" : "Digital Storage",
        units: { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776 }
      }
    };

    var catOpts = Object.keys(CATS).map(function (k) { return '<option value="' + k + '">' + esc(CATS[k].name) + "</option>"; }).join("");
    root.innerHTML =
      '<div class="option-grid">' +
      '  <div><label class="field-label">' + (pt ? "Categoria" : "Category") + '</label><select id="uc-cat" class="field-input">' + catOpts + "</select></div>" +
      '  <div><label class="field-label">' + (pt ? "Valor" : "Value") + '</label><input id="uc-val" type="number" step="any" value="100" class="field-input"></div>' +
      '  <div><label class="field-label">' + (pt ? "De" : "From") + '</label><select id="uc-from" class="field-input"></select></div>' +
      '  <div><label class="field-label">' + (pt ? "Para" : "To") + '</label><select id="uc-to" class="field-input"></select></div>' +
      "</div>" +
      '<div id="uc-out" class="vf-winner-banner" style="margin-top:16px"></div>';

    var catEl = document.getElementById("uc-cat"), fromEl = document.getElementById("uc-from"), toEl = document.getElementById("uc-to"), valEl = document.getElementById("uc-val");

    function fillUnits() {
      var u = Object.keys(CATS[catEl.value].units);
      var html = u.map(function (k) { return '<option value="' + k + '">' + k + "</option>"; }).join("");
      fromEl.innerHTML = html; toEl.innerHTML = html;
      if (u.length > 1) toEl.selectedIndex = 1;
      convert();
    }
    function convert() {
      var cat = catEl.value, v = parseFloat(valEl.value);
      if (isNaN(v)) return;
      var f = fromEl.value, t = toEl.value, res = 0;
      if (cat === "temp") {
        var c = f === "C" ? v : (f === "F" ? (v - 32) * 5 / 9 : v - 273.15);
        res = t === "C" ? c : (t === "F" ? c * 9 / 5 + 32 : c + 273.15);
      } else {
        var map = CATS[cat].units;
        res = (v * map[f]) / map[t];
      }
      document.getElementById("uc-out").innerHTML =
        esc(v) + " " + esc(f) + " = <strong>" + res.toLocaleString(pt ? "pt-BR" : "en-US", { maximumFractionDigits: 6 }) + " " + esc(t) + "</strong>";
    }
    catEl.onchange = fillUnits;
    [valEl, fromEl, toEl].forEach(function (el) { el.oninput = convert; el.onchange = convert; });
    fillUnits();
  }

  /* ========================================================================
     11. RULE OF THREE CALCULATOR
     ======================================================================== */
  function initRule3Tool(root, locale) {
    var pt = locale === "pt";
    root.innerHTML =
      '<div style="margin-bottom:12px"><label class="vf-check"><input id="r3-inv" type="checkbox"> ' + (pt ? "Grandezas Inversamente Proporcionais" : "Inversely Proportional") + "</label></div>" +
      '<div class="vf-r3-grid">' +
      '  <div><label class="field-label">A</label><input id="r3-a" type="number" step="any" value="100" class="field-input"></div>' +
      '  <div class="vf-r3-arrow">' + (pt ? "está para →" : "is to →") + "</div>" +
      '  <div><label class="field-label">B</label><input id="r3-b" type="number" step="any" value="250" class="field-input"></div>' +
      '  <div><label class="field-label">C</label><input id="r3-c" type="number" step="any" value="40" class="field-input"></div>' +
      '  <div class="vf-r3-arrow">' + (pt ? "está para →" : "is to →") + "</div>" +
      '  <div><label class="field-label">X (' + (pt ? "Resultado" : "Result") + ')</label><input id="r3-x" class="field-input" readonly style="font-weight:800;color:#2563eb;background:#eff6ff"></div>' +
      "</div>" +
      '<div id="r3-step" class="vf-result-box" style="margin-top:14px"></div>';

    function calc() {
      var a = parseFloat(document.getElementById("r3-a").value);
      var b = parseFloat(document.getElementById("r3-b").value);
      var c = parseFloat(document.getElementById("r3-c").value);
      var inv = document.getElementById("r3-inv").checked;
      if (isNaN(a) || isNaN(b) || isNaN(c) || (!inv && a === 0) || (inv && c === 0)) {
        document.getElementById("r3-x").value = "—";
        return;
      }
      var x = inv ? (a * b) / c : (b * c) / a;
      var fmt = x.toLocaleString(pt ? "pt-BR" : "en-US", { maximumFractionDigits: 4 });
      document.getElementById("r3-x").value = fmt;
      document.getElementById("r3-step").innerHTML =
        "<strong>" + (pt ? "Fórmula aplicada: " : "Formula: ") + "</strong>" +
        (inv ? "X = (A × B) ÷ C = (" + a + " × " + b + ") ÷ " + c + " = <strong>" + fmt + "</strong>"
             : "X = (B × C) ÷ A = (" + b + " × " + c + ") ÷ " + a + " = <strong>" + fmt + "</strong>");
    }
    root.querySelectorAll("input").forEach(function (el) { el.oninput = calc; el.onchange = calc; });
    calc();
  }

  /* ========================================================================
     12. FUEL COST & ETHANOL VS GASOLINE CALCULATOR
     ======================================================================== */
  function initFuelTool(root, locale) {
    var pt = locale === "pt";
    root.innerHTML =
      '<div class="vf-tabs">' +
      '  <button type="button" class="vf-tab-btn active" data-tab="evg">' + (pt ? "Etanol ou Gasolina?" : "Ethanol vs Gasoline") + "</button>" +
      '  <button type="button" class="vf-tab-btn" data-tab="trip">' + (pt ? "Custo de Viagem" : "Trip Fuel Cost") + "</button>" +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="evg">' +
      '  <div class="option-grid">' +
      '    <div><label class="field-label">' + (pt ? "Preço do Etanol (R$/L)" : "Ethanol Price (per L)") + '</label><input id="fl-ep" type="number" step="0.01" value="3.99" class="field-input"></div>' +
      '    <div><label class="field-label">' + (pt ? "Preço da Gasolina (R$/L)" : "Gasoline Price (per L)") + '</label><input id="fl-gp" type="number" step="0.01" value="5.99" class="field-input"></div>' +
      '    <div><label class="field-label">' + (pt ? "Consumo Etanol (km/L — opcional)" : "Ethanol Economy (km/L, optional)") + '</label><input id="fl-ek" type="number" step="0.1" placeholder="ex: 8.5" class="field-input"></div>' +
      '    <div><label class="field-label">' + (pt ? "Consumo Gasolina (km/L — opcional)" : "Gasoline Economy (km/L, optional)") + '</label><input id="fl-gk" type="number" step="0.1" placeholder="ex: 12.0" class="field-input"></div>' +
      "  </div>" +
      '  <div id="fl-evg-out" class="vf-winner-banner" style="margin-top:16px"></div>' +
      "</div>" +
      '<div class="vf-tab-pane" data-pane="trip" style="display:none">' +
      '  <div class="option-grid">' +
      '    <div><label class="field-label">' + (pt ? "Distância Total (km)" : "Total Distance (km)") + '</label><input id="fl-dist" type="number" value="350" class="field-input"></div>' +
      '    <div><label class="field-label">' + (pt ? "Consumo do Veículo (km/L)" : "Fuel Economy (km/L)") + '</label><input id="fl-kml" type="number" step="0.1" value="13.5" class="field-input"></div>' +
      '    <div><label class="field-label">' + (pt ? "Preço do Combustível" : "Fuel Price (per L)") + '</label><input id="fl-pr" type="number" step="0.01" value="5.99" class="field-input"></div>' +
      '    <div><label class="field-label">' + (pt ? "Pedágios / Extras (opcional)" : "Tolls / Extras") + '</label><input id="fl-toll" type="number" step="0.01" value="0" class="field-input"></div>' +
      "  </div>" +
      '  <div id="fl-trip-out" class="fx-result-bar" style="margin-top:16px"></div>' +
      "</div>";

    bindTabs(root);

    function calcEvg() {
      var ep = parseFloat(document.getElementById("fl-ep").value) || 0;
      var gp = parseFloat(document.getElementById("fl-gp").value) || 0;
      var ek = parseFloat(document.getElementById("fl-ek").value) || 0;
      var gk = parseFloat(document.getElementById("fl-gk").value) || 0;
      if (!ep || !gp) return;
      var ratio = (ep / gp) * 100;
      var thresh = (ek > 0 && gk > 0) ? (ek / gk) * 100 : 70;
      var best = ratio <= thresh ? (pt ? "ETANOL compensa mais!" : "ETHANOL is cheaper!") : (pt ? "GASOLINA compensa mais!" : "GASOLINE is cheaper!");
      document.getElementById("fl-evg-out").innerHTML =
        "<strong>" + best + "</strong><div style='font-size:13.5px;margin-top:4px'>" +
        (pt ? "Relação de preço: " : "Price ratio: ") + ratio.toFixed(1) + "% (" + (pt ? "limite: " : "break-even: ") + thresh.toFixed(1) + "%)</div>";
    }
    function calcTrip() {
      var d = parseFloat(document.getElementById("fl-dist").value) || 0;
      var k = parseFloat(document.getElementById("fl-kml").value) || 1;
      var p = parseFloat(document.getElementById("fl-pr").value) || 0;
      var t = parseFloat(document.getElementById("fl-toll").value) || 0;
      var liters = d / k;
      var fuelCost = liters * p;
      var total = fuelCost + t;
      var perKm = d > 0 ? total / d : 0;
      var cur = pt ? "R$ " : "$ ";
      document.getElementById("fl-trip-out").innerHTML =
        '<div class="fx-result-pill"><strong>' + liters.toFixed(1) + " L</strong><span>" + (pt ? "Litros necessários" : "Liters Needed") + "</span></div>" +
        '<div class="fx-result-pill"><strong>' + cur + fuelCost.toFixed(2) + "</strong><span>" + (pt ? "Combustível" : "Fuel Cost") + "</span></div>" +
        '<div class="fx-result-pill"><strong>' + cur + total.toFixed(2) + "</strong><span>" + (pt ? "Custo Total" : "Total Cost") + "</span></div>" +
        '<div class="fx-result-pill"><strong>' + cur + perKm.toFixed(2) + "</strong><span>" + (pt ? "Custo por km" : "Cost per km") + "</span></div>";
    }
    ["fl-ep", "fl-gp", "fl-ek", "fl-gk"].forEach(function (id) { document.getElementById(id).oninput = calcEvg; });
    ["fl-dist", "fl-kml", "fl-pr", "fl-toll"].forEach(function (id) { document.getElementById(id).oninput = calcTrip; });
    calcEvg(); calcTrip();
  }

  /* ========================================================================
     13. BMI CALCULATOR (IMC)
     ======================================================================== */
  function initBmiTool(root, locale) {
    var pt = locale === "pt";
    root.innerHTML =
      '<div class="option-grid">' +
      '  <div><label class="field-label">' + (pt ? "Peso (kg)" : "Weight (kg)") + '</label><input id="bm-w" type="number" step="0.1" value="75" class="field-input"></div>' +
      '  <div><label class="field-label">' + (pt ? "Altura (cm)" : "Height (cm)") + '</label><input id="bm-h" type="number" step="1" value="175" class="field-input"></div>' +
      "</div>" +
      '<div id="bm-out" class="vf-winner-banner" style="margin-top:16px"></div>' +
      '<div id="bm-range" class="vf-result-box" style="margin-top:12px"></div>';

    function calc() {
      var w = parseFloat(document.getElementById("bm-w").value) || 0;
      var h = (parseFloat(document.getElementById("bm-h").value) || 0) / 100;
      if (w <= 0 || h <= 0) return;
      var bmi = w / (h * h);
      var cat = "";
      if (bmi < 18.5) cat = pt ? "Abaixo do peso" : "Underweight";
      else if (bmi < 25) cat = pt ? "Peso normal" : "Normal weight";
      else if (bmi < 30) cat = pt ? "Sobrepeso" : "Overweight";
      else if (bmi < 35) cat = pt ? "Obesidade Grau I" : "Obesity Class I";
      else if (bmi < 40) cat = pt ? "Obesidade Grau II" : "Obesity Class II";
      else cat = pt ? "Obesidade Grau III" : "Obesity Class III";
      var minW = (18.5 * h * h).toFixed(1), maxW = (24.9 * h * h).toFixed(1);
      document.getElementById("bm-out").innerHTML =
        (pt ? "Seu IMC: " : "Your BMI: ") + "<strong>" + bmi.toFixed(1) + "</strong> — " + esc(cat);
      document.getElementById("bm-range").innerHTML =
        (pt ? "Faixa de peso saudável (OMS) para sua altura: " : "WHO healthy weight range for your height: ") +
        "<strong>" + minW + " kg – " + maxW + " kg</strong>";
    }
    ["bm-w", "bm-h"].forEach(function (id) { document.getElementById(id).oninput = calc; });
    calc();
  }

  /* ========================================================================
     BOOTSTRAP
     ======================================================================== */
  window.addEventListener("DOMContentLoaded", function () {
    var root = document.getElementById("suite-workspace");
    if (!root) return;
    var engine = root.getAttribute("data-engine");
    var locale = root.getAttribute("data-locale") === "pt" ? "pt" : "en";
    var color = root.getAttribute("data-color") || "blue";

    track("tool_open", { tool: engine, locale: locale });

    if (engine === "barcode-tool") initBarcodeTool(root, locale, color);
    else if (engine === "text-tools") initTextTools(root, locale, color);
    else if (engine === "diff-tool") initDiffTool(root, locale, color);
    else if (engine === "encoder-tool") initEncoderTool(root, locale, color);
    else if (engine === "random-tool") initRandomTool(root, locale, color);
    else if (engine === "cpfcnpj-tool") initCpfCnpjTool(root, locale, color);
    else if (engine === "devgen-tool") initDevGenTool(root, locale, color);
    else if (engine === "date-tool") initDateTool(root, locale, color);
    else if (engine === "pomodoro-tool") initPomodoroTool(root, locale, color);
    else if (engine === "unit-tool") initUnitTool(root, locale, color);
    else if (engine === "rule3-tool") initRule3Tool(root, locale, color);
    else if (engine === "fuel-tool") initFuelTool(root, locale, color);
    else if (engine === "bmi-tool") initBmiTool(root, locale, color);
  });
})();
