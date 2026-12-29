/* ==========================================================================
   VINCOFER TOOLS v3 — IMAGE, QR CODE, DESIGN, TEXT & CALCULATOR ENGINES
   100% Client-Side, Zero Upload, Instant Execution
   ========================================================================== */
(function () {
  "use strict";

  function _vt(ev, p) { try { if (window.vfTrack) window.vfTrack(ev, p || {}); } catch (e) {} }

  function fmtBytes(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  // Copy helper
  function copyText(text, btn, labelOk) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        var orig = btn.textContent;
        btn.textContent = labelOk;
        setTimeout(function () { btn.textContent = orig; }, 1600);
      });
    }
  }

  // ========================================================================
  // 1. IMAGE CONVERTER & COMPRESSOR (JPG / PNG / WebP / Resize)
  // ========================================================================
  function initImageTool(root, locale, color, preset) {
    var pt = locale === "pt";
    var mode = preset.mode || "convert";
    var defaultFmt = preset.format || "image/webp";
    var defaultMaxWidth = preset.maxWidth ? String(preset.maxWidth) : (mode === "resize" ? "1080" : "");
    var files = [];

    function render() {
      if (!files.length) {
        root.innerHTML =
          '<input id="img-in" type="file" accept="image/*,.heic,.heif" multiple style="display:none">' +
          '<div id="img-dz" class="dropzone">' +
          '  <div class="drop-icon icon-' + color + '">🖼️</div>' +
          '  <button type="button" class="btn btn-lg btn-' + color + '">' + (pt ? "Selecionar Imagem(ns)" : "Select Image(s)") + "</button>" +
          '  <p class="drop-hint">' + (pt ? "JPG, PNG, WebP ou HEIC (iPhone) — 100% local, sem envio" : "JPG, PNG, WebP or HEIC (iPhone) — 100% local, zero upload") + "</p>" +
          "</div>";
        var dz = document.getElementById("img-dz");
        var inp = document.getElementById("img-in");
        dz.onclick = function () { inp.click(); };
        dz.ondragover = function (e) { e.preventDefault(); dz.classList.add("dragover"); };
        dz.ondragleave = function () { dz.classList.remove("dragover"); };
        dz.ondrop = function (e) {
          e.preventDefault(); dz.classList.remove("dragover");
          if (e.dataTransfer.files.length) { files = Array.from(e.dataTransfer.files); _vt("file_selected", { tool: "image-tool:" + mode, file_count: files.length }); render(); }
        };
        inp.onchange = function () { if (inp.files.length) { files = Array.from(inp.files); _vt("file_selected", { tool: "image-tool:" + mode, file_count: files.length }); render(); } };
        return;
      }

      var totalSize = files.reduce(function (a, b) { return a + b.size; }, 0);
      root.innerHTML =
        '<div class="toolbar">' +
        '  <div><strong>' + files.length + (pt ? " imagem(ns)" : " image(s)") + "</strong> • " + fmtBytes(totalSize) + "</div>" +
        '  <button id="img-clr" type="button" class="btn-ghost-danger">' + (pt ? "Começar de novo" : "Start over") + "</button>" +
        "</div>" +
        '<div class="option-panel"><div class="option-grid">' +
        '  <div><label class="field-label">' + (pt ? "Formato de saída" : "Output format") + '</label>' +
        '    <select id="img-fmt" class="field-select">' +
        '      <option value="image/webp"' + (defaultFmt === "image/webp" ? " selected" : "") + ">WebP (" + (pt ? "Mais leve para web" : "Smallest for web") + ")</option>" +
        '      <option value="image/jpeg"' + (defaultFmt === "image/jpeg" ? " selected" : "") + ">JPG (" + (pt ? "Universal" : "Universal") + ")</option>" +
        '      <option value="image/png"' + (defaultFmt === "image/png" ? " selected" : "") + ">PNG (" + (pt ? "Sem perda" : "Lossless") + ")</option>" +
        "    </select></div>" +
        '  <div><label class="field-label">' + (pt ? "Qualidade" : "Quality") + ' (<span id="iq-v">82%</span>)</label>' +
        '    <input id="img-q" type="range" min="0.2" max="1" step="0.02" value="0.82" style="width:100%"></div>' +
        '  <div><label class="field-label">' + (pt ? "Largura máxima (px, opcional)" : "Max width (px, optional)") + '</label>' +
        '    <input id="img-mw" type="number" class="field-input" placeholder="' + (defaultMaxWidth || (pt ? "Original" : "Original")) + '" value="' + defaultMaxWidth + '"></div>' +
        "</div></div>" +
        '<div class="action-footer"><button id="img-go" type="button" class="btn btn-lg btn-' + color + '">' + (pt ? "Processar e Baixar" : "Process & Download") + "</button></div>" +
        '<div id="img-out"></div>';

      document.getElementById("img-clr").onclick = function () { files = []; render(); };
      document.getElementById("img-q").oninput = function (e) {
        document.getElementById("iq-v").textContent = Math.round(e.target.value * 100) + "%";
      };
      document.getElementById("img-go").onclick = async function () {
        _vt("process_started", { tool: "image-tool:" + mode, file_count: files.length });
        var fmt = document.getElementById("img-fmt").value;
        var q = parseFloat(document.getElementById("img-q").value);
        var mw = parseInt(document.getElementById("img-mw").value, 10) || 0;
        var ext = fmt === "image/png" ? "png" : (fmt === "image/webp" ? "webp" : "jpg");
        var outEl = document.getElementById("img-out");
        outEl.innerHTML = '<div class="progress-box"><strong>' + (pt ? "Processando..." : "Processing...") + "</strong></div>";

        var results = [];
        try {
          for (var i = 0; i < files.length; i++) {
            var f = files[i];
            var srcBlob = f;
            var lowerName = f.name.toLowerCase();
            if (lowerName.endsWith(".heic") || lowerName.endsWith(".heif") || f.type === "image/heic" || f.type === "image/heif") {
              if (!window.heic2any) {
                await loadScript("https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js");
              }
              var convHeic = await window.heic2any({ blob: f, toType: "image/jpeg", quality: 0.92 });
              srcBlob = Array.isArray(convHeic) ? convHeic[0] : convHeic;
            }
            var url = URL.createObjectURL(srcBlob);
            var img;
            try {
              img = await new Promise(function (res, rej) {
                var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { rej(new Error("decode")); }; im.src = url;
              });
            } catch (decErr) {
              URL.revokeObjectURL(url);
              outEl.innerHTML = '<div class="alert-error">' + (pt ? "Não foi possível abrir a imagem: " : "Could not decode image: ") + esc(f.name) + '</div>';
              return;
            }
            var w = img.naturalWidth, h = img.naturalHeight;
            if (mw > 0 && w > mw) { h = Math.round(h * (mw / w)); w = mw; }
            var c = document.createElement("canvas"); c.width = w; c.height = h;
            var ctx = c.getContext("2d");
            if (fmt === "image/jpeg") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); }
            ctx.drawImage(img, 0, 0, w, h);
            var blob = await new Promise(function (res) { c.toBlob(res, fmt, q); });
            URL.revokeObjectURL(url);
            if (!blob) {
              outEl.innerHTML = '<div class="alert-error">' + (pt ? "Erro ao exportar a imagem." : "Failed to export image.") + '</div>';
              return;
            }
            var base = f.name.replace(/\.[^.]+$/, "");
            results.push({ name: base + "." + ext, blob: blob, url: URL.createObjectURL(blob), orig: f.size });
          }
        } catch (err) {
          _vt("process_error", { tool: "image-tool:" + mode, error_code: "image_process_failed" });
          outEl.innerHTML = '<div class="alert-error">' + (pt ? "Erro ao processar a imagem." : "Error processing image.") + '</div>';
          return;
        }

        var totalNew = results.reduce(function (a, b) { return a + b.blob.size; }, 0);
        var saved = Math.max(0, Math.round((1 - totalNew / totalSize) * 100));
        var htmlCards = results.map(function (r) {
          return '<div class="page-card"><div class="page-thumb-box"><img src="' + r.url + '" alt="' + esc(r.name) + '"></div>' +
            '<div class="page-fname">' + esc(r.name) + " (" + fmtBytes(r.blob.size) + ')</div>' +
            '<a class="btn btn-sm btn-' + color + '" href="' + r.url + '" download="' + esc(r.name) + '">⬇ ' + (pt ? "Baixar" : "Download") + "</a></div>";
        }).join("");
        outEl.innerHTML =
          '<div class="tool-result-box">' +
          '  <strong>' + fmtBytes(totalSize) + " → " + fmtBytes(totalNew) + "</strong>" +
          (saved > 0 ? ' <span class="savings-pill">-' + saved + "%</span>" : "") +
          '  <div class="page-grid" style="margin-top:16px">' + htmlCards + "</div>" +
          "</div>";
        _vt("process_success", { tool: "image-tool:" + mode, file_count: results.length, format: ext });
        outEl.querySelectorAll("a[download]").forEach(function (lnk) {
          lnk.addEventListener("click", function () {
            _vt("file_download", { tool: "image-tool:" + mode, format: ext });
          });
        });
      };
    }
    render();
  }

  // ========================================================================
  // 2. QR CODE GENERATOR (Link / WhatsApp / Wi-Fi / Pix)
  // ========================================================================
  function crc16Ccitt(str) {
    var crc = 0xFFFF;
    for (var i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i) << 8;
      for (var j = 0; j < 8; j++) {
        crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
      }
    }
    return (crc & 0xFFFF).toString(16).toUpperCase().padStart(4, "0");
  }

  function stripAccents(str) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9 .\-@+_]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function normalizePixKey(raw) {
    var k = String(raw || "").trim();
    if (!k) return "";
    // Email
    if (k.indexOf("@") !== -1) return k.toLowerCase();
    // Random UUID key
    if (/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(k)) return k.toLowerCase();
    // Strip punctuation for CPF / CNPJ / Phone
    var digits = k.replace(/\D/g, "");
    if (k.indexOf("+") === 0) return "+" + digits;
    if (digits.length === 14) return digits; // CNPJ
    if (digits.length === 11) {
      // If formatted with parens or spaces it's likely a phone, otherwise CPF
      if (/[()]/.test(k)) return "+55" + digits;
      return digits;
    }
    if (digits.length === 10 || digits.length === 12 || digits.length === 13) {
      return digits.indexOf("55") === 0 && digits.length >= 12 ? ("+" + digits) : ("+55" + digits);
    }
    return k;
  }

  function emvField(id, val) {
    var s = String(val);
    var byteLen = (typeof TextEncoder !== "undefined")
      ? new TextEncoder().encode(s).length
      : unescape(encodeURIComponent(s)).length;
    return id + String(byteLen).padStart(2, "0") + s;
  }

  function buildPixPayload(rawKey, name, city, amount) {
    var key = normalizePixKey(rawKey);
    if (!key) return "";
    var cleanName = (stripAccents(name) || "RECEBEDOR").slice(0, 25).toUpperCase();
    var cleanCity = (stripAccents(city) || "SAO PAULO").slice(0, 15).toUpperCase();
    var gui = emvField("00", "br.gov.bcb.pix") + emvField("01", key);
    var amt = parseFloat(String(amount || "").replace(",", "."));
    var payload =
      emvField("00", "01") +
      emvField("26", gui) +
      emvField("52", "0000") +
      emvField("53", "986") +
      (!isNaN(amt) && amt > 0 ? emvField("54", amt.toFixed(2)) : "") +
      emvField("58", "BR") +
      emvField("59", cleanName) +
      emvField("60", cleanCity) +
      emvField("62", emvField("05", "***")) +
      "6304";
    return payload + crc16Ccitt(payload);
  }

  function escapeWifi(val) {
    return String(val || "").replace(/([\\;,:""])/g, "\\$1");
  }

  async function initQrTool(root, locale, color, preset) {
    var pt = locale === "pt";
    var mode = preset.mode || "url";
    root.innerHTML = '<div class="progress-box"><strong>' + (pt ? "Carregando gerador..." : "Loading generator...") + "</strong></div>";
    try {
      if (!window.QRCode) {
        await loadScript("https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js");
      }
    } catch (e) {
      root.innerHTML = '<div class="alert-error">' + (pt ? "Erro ao carregar biblioteca de QR Code." : "Failed to load QR library.") + "</div>";
      return;
    }

    var fieldsHtml = "";
    if (mode === "pix") {
      fieldsHtml =
        '<div class="option-grid">' +
        '  <div><label class="field-label">' + (pt ? "Chave Pix (CPF, E-mail, Celular ou Aleatória)" : "Pix Key") + '</label><input id="qr-pix-key" class="field-input" placeholder="contato@vincofer.com"></div>' +
        '  <div><label class="field-label">' + (pt ? "Nome do Recebedor" : "Recipient Name") + '</label><input id="qr-pix-name" class="field-input" placeholder="VINCOFER"></div>' +
        '  <div><label class="field-label">' + (pt ? "Cidade" : "City") + '</label><input id="qr-pix-city" class="field-input" value="SAO PAULO"></div>' +
        '  <div><label class="field-label">' + (pt ? "Valor (R$, opcional)" : "Amount (optional)") + '</label><input id="qr-pix-val" type="number" step="0.01" class="field-input" placeholder="50.00"></div>' +
        "</div>";
    } else if (mode === "wifi") {
      fieldsHtml =
        '<div class="option-grid">' +
        '  <div><label class="field-label">' + (pt ? "Nome da rede (SSID)" : "Wi-Fi Network Name (SSID)") + '</label><input id="qr-wifi-ssid" class="field-input" placeholder="MyWiFi"></div>' +
        '  <div><label class="field-label">' + (pt ? "Senha do Wi-Fi" : "Wi-Fi Password") + '</label><input id="qr-wifi-pass" class="field-input" placeholder="••••••••"></div>' +
        '  <div><label class="field-label">' + (pt ? "Segurança" : "Security") + '</label><select id="qr-wifi-enc" class="field-select"><option value="WPA">WPA/WPA2/WPA3</option><option value="WEP">WEP</option><option value="nopass">Open</option></select></div>' +
        "</div>";
    } else if (mode === "whatsapp") {
      fieldsHtml =
        '<div class="option-grid">' +
        '  <div><label class="field-label">' + (pt ? "Número com DDD (ex: 5511999999999)" : "Phone with country code") + '</label><input id="qr-wa-num" class="field-input" placeholder="5511999999999"></div>' +
        '  <div><label class="field-label">' + (pt ? "Mensagem automática (opcional)" : "Pre-filled message") + '</label><input id="qr-wa-msg" class="field-input" placeholder="' + (pt ? "Olá! Vim pelo site." : "Hi! I found you online.") + '"></div>' +
        "</div>";
    } else {
      fieldsHtml =
        '<div><label class="field-label">' + (pt ? "Link (URL) ou texto para o QR Code" : "URL or text for the QR Code") + '</label>' +
        '<input id="qr-url-in" class="field-input" value="https://vincofer.com" placeholder="https://..."></div>';
    }

    root.innerHTML =
      '<div class="option-panel">' + fieldsHtml +
      '  <div class="option-grid" style="margin-top:14px">' +
      '    <div><label class="field-label">' + (pt ? "Cor do QR Code" : "QR Color") + '</label><input id="qr-fg" type="color" value="#0f172a" class="field-input" style="height:44px;padding:4px"></div>' +
      '    <div><label class="field-label">' + (pt ? "Cor de fundo" : "Background") + '</label><input id="qr-bg" type="color" value="#ffffff" class="field-input" style="height:44px;padding:4px"></div>' +
      '    <div><label class="field-label">' + (pt ? "Logo no centro (opcional)" : "Center logo (optional)") + '</label>' +
      '      <div class="qr-logo-row">' +
      '        <input id="qr-logo-in" type="file" accept="image/*" style="display:none">' +
      '        <button id="qr-logo-btn" type="button" class="btn btn-sm btn-outline">' + (pt ? "Enviar logo" : "Upload logo") + '</button>' +
      '        <button id="qr-logo-clr" type="button" class="btn-ghost-danger" style="display:none">' + (pt ? "Remover" : "Remove") + '</button>' +
      '      </div></div>' +
      "  </div>" +
      "</div>" +
      '<div class="tool-result-box">' +
      '  <div id="qr-stage" class="qr-preview-box"></div>' +
      (mode === "pix" ? '<div style="margin-bottom:12px"><input id="qr-pix-copia" class="field-input" readonly style="font-size:12px;text-align:center"></div>' : "") +
      '  <div class="result-actions" style="margin-top:8px">' +
      '    <button id="qr-dl-png" type="button" class="btn btn-' + color + '">⬇ ' + (pt ? "Baixar QR (PNG)" : "Download PNG") + "</button>" +
      (mode === "pix" ? '<button id="qr-copy-pix" type="button" class="btn btn-outline">' + (pt ? "Copiar Pix Copia e Cola" : "Copy Pix Code") + "</button>" : "") +
      "  </div>" +
      "</div>";

    function getPayload() {
      if (mode === "pix") {
        var key = (document.getElementById("qr-pix-key").value || "").trim();
        var cp = document.getElementById("qr-pix-copia");
        if (!key) {
          if (cp) cp.value = "";
          return "";
        }
        var name = document.getElementById("qr-pix-name").value;
        var city = document.getElementById("qr-pix-city").value;
        var val = document.getElementById("qr-pix-val").value;
        var p = buildPixPayload(key, name, city, val);
        if (cp) cp.value = p;
        return p;
      }
      if (mode === "wifi") {
        var ssid = (document.getElementById("qr-wifi-ssid").value || "").trim();
        if (!ssid) return "";
        var pass = document.getElementById("qr-wifi-pass").value || "";
        var enc = document.getElementById("qr-wifi-enc").value;
        return "WIFI:T:" + enc + ";S:" + escapeWifi(ssid) + ";P:" + escapeWifi(pass) + ";;";
      }
      if (mode === "whatsapp") {
        var num = (document.getElementById("qr-wa-num").value || "").replace(/\D/g, "");
        if (!num) return "";
        var msg = encodeURIComponent(document.getElementById("qr-wa-msg").value || "");
        return "https://wa.me/" + num + (msg ? "?text=" + msg : "");
      }
      return (document.getElementById("qr-url-in").value || "").trim();
    }

    function drawQr() {
      var stage = document.getElementById("qr-stage");
      var dlBtn = document.getElementById("qr-dl-png");
      var cpBtn = document.getElementById("qr-copy-pix");
      var payload = getPayload();
      stage.innerHTML = "";
      if (!payload) {
        var hint = mode === "pix"
          ? (pt ? "Digite sua chave Pix acima para gerar o QR Code." : "Enter your Pix key above to generate the QR Code.")
          : (mode === "whatsapp"
            ? (pt ? "Digite o número com DDD acima para gerar." : "Enter the phone number above to generate.")
            : (mode === "wifi"
              ? (pt ? "Digite o nome da rede Wi-Fi acima para gerar." : "Enter the Wi-Fi network name above to generate.")
              : (pt ? "Digite um link ou texto acima." : "Enter a URL or text above.")));
        stage.innerHTML = '<div style="padding:28px 18px;max-width:240px;font-size:13.5px;color:#64748b;text-align:center">' + esc(hint) + '</div>';
        if (dlBtn) dlBtn.disabled = true;
        if (cpBtn) cpBtn.disabled = true;
        return;
      }
      if (dlBtn) dlBtn.disabled = false;
      if (cpBtn) cpBtn.disabled = false;
      new window.QRCode(stage, {
        text: payload,
        width: 240,
        height: 240,
        colorDark: document.getElementById("qr-fg").value,
        colorLight: document.getElementById("qr-bg").value,
        correctLevel: window.QRCode.CorrectLevel.H
      });
      if (window._vfQrLogoImg) {
        setTimeout(function () {
          var cv = stage.querySelector("canvas");
          if (!cv) return;
          var ctx = cv.getContext("2d");
          var boxSize = Math.round(cv.width * 0.24);
          var pad = 5;
          var bx = (cv.width - boxSize) / 2;
          var by = (cv.height - boxSize) / 2;
          ctx.fillStyle = document.getElementById("qr-bg").value || "#ffffff";
          ctx.fillRect(bx - pad, by - pad, boxSize + pad * 2, boxSize + pad * 2);
          ctx.drawImage(window._vfQrLogoImg, bx, by, boxSize, boxSize);
        }, 40);
      }
    }

    window._vfQrLogoImg = null;
    var logoIn = document.getElementById("qr-logo-in");
    var logoBtn = document.getElementById("qr-logo-btn");
    var logoClr = document.getElementById("qr-logo-clr");
    if (logoBtn && logoIn) {
      logoBtn.onclick = function () { logoIn.click(); };
      logoIn.onchange = function () {
        if (!logoIn.files || !logoIn.files[0]) return;
        var lUrl = URL.createObjectURL(logoIn.files[0]);
        var im = new Image();
        im.onload = function () {
          window._vfQrLogoImg = im;
          if (logoClr) logoClr.style.display = "inline-block";
          drawQr();
        };
        im.src = lUrl;
      };
      if (logoClr) {
        logoClr.onclick = function () {
          window._vfQrLogoImg = null;
          logoIn.value = "";
          logoClr.style.display = "none";
          drawQr();
        };
      }
    }
    root.querySelectorAll("input,select").forEach(function (el) {
      if (el.id !== "qr-pix-copia" && el.id !== "qr-logo-in") el.addEventListener("input", drawQr);
    });
    document.getElementById("qr-dl-png").onclick = function () {
      var cv = document.querySelector("#qr-stage canvas");
      if (!cv) return;
      var a = document.createElement("a");
      a.download = "vincofer-qr-" + mode + ".png";
      a.href = cv.toDataURL("image/png");
      a.click();
      _vt("process_success", { tool: "qr-tool:" + mode, format: "png" });
      _vt("file_download", { tool: "qr-tool:" + mode, format: "png" });
    };
    var cpBtn = document.getElementById("qr-copy-pix");
    if (cpBtn) cpBtn.onclick = function () {
      copyText(document.getElementById("qr-pix-copia").value, cpBtn, pt ? "Copiado! ✓" : "Copied! ✓");
    };
    drawQr();
  }

  // ========================================================================
  // 3. DESIGN & PRINT TOOLS (HEX/RGB/CMYK + Print Bleed/DPI + Aspect Ratio)
  // ========================================================================
  function hexToRgb(hex) {
    hex = hex.replace("#", "");
    if (hex.length === 3) hex = hex.split("").map(function (c) { return c + c; }).join("");
    var num = parseInt(hex, 16);
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }
  function rgbToCmyk(r, g, b) {
    var rr = r / 255, gg = g / 255, bb = b / 255;
    var k = 1 - Math.max(rr, gg, bb);
    if (k === 1) return { c: 0, m: 0, y: 0, k: 100 };
    return {
      c: Math.round(((1 - rr - k) / (1 - k)) * 100),
      m: Math.round(((1 - gg - k) / (1 - k)) * 100),
      y: Math.round(((1 - bb - k) / (1 - k)) * 100),
      k: Math.round(k * 100)
    };
  }
  function rgbToHex(r, g, b) {
    return "#" + [r, g, b].map(function (x) {
      return Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0");
    }).join("").toUpperCase();
  }

  function initDesignTool(root, locale, color, preset) {
    var pt = locale === "pt";
    var mode = preset.mode || "color";

    if (mode === "print-dpi") {
      root.innerHTML =
        '<div class="option-panel"><div class="option-grid">' +
        '  <div><label class="field-label">' + (pt ? "Largura final (cm)" : "Final width (cm)") + '</label><input id="pr-w" type="number" step="0.1" value="10" class="field-input"></div>' +
        '  <div><label class="field-label">' + (pt ? "Altura final (cm)" : "Final height (cm)") + '</label><input id="pr-h" type="number" step="0.1" value="15" class="field-input"></div>' +
        '  <div><label class="field-label">' + (pt ? "Resolução (DPI)" : "Resolution (DPI)") + '</label><select id="pr-dpi" class="field-select"><option value="300">300 DPI (' + (pt ? "Gráfica / Padrão" : "Print Standard") + ')</option><option value="150">150 DPI (' + (pt ? "Banner / Grande formato" : "Large Banner") + ')</option><option value="72">72 DPI (' + (pt ? "Tela / Web" : "Screen / Web") + ')</option></select></div>' +
        '  <div><label class="field-label">' + (pt ? "Sangria (mm por lado)" : "Bleed (mm per side)") + '</label><input id="pr-bleed" type="number" step="0.5" value="3" class="field-input"></div>' +
        "</div></div>" +
        '<div class="stat-grid" id="pr-stats"></div>';

      function calcPrint() {
        var wCm = parseFloat(document.getElementById("pr-w").value) || 0;
        var hCm = parseFloat(document.getElementById("pr-h").value) || 0;
        var dpi = parseInt(document.getElementById("pr-dpi").value, 10) || 300;
        var bleedCm = (parseFloat(document.getElementById("pr-bleed").value) || 0) / 10;
        var tw = wCm + bleedCm * 2, th = hCm + bleedCm * 2;
        var pxW = Math.round((tw / 2.54) * dpi);
        var pxH = Math.round((th / 2.54) * dpi);
        document.getElementById("pr-stats").innerHTML =
          '<div class="stat-card"><span class="stat-val">' + pxW + ' × ' + pxH + '</span><span class="stat-lbl">' + (pt ? "Pixels c/ sangria" : "Pixels with bleed") + '</span></div>' +
          '<div class="stat-card"><span class="stat-val">' + tw.toFixed(1) + ' × ' + th.toFixed(1) + ' cm</span><span class="stat-lbl">' + (pt ? "Tamanho bruto (cm)" : "Gross size (cm)") + '</span></div>' +
          '<div class="stat-card"><span class="stat-val">' + dpi + '</span><span class="stat-lbl">DPI</span></div>';
      }
      root.querySelectorAll("input,select").forEach(function (el) { el.addEventListener("input", calcPrint); });
      calcPrint();
      return;
    }

    // Color Converter + Palette Generator
    root.innerHTML =
      '<div class="option-panel">' +
      '  <div id="col-swatch" class="color-swatch-lg" style="background:#4f46e5"></div>' +
      '  <div class="option-grid">' +
      '    <div><label class="field-label">' + (pt ? "Seletor de cor" : "Color Picker") + '</label><input id="col-pick" type="color" value="#4f46e5" class="field-input" style="height:46px;padding:4px"></div>' +
      '    <div><label class="field-label">HEX</label><input id="col-hex" class="field-input" value="#4F46E5"></div>' +
      '    <div><label class="field-label">RGB (' + (pt ? "ex: 79, 70, 229" : "e.g. 79, 70, 229") + ')</label><input id="col-rgb" class="field-input" placeholder="79, 70, 229"></div>' +
      '    <div><label class="field-label">CMYK (' + (pt ? "ex: 66, 69, 0, 10" : "e.g. 66, 69, 0, 10") + ')</label><input id="col-cmyk" class="field-input" placeholder="66, 69, 0, 10"></div>' +
      "  </div>" +
      '  <p style="font-size:13px;font-weight:700;margin:18px 0 6px">' + (pt ? "Paleta harmônica (clique para copiar):" : "Harmonic palette (click to copy):") + "</p>" +
      '  <div id="pal-row" class="palette-row"></div>' +
      '  <div class="info-note" style="margin-top:16px;margin-bottom:0">ℹ️ ' + (pt ? "Estimativa matemática: a conversão RGB → CMYK não substitui perfil de cor ICC em trabalhos gráficos que exigem fidelidade exata de impressão." : "Mathematical estimate: RGB → CMYK conversion does not replace calibrated ICC profiles for color-critical print jobs.") + '</div>' +
      "</div>";

    function updateColor(hex) {
      if (!/^#[0-9A-Fa-f]{6}$/.test(hex)) return;
      var rgb = hexToRgb(hex);
      var cmyk = rgbToCmyk(rgb.r, rgb.g, rgb.b);
      document.getElementById("col-swatch").style.background = hex;
      document.getElementById("col-pick").value = hex.toLowerCase();
      document.getElementById("col-hex").value = hex.toUpperCase();
      document.getElementById("col-rgb").value = "rgb(" + rgb.r + ", " + rgb.g + ", " + rgb.b + ")";
      document.getElementById("col-cmyk").value = "C" + cmyk.c + "% M" + cmyk.m + "% Y" + cmyk.y + "% K" + cmyk.k + "%";

      var shades = [0.45, 0.72, 1.0, 1.25, 1.5].map(function (f) {
        return f <= 1
          ? rgbToHex(rgb.r + (255 - rgb.r) * (1 - f), rgb.g + (255 - rgb.g) * (1 - f), rgb.b + (255 - rgb.b) * (1 - f))
          : rgbToHex(rgb.r / f, rgb.g / f, rgb.b / f);
      });
      var pal = document.getElementById("pal-row");
      pal.innerHTML = shades.map(function (sh) {
        return '<div class="palette-chip" data-hex="' + sh + '"><div class="palette-chip-color" style="background:' + sh + '"></div><div class="palette-chip-code">' + sh + '</div></div>';
      }).join("");
      pal.querySelectorAll(".palette-chip").forEach(function (ch) {
        ch.onclick = function () {
          var code = ch.getAttribute("data-hex");
          var lbl = ch.querySelector(".palette-chip-code");
          copyText(code, lbl, pt ? "Copiado!" : "Copied!");
        };
      });
    }
    document.getElementById("col-pick").oninput = function (e) { updateColor(e.target.value); };
    document.getElementById("col-hex").oninput = function (e) {
      var v = e.target.value.trim();
      if (v[0] !== "#") v = "#" + v;
      updateColor(v);
    };
    document.getElementById("col-rgb").addEventListener("change", function (e) {
      var m = e.target.value.match(/(\d{1,3})\D+(\d{1,3})\D+(\d{1,3})/);
      if (!m) return;
      updateColor(rgbToHex(Number(m[1]), Number(m[2]), Number(m[3])));
    });
    document.getElementById("col-cmyk").addEventListener("change", function (e) {
      var m = e.target.value.match(/(\d{1,3})\D+(\d{1,3})\D+(\d{1,3})\D+(\d{1,3})/);
      if (!m) return;
      var c = Math.min(100, Number(m[1])) / 100;
      var mg = Math.min(100, Number(m[2])) / 100;
      var y = Math.min(100, Number(m[3])) / 100;
      var k = Math.min(100, Number(m[4])) / 100;
      var r = Math.round(255 * (1 - c) * (1 - k));
      var g = Math.round(255 * (1 - mg) * (1 - k));
      var b = Math.round(255 * (1 - y) * (1 - k));
      updateColor(rgbToHex(r, g, b));
    });
    updateColor("#4F46E5");
  }

  // ========================================================================
  // 4. TEXT & PRODUCTIVITY (Word Counter + Password Generator)
  // ========================================================================
  function initUtilityTool(root, locale, color, preset) {
    var pt = locale === "pt";
    var mode = preset.mode || "word-counter";

    if (mode === "password") {
      root.innerHTML =
        '<div class="option-panel">' +
        '  <div id="pw-out" class="pw-output">...</div>' +
        '  <div class="option-grid">' +
        '    <div><label class="field-label">' + (pt ? "Tamanho" : "Length") + ' (<span id="pw-len-v">16</span>)</label><input id="pw-len" type="range" min="8" max="64" value="16" style="width:100%"></div>' +
        '    <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center">' +
        '      <label><input id="pw-up" type="checkbox" checked> ABC</label>' +
        '      <label><input id="pw-lo" type="checkbox" checked> abc</label>' +
        '      <label><input id="pw-num" type="checkbox" checked> 123</label>' +
        '      <label><input id="pw-sym" type="checkbox" checked> !@#</label>' +
        "    </div>" +
        "  </div>" +
        '  <div class="action-footer" style="margin-top:16px;padding-top:16px">' +
        '    <button id="pw-gen" type="button" class="btn btn-' + color + '">↻ ' + (pt ? "Gerar Nova Senha" : "Generate Password") + "</button>" +
        '    <button id="pw-copy" type="button" class="btn btn-outline">' + (pt ? "Copiar Senha" : "Copy Password") + "</button>" +
        "  </div>" +
        "</div>";

      function randIndex(max) {
        var limit = Math.floor(0x100000000 / max) * max;
        var buf = new Uint32Array(1);
        do {
          crypto.getRandomValues(buf);
        } while (buf[0] >= limit);
        return buf[0] % max;
      }
      function genPw() {
        var len = parseInt(document.getElementById("pw-len").value, 10);
        document.getElementById("pw-len-v").textContent = len;
        var sets = [];
        if (document.getElementById("pw-up").checked) sets.push("ABCDEFGHJKLMNPQRSTUVWXYZ");
        if (document.getElementById("pw-lo").checked) sets.push("abcdefghijkmnopqrstuvwxyz");
        if (document.getElementById("pw-num").checked) sets.push("23456789");
        if (document.getElementById("pw-sym").checked) sets.push("!@#$%^&*()-_=+[]{}");
        if (!sets.length) sets.push("abcdefghijklmnopqrstuvwxyz");
        var allChars = sets.join("");
        var picked = [];
        for (var s = 0; s < sets.length && picked.length < len; s++) {
          picked.push(sets[s][randIndex(sets[s].length)]);
        }
        while (picked.length < len) {
          picked.push(allChars[randIndex(allChars.length)]);
        }
        // Fisher-Yates shuffle without modulo bias
        for (var i = picked.length - 1; i > 0; i--) {
          var j = randIndex(i + 1);
          var tmp = picked[i]; picked[i] = picked[j]; picked[j] = tmp;
        }
        document.getElementById("pw-out").textContent = picked.join("");
      }
      document.getElementById("pw-gen").onclick = genPw;
      document.getElementById("pw-len").oninput = genPw;
      ["pw-up", "pw-lo", "pw-num", "pw-sym"].forEach(function (id) { document.getElementById(id).onchange = genPw; });
      document.getElementById("pw-copy").onclick = function () {
        _vt("process_success", { tool: "password-generator", action: "copy" });
        copyText(document.getElementById("pw-out").textContent, document.getElementById("pw-copy"), pt ? "Copiada! ✓" : "Copied! ✓");
      };
      genPw();
      return;
    }

    // Word Counter + Case Converter
    root.innerHTML =
      '<div class="stat-grid">' +
      '  <div class="stat-card"><span id="wc-words" class="stat-val">0</span><span class="stat-lbl">' + (pt ? "Palavras" : "Words") + "</span></div>" +
      '  <div class="stat-card"><span id="wc-chars" class="stat-val">0</span><span class="stat-lbl">' + (pt ? "Caracteres" : "Characters") + "</span></div>" +
      '  <div class="stat-card"><span id="wc-lines" class="stat-val">0</span><span class="stat-lbl">' + (pt ? "Linhas" : "Lines") + "</span></div>" +
      '  <div class="stat-card"><span id="wc-time" class="stat-val">0m</span><span class="stat-lbl">' + (pt ? "Leitura" : "Read Time") + "</span></div>" +
      "</div>" +
      '<textarea id="wc-in" class="field-textarea" placeholder="' + (pt ? "Cole ou digite seu texto aqui..." : "Paste or type your text here...") + '"></textarea>' +
      '<div class="toolbar-group" style="margin-top:12px">' +
      '  <button id="wc-up" type="button" class="btn btn-sm btn-outline">' + (pt ? "MAIÚSCULAS" : "UPPERCASE") + "</button>" +
      '  <button id="wc-lo" type="button" class="btn btn-sm btn-outline">' + (pt ? "minúsculas" : "lowercase") + "</button>" +
      '  <button id="wc-title" type="button" class="btn btn-sm btn-outline">' + (pt ? "Primeiras Maiúsculas" : "Title Case") + "</button>" +
      '  <button id="wc-sent" type="button" class="btn btn-sm btn-outline">' + (pt ? "Frase normal" : "Sentence case") + "</button>" +
      '  <button id="wc-copy" type="button" class="btn btn-sm btn-' + color + '">' + (pt ? "Copiar Texto" : "Copy Text") + "</button>" +
      '  <button id="wc-clr" type="button" class="btn-ghost-danger">' + (pt ? "Limpar" : "Clear") + "</button>" +
      "</div>";

    var ta = document.getElementById("wc-in");
    function updateStats() {
      var val = ta.value;
      var words = val.trim() ? val.trim().split(/\s+/).length : 0;
      document.getElementById("wc-words").textContent = words;
      document.getElementById("wc-chars").textContent = val.length;
      document.getElementById("wc-lines").textContent = val ? val.split(/\n/).length : 0;
      document.getElementById("wc-time").textContent = Math.max(words ? 1 : 0, Math.ceil(words / 200)) + "m";
    }
    ta.oninput = updateStats;
    document.getElementById("wc-up").onclick = function () { ta.value = ta.value.toUpperCase(); updateStats(); };
    document.getElementById("wc-lo").onclick = function () { ta.value = ta.value.toLowerCase(); updateStats(); };
    document.getElementById("wc-title").onclick = function () {
      ta.value = ta.value.toLowerCase().replace(/(^|\s|[-/(\[])(\S)/g, function (m, p1, p2) { return p1 + p2.toUpperCase(); });
      updateStats();
    };
    document.getElementById("wc-sent").onclick = function () {
      ta.value = ta.value.toLowerCase().replace(/(^\s*|[.!?]\s+)(\S)/g, function (m, p1, p2) { return p1 + p2.toUpperCase(); });
      updateStats();
    };
    document.getElementById("wc-clr").onclick = function () { ta.value = ""; updateStats(); };
    document.getElementById("wc-copy").onclick = function () {
      copyText(ta.value, document.getElementById("wc-copy"), pt ? "Copiado! ✓" : "Copied! ✓");
    };
  }

  // ========================================================================
  // 5. CALCULATORS (Percentage & Compound Interest)
  // ========================================================================
  function initCalculator(root, locale, color, preset) {
    var pt = locale === "pt";
    var mode = preset.mode || "percentage";

    if (mode === "compound") {
      root.innerHTML =
        '<div class="option-panel"><div class="option-grid">' +
        '  <div><label class="field-label">' + (pt ? "Valor inicial" : "Initial amount") + '</label><input id="ci-init" type="number" value="1000" class="field-input"></div>' +
        '  <div><label class="field-label">' + (pt ? "Aporte mensal" : "Monthly contribution") + '</label><input id="ci-mo" type="number" value="300" class="field-input"></div>' +
        '  <div><label class="field-label">' + (pt ? "Taxa mensal (%)" : "Monthly rate (%)") + '</label><input id="ci-rate" type="number" step="0.05" value="0.9" class="field-input"></div>' +
        '  <div><label class="field-label">' + (pt ? "Prazo (meses)" : "Period (months)") + '</label><input id="ci-n" type="number" value="24" class="field-input"></div>' +
        "</div></div>" +
        '<div class="stat-grid" id="ci-stats"></div>';

      function calcCi() {
        var P = parseFloat(document.getElementById("ci-init").value) || 0;
        var M = parseFloat(document.getElementById("ci-mo").value) || 0;
        var r = (parseFloat(document.getElementById("ci-rate").value) || 0) / 100;
        var n = parseInt(document.getElementById("ci-n").value, 10) || 0;
        var total = P;
        for (var i = 0; i < n; i++) total = total * (1 + r) + M;
        var invested = P + M * n;
        var profit = total - invested;
        var sym = pt ? "R$ " : "$";
        var fmt = function (v) { return sym + v.toLocaleString(pt ? "pt-BR" : "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
        document.getElementById("ci-stats").innerHTML =
          '<div class="stat-card"><span class="stat-val" style="color:#059669">' + fmt(total) + '</span><span class="stat-lbl">' + (pt ? "Total Final" : "Final Total") + '</span></div>' +
          '<div class="stat-card"><span class="stat-val">' + fmt(invested) + '</span><span class="stat-lbl">' + (pt ? "Total Investido" : "Total Contributed") + '</span></div>' +
          '<div class="stat-card"><span class="stat-val" style="color:#4f46e5">' + fmt(profit) + '</span><span class="stat-lbl">' + (pt ? "Juros Acumulados" : "Total Interest") + '</span></div>';
      }
      root.querySelectorAll("input").forEach(function (el) { el.addEventListener("input", calcCi); });
      calcCi();
      return;
    }

    // Percentage calculator
    root.innerHTML =
      '<div class="option-panel">' +
      '  <p style="font-weight:700;margin:0 0 10px">' + (pt ? "Quanto é X% de Y?" : "What is X% of Y?") + "</p>" +
      '  <div class="option-grid">' +
      '    <div><input id="p1-x" type="number" value="15" class="field-input" placeholder="%"></div>' +
      '    <div><input id="p1-y" type="number" value="250" class="field-input" placeholder="Value"></div>' +
      '    <div class="stat-card" style="margin:0;padding:10px"><span id="p1-res" class="stat-val">37.5</span></div>' +
      "  </div>" +
      '  <p style="font-weight:700;margin:20px 0 10px">' + (pt ? "Variação percentual (de X para Y)" : "Percentage change (from X to Y)") + "</p>" +
      '  <div class="option-grid">' +
      '    <div><input id="p2-x" type="number" value="100" class="field-input" placeholder="From"></div>' +
      '    <div><input id="p2-y" type="number" value="125" class="field-input" placeholder="To"></div>' +
      '    <div class="stat-card" style="margin:0;padding:10px"><span id="p2-res" class="stat-val">+25%</span></div>' +
      "  </div>" +
      "</div>";

    function calcPct() {
      var x1 = parseFloat(document.getElementById("p1-x").value) || 0;
      var y1 = parseFloat(document.getElementById("p1-y").value) || 0;
      document.getElementById("p1-res").textContent = ((x1 / 100) * y1).toLocaleString(pt ? "pt-BR" : "en-US", { maximumFractionDigits: 4 });
      var x2 = parseFloat(document.getElementById("p2-x").value) || 0;
      var y2 = parseFloat(document.getElementById("p2-y").value) || 0;
      var diff = x2 !== 0 ? ((y2 - x2) / Math.abs(x2)) * 100 : 0;
      document.getElementById("p2-res").textContent = (diff > 0 ? "+" : "") + diff.toFixed(2) + "%";
    }
    root.querySelectorAll("input").forEach(function (el) { el.addEventListener("input", calcPct); });
    calcPct();
  }

  // Bootstrap
  window.addEventListener("DOMContentLoaded", function () {
    var root = document.getElementById("extra-workspace");
    if (!root) return;
    var engine = root.getAttribute("data-engine");
    var locale = root.getAttribute("data-locale") === "pt" ? "pt" : "en";
    var color = root.getAttribute("data-color") || "indigo";
    var preset = {};
    try { preset = JSON.parse(root.getAttribute("data-preset") || "{}"); } catch (e) {}
    _vt("tool_open", { tool: engine + (preset.mode ? ":" + preset.mode : ""), locale: locale });

    if (engine === "image-tool") initImageTool(root, locale, color, preset);
    else if (engine === "qr-tool") initQrTool(root, locale, color, preset);
    else if (engine === "design-tool") initDesignTool(root, locale, color, preset);
    else if (engine === "utility-tool") initUtilityTool(root, locale, color, preset);
    else if (engine === "calc-tool") initCalculator(root, locale, color, preset);
  });
})();
