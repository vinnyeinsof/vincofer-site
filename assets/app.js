/* ==========================================================================
   VINCOFER TOOLS — ALL 6 CLIENT-SIDE PDF ENGINES (100% LOCAL IN BROWSER)
   1. merge-organize  (Merge, Organize, Rotate, Delete with live thumbnails)
   2. split           (Extract selected pages, Split all to ZIP, Split ranges)
   3. compress        (Light/Balanced/Strong + Auto-Fit Target KB: 2MB/500KB/6MB)
   4. image-to-pdf    (JPG, PNG, WebP, iPhone HEIC + ID Front/Back 2-on-1 page)
   5. pdf-to-image    (Export pages to JPG/PNG with single download or ZIP)
   6. sign-watermark  (Draw/Type signature with click placement + Watermark)
   ========================================================================== */
(function () {
  "use strict";

  // Configure PDF.js worker cleanly from CDN
  function _vt(ev, p) { try { if (window.vfTrack) window.vfTrack(ev, Object.assign({ tool: window.__vfTool || "pdf" }, p || {})); } catch (e) {} }

  function ensurePdfJsWorker() {
    if (window.pdfjsLib && !window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    }
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function triggerDownload(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    _vt("file_download", { format: (filename.split(".").pop() || "file").toLowerCase() });
    setTimeout(function () {
      document.body.removeChild(a);
    }, 100);
    return url;
  }

  function parseRanges(text, maxPage) {
    var groups = [];
    var parts = text.split(",");
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].trim();
      if (!p) continue;
      if (p.indexOf("-") !== -1) {
        var bounds = p.split("-");
        var start = parseInt(bounds[0], 10);
        var end = parseInt(bounds[1], 10);
        if (!isNaN(start) && !isNaN(end)) {
          start = Math.max(1, Math.min(maxPage, start));
          end = Math.max(1, Math.min(maxPage, end));
          var arr = [];
          if (start <= end) {
            for (var k = start; k <= end; k++) arr.push(k - 1);
          } else {
            for (var k2 = start; k2 >= end; k2--) arr.push(k2 - 1);
          }
          if (arr.length) groups.push(arr);
        }
      } else {
        var single = parseInt(p, 10);
        if (!isNaN(single) && single >= 1 && single <= maxPage) {
          groups.push([single - 1]);
        }
      }
    }
    return groups;
  }

  async function renderPdfThumbnails(bytes, scale) {
    ensurePdfJsWorker();
    var pdf = await window.pdfjsLib.getDocument({ data: bytes.slice() }).promise;
    var thumbs = [];
    for (var i = 1; i <= pdf.numPages; i++) {
      var page = await pdf.getPage(i);
      var vp = page.getViewport({ scale: scale || 0.35 });
      var canvas = document.createElement("canvas");
      canvas.width = vp.width;
      canvas.height = vp.height;
      var ctx = canvas.getContext("2d");
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      thumbs.push(canvas.toDataURL("image/jpeg", 0.72));
    }
    return thumbs;
  }

  // Localized UI Strings
  var TXT = {
    en: {
      selectPdf: "Select PDF file(s)",
      selectOnePdf: "Select PDF file",
      selectImages: "Select Image file(s)",
      dropHintPdf: "or drag and drop PDFs here — 100% local, zero upload",
      dropHintImg: "JPG, PNG, WebP or iPhone HEIC — 100% local, zero upload",
      loading: "Reading file locally in your browser...",
      addMorePdfs: "+ Add more PDFs",
      addMoreImgs: "+ Add more images",
      rotateAll: "Rotate all 90°",
      clearAll: "Start over",
      pagesReady: function (n) { return n + (n === 1 ? " page ready" : " pages ready"); },
      imgsReady: function (n) { return n + (n === 1 ? " image ready" : " images ready"); },
      processing: "Processing locally...",
      doneTitle: "Your file is ready!",
      downloadBtn: "Download File",
      anotherBtn: "Process another file",
      errPdf: "Could not read this PDF. Please verify it is valid and not password-protected.",
      errImg: "Could not process one of the images. Try JPG, PNG, WebP, or HEIC.",
      mergeBtn: "Save Final PDF",
      splitModeExtract: "Extract Selected Pages",
      splitModeExtractDesc: "Combine only clicked pages into 1 new PDF",
      splitModeAll: "Split Every Page (ZIP)",
      splitModeAllDesc: "Save each page as its own separate PDF file",
      splitModeRange: "Split by Custom Ranges",
      splitModeRangeDesc: "e.g. 1-3, 4-6 creates separate PDFs in ZIP",
      rangeLabel: "Page ranges (example: 1-2, 3-5, 6)",
      splitBtn: "Split PDF Now",
      selectAll: "Select all",
      deselectAll: "Clear selection",
      compLight: "Light Compression",
      compLightDesc: "Best visual quality, mild reduction",
      compMed: "Balanced (Recommended)",
      compMedDesc: "Sharp readable text & solid size drop",
      compStrong: "Strong Compression",
      compStrongDesc: "Smallest possible file size",
      compTarget: "Target Max Size (KB)",
      compTargetDesc: "Auto-adjust quality to fit under limit",
      targetKbLabel: "Maximum target size in KB (2000 KB ≈ 2 MB)",
      compressBtn: "Compress PDF Now",
      savedLabel: function (pct) { return pct > 0 ? ("Reduced by " + pct + "%") : "Already compact!"; },
      imgPageSize: "Page size",
      imgLayout: "Page layout",
      imgLayoutSingle: "1 photo per page",
      imgLayoutTwoUp: "2 photos on 1 page (ID Front & Back)",
      imgConvertBtn: "Create PDF Now",
      pdfImgQualStd: "Standard (Fast & light)",
      pdfImgQualHigh: "High Resolution (Sharp text)",
      convertImgsBtn: "Convert Pages to Images",
      downloadZipBtn: "Download All as ZIP",
      downloadOne: "Download",
      sigDrawTab: "Draw Signature",
      sigTypeTab: "Type Signature",
      sigUploadTab: "Upload Image",
      sigClear: "Clear",
      sigPlaceholder: "Type your full name...",
      sigPageLabel: "Page to sign",
      sigSizeLabel: "Signature size",
      sigClickHint: "Click anywhere on the page preview below to place your signature:",
      sigSaveBtn: "Download Signed PDF",
      wmTextLabel: "Watermark text",
      wmDefault: "CONFIDENTIAL",
      wmColorLabel: "Color",
      wmOpacityLabel: "Opacity",
      wmSizeLabel: "Font size",
      wmApplyBtn: "Apply Watermark & Download",
      targetMissed: function (actual, target) { return "Heads up: minimum size reached is " + actual + ", still above your " + target + " target. Try splitting the PDF into fewer pages."; },
      compressRasterNote: "Note: Local compression optimizes pages as images inside the PDF. Scanned documents shrink dramatically, while selectable text and cryptographic digital signatures are flattened.",
      signVisualNote: "Visual signature: places your drawn or typed signature image on the page (not a cryptographic digital certificate).",
      errEmptySig: "Please draw or type your signature before downloading.",
      fitImageOpt: "Fit to Image Size",
      pageWord: "Page",
      pagesWord: "pages",
      pageCountWord: function (n) { return n + (n === 1 ? " page" : " pages"); },
      imgsReadyTitle: function (n) { return n + " images ready"; },
      inkBlack: "Black Ink", inkBlue: "Blue Ink",
      colGray: "Gray", colRed: "Red", colBlue: "Blue", colBlack: "Black",
      loadingHeic: "Converting iPhone HEIC photo locally..."
    },
    pt: {
      selectPdf: "Selecionar arquivo(s) PDF",
      selectOnePdf: "Selecionar arquivo PDF",
      selectImages: "Selecionar Imagem(ns)",
      dropHintPdf: "ou arraste e solte os PDFs aqui — 100% local, sem envio",
      dropHintImg: "JPG, PNG, WebP ou HEIC do iPhone — 100% local, sem envio",
      loading: "Lendo arquivo localmente no navegador...",
      addMorePdfs: "+ Adicionar mais PDFs",
      addMoreImgs: "+ Adicionar mais fotos",
      rotateAll: "Girar todas 90°",
      clearAll: "Começar de novo",
      pagesReady: function (n) { return n + (n === 1 ? " página pronta" : " páginas prontas"); },
      imgsReady: function (n) { return n + (n === 1 ? " imagem pronta" : " imagens prontas"); },
      processing: "Processando no seu dispositivo...",
      doneTitle: "Seu arquivo está pronto!",
      downloadBtn: "Baixar Arquivo",
      anotherBtn: "Fazer outro arquivo",
      errPdf: "Não foi possível ler este PDF. Verifique se ele é válido e não tem senha.",
      errImg: "Não foi possível processar uma das imagens. Use JPG, PNG, WebP ou HEIC.",
      mergeBtn: "Gerar PDF Final",
      splitModeExtract: "Extrair Páginas Marcadas",
      splitModeExtractDesc: "Cria 1 novo PDF só com as páginas clicadas",
      splitModeAll: "Separar Todas (ZIP)",
      splitModeAllDesc: "Cada página vira um arquivo PDF separado",
      splitModeRange: "Dividir por Intervalos",
      splitModeRangeDesc: "Ex: 1-3, 4-6 gera PDFs separados em ZIP",
      rangeLabel: "Intervalos de páginas (exemplo: 1-2, 3-5, 6)",
      splitBtn: "Dividir PDF Agora",
      selectAll: "Marcar todas",
      deselectAll: "Desmarcar todas",
      compLight: "Compressão Leve",
      compLightDesc: "Máxima nitidez, redução moderada",
      compMed: "Equilibrada (Recomendado)",
      compMedDesc: "Texto bem legível com ótima redução",
      compStrong: "Compressão Forte",
      compStrongDesc: "Menor tamanho de arquivo possível",
      compTarget: "Meta de Tamanho (KB)",
      compTargetDesc: "Ajusta automaticamente abaixo do limite",
      targetKbLabel: "Tamanho máximo desejado em KB (2000 KB ≈ 2 MB)",
      compressBtn: "Comprimir PDF Agora",
      savedLabel: function (pct) { return pct > 0 ? ("Reduziu " + pct + "% do tamanho") : "Arquivo já estava leve!"; },
      imgPageSize: "Tamanho da folha",
      imgLayout: "Disposição na página",
      imgLayoutSingle: "1 foto por página",
      imgLayoutTwoUp: "2 fotos na mesma folha (RG / CNH Frente e Verso)",
      imgConvertBtn: "Criar PDF Agora",
      pdfImgQualStd: "Padrão (Rápido e leve)",
      pdfImgQualHigh: "Alta Definição (Texto nítido)",
      convertImgsBtn: "Converter Páginas em Imagens",
      downloadZipBtn: "Baixar Todas em ZIP",
      downloadOne: "Baixar",
      sigDrawTab: "Desenhar Assinatura",
      sigTypeTab: "Digitar Assinatura",
      sigUploadTab: "Enviar Imagem",
      sigClear: "Limpar",
      sigPlaceholder: "Digite seu nome completo...",
      sigPageLabel: "Página para assinar",
      sigSizeLabel: "Tamanho da assinatura",
      sigClickHint: "Clique no ponto exato da página abaixo onde deseja colocar sua assinatura:",
      sigSaveBtn: "Baixar PDF Assinado",
      wmTextLabel: "Texto da marca d'água",
      wmDefault: "CÓPIA EXCLUSIVA",
      wmColorLabel: "Cor",
      wmOpacityLabel: "Transparência",
      wmSizeLabel: "Tamanho da fonte",
      wmApplyBtn: "Aplicar Marca d'água e Baixar",
      targetMissed: function (actual, target) { return "Atenção: o menor tamanho atingido foi " + actual + ", ainda acima da meta de " + target + ". Tente dividir o PDF em menos páginas."; },
      compressRasterNote: "Aviso: a compressão local otimiza as páginas como imagens dentro do PDF. Arquivos escaneados diminuem bastante, mas textos selecionáveis e assinaturas digitais com certificado são achatados.",
      signVisualNote: "Assinatura visual: insere a imagem da sua assinatura na página (não é certificado digital criptográfico ICP-Brasil).",
      errEmptySig: "Desenhe ou digite sua assinatura antes de baixar o PDF.",
      fitImageOpt: "Ajustar ao tamanho da imagem",
      pageWord: "Página",
      pagesWord: "páginas",
      pageCountWord: function (n) { return n + (n === 1 ? " página" : " páginas"); },
      imgsReadyTitle: function (n) { return n + " imagens prontas"; },
      inkBlack: "Tinta Preta", inkBlue: "Tinta Azul",
      colGray: "Cinza", colRed: "Vermelho", colBlue: "Azul", colBlack: "Preto",
      loadingHeic: "Convertendo foto HEIC do iPhone localmente..."
    }
  };

  function bindDropzone(el, input, onFiles) {
    el.addEventListener("click", function () { input.click(); });
    el.addEventListener("dragover", function (e) { e.preventDefault(); el.classList.add("dragover"); });
    el.addEventListener("dragleave", function () { el.classList.remove("dragover"); });
    el.addEventListener("drop", function (e) {
      e.preventDefault();
      el.classList.remove("dragover");
      if (e.dataTransfer && e.dataTransfer.files.length) { _vt("file_selected", { file_count: e.dataTransfer.files.length }); onFiles(Array.from(e.dataTransfer.files)); }
    });
    input.addEventListener("change", function () {
      if (input.files && input.files.length) {
        _vt("file_selected", { file_count: input.files.length });
        onFiles(Array.from(input.files));
        input.value = "";
      }
    });
  }

  function renderResultScreen(root, t, color, opts) {
    var savingsHtml = opts.savingsBadge
      ? '<div class="savings-pill">' + escapeHtml(opts.savingsBadge) + "</div>"
      : "";
    if (opts.warningMsg) {
      savingsHtml += '<div class="warning-pill">⚠️ ' + escapeHtml(opts.warningMsg) + "</div>";
    }
    root.innerHTML =
      '<div class="result-screen">' +
      '  <div class="result-check">✓</div>' +
      "  <h2>" + escapeHtml(t.doneTitle) + "</h2>" +
      '  <p class="result-meta">' + escapeHtml(opts.meta) + "</p>" +
      savingsHtml +
      '  <div class="result-actions">' +
      '    <a id="dl-main-btn" class="btn btn-lg btn-' + color + '" href="' + opts.url + '" download="' + escapeHtml(opts.filename) + '">⬇ ' + escapeHtml(t.downloadBtn) + "</a>" +
      '    <button id="reset-main-btn" type="button" class="btn btn-outline">↻ ' + escapeHtml(t.anotherBtn) + "</button>" +
      "  </div>" +
      "</div>";
    _vt("process_success", { format: (opts.filename ? opts.filename.split(".").pop() : "pdf") });
    var dlBtn = document.getElementById("dl-main-btn");
    if (dlBtn) dlBtn.addEventListener("click", function () { _vt("file_download", { format: (opts.filename ? opts.filename.split(".").pop() : "pdf") }); });
    document.getElementById("reset-main-btn").addEventListener("click", function () {
      if (opts.url) URL.revokeObjectURL(opts.url);
      opts.onReset();
    });
  }

  // ==========================================================================
  // ENGINE 1: MERGE / ORGANIZE / ROTATE / DELETE
  // ==========================================================================
  function initMergeOrganize(root, locale, color, preset) {
    var t = TXT[locale];
    var buffers = [];
    var pages = [];
    var errorMsg = "";

    function render() {
      var errHtml = errorMsg ? '<div class="alert-error">' + escapeHtml(errorMsg) + "</div>" : "";
      if (pages.length === 0) {
        root.innerHTML =
          errHtml +
          '<input id="file-in" type="file" accept="application/pdf,.pdf" multiple style="display:none">' +
          '<div id="dz" class="dropzone">' +
          '  <div class="drop-icon icon-' + color + '">📄</div>' +
          '  <button type="button" class="btn btn-lg btn-' + color + '">' + escapeHtml(t.selectPdf) + "</button>" +
          '  <p class="drop-hint">' + escapeHtml(t.dropHintPdf) + "</p>" +
          "</div>";
        bindDropzone(document.getElementById("dz"), document.getElementById("file-in"), loadFiles);
        return;
      }

      var cardsHtml = pages.map(function (p, idx) {
        return (
          '<div class="page-card">' +
          '  <div class="page-thumb-box">' +
          '    <span class="page-num-badge">' + (idx + 1) + "</span>" +
          (p.thumb
            ? '<img src="' + p.thumb + '" style="transform:rotate(' + p.rotation + 'deg)" alt="Page ' + (idx + 1) + '">'
            : "<span>PDF</span>") +
          "  </div>" +
          '  <div class="page-fname" title="' + escapeHtml(p.fileName) + '">' + escapeHtml(p.fileName) + "</div>" +
          '  <div class="page-actions">' +
          '    <div>' +
          '      <button type="button" class="mini-btn" data-act="left" data-i="' + idx + '"' + (idx === 0 ? " disabled" : "") + ">←</button>" +
          '      <button type="button" class="mini-btn" data-act="right" data-i="' + idx + '"' + (idx === pages.length - 1 ? " disabled" : "") + ">→</button>" +
          "    </div>" +
          '    <div>' +
          '      <button type="button" class="mini-btn" data-act="rot" data-i="' + idx + '" title="Rotate 90°">↻</button>' +
          '      <button type="button" class="mini-btn danger" data-act="del" data-i="' + idx + '" title="Delete">✕</button>' +
          "    </div>" +
          "  </div>" +
          "</div>"
        );
      }).join("");

      root.innerHTML =
        errHtml +
        '<input id="file-in" type="file" accept="application/pdf,.pdf" multiple style="display:none">' +
        '<div class="toolbar">' +
        '  <div class="toolbar-group">' +
        '    <button id="add-btn" type="button" class="btn btn-sm btn-dark">' + escapeHtml(t.addMorePdfs) + "</button>" +
        '    <button id="rot-all-btn" type="button" class="btn btn-sm btn-outline">↻ ' + escapeHtml(t.rotateAll) + "</button>" +
        '    <button id="clr-btn" type="button" class="btn-ghost-danger">' + escapeHtml(t.clearAll) + "</button>" +
        "  </div>" +
        '  <strong style="font-size:14px;color:var(--text-muted)">' + escapeHtml(t.pagesReady(pages.length)) + "</strong>" +
        "</div>" +
        '<div class="page-grid">' + cardsHtml + "</div>" +
        '<div class="action-footer">' +
        '  <button id="build-btn" type="button" class="btn btn-lg btn-' + color + '">' + escapeHtml(t.mergeBtn) + "</button>" +
        "</div>";

      var fileIn = document.getElementById("file-in");
      document.getElementById("add-btn").addEventListener("click", function () { fileIn.click(); });
      fileIn.addEventListener("change", function () {
        if (fileIn.files.length) { var pickedPdfs = Array.from(fileIn.files); fileIn.value = ""; loadFiles(pickedPdfs); }
      });
      document.getElementById("rot-all-btn").addEventListener("click", function () {
        pages.forEach(function (p) { p.rotation = (p.rotation + 90) % 360; });
        render();
      });
      document.getElementById("clr-btn").addEventListener("click", function () {
        buffers = []; pages = []; errorMsg = ""; render();
      });
      root.querySelectorAll("[data-act]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var i = parseInt(btn.getAttribute("data-i"), 10);
          var act = btn.getAttribute("data-act");
          if (act === "left" && i > 0) { var tmp = pages[i]; pages[i] = pages[i - 1]; pages[i - 1] = tmp; }
          if (act === "right" && i < pages.length - 1) { var tmp2 = pages[i]; pages[i] = pages[i + 1]; pages[i + 1] = tmp2; }
          if (act === "rot") { pages[i].rotation = (pages[i].rotation + 90) % 360; }
          if (act === "del") { pages.splice(i, 1); }
          render();
        });
      });
      document.getElementById("build-btn").addEventListener("click", buildOutput);
    }

    async function loadFiles(fileList) {
      errorMsg = "";
      root.innerHTML = '<div class="progress-box"><strong>' + escapeHtml(t.loading) + "</strong></div>";
      try {
        for (var f = 0; f < fileList.length; f++) {
          var file = fileList[f];
          var bytes = new Uint8Array(await file.arrayBuffer());
          var doc = await window.PDFLib.PDFDocument.load(bytes);
          var count = doc.getPageCount();
          var thumbs = [];
          try { thumbs = await renderPdfThumbnails(bytes, 0.32); } catch (e) {}
          var bufIdx = buffers.length;
          buffers.push(bytes);
          for (var p = 0; p < count; p++) {
            pages.push({
              bufIdx: bufIdx,
              fileName: file.name,
              pageIdx: p,
              rotation: 0,
              thumb: thumbs[p] || null
            });
          }
        }
      } catch (e) {
        errorMsg = t.errPdf; _vt("process_error", { error_code: "pdf_error" });
      }
      render();
    }

    async function buildOutput() {
      _vt("process_started");
      if (!pages.length) return;
      root.innerHTML = '<div class="progress-box"><strong>' + escapeHtml(t.processing) + "</strong></div>";
      try {
        var outPdf = await window.PDFLib.PDFDocument.create();
        var loaded = {};
        for (var i = 0; i < pages.length; i++) {
          var item = pages[i];
          if (!loaded[item.bufIdx]) {
            loaded[item.bufIdx] = await window.PDFLib.PDFDocument.load(buffers[item.bufIdx]);
          }
          var copiedArr = await outPdf.copyPages(loaded[item.bufIdx], [item.pageIdx]);
          var page = copiedArr[0];
          if (item.rotation !== 0) {
            var cur = page.getRotation().angle;
            page.setRotation(window.PDFLib.degrees((cur + item.rotation) % 360));
          }
          outPdf.addPage(page);
        }
        var outBytes = await outPdf.save();
        var blob = new Blob([outBytes], { type: "application/pdf" });
        var modeName = (preset && preset.mode) || "merged";
        var url = URL.createObjectURL(blob);
        renderResultScreen(root, t, color, {
          url: url,
          filename: "vincofer-" + modeName + ".pdf",
          meta: t.pageCountWord(pages.length) + " • " + formatBytes(blob.size),
          onReset: function () { buffers = []; pages = []; errorMsg = ""; render(); }
        });
      } catch (e) {
        errorMsg = t.errPdf; _vt("process_error", { error_code: "pdf_error" });
        render();
      }
    }

    render();
  }

  // ==========================================================================
  // ENGINE 2: SPLIT & EXTRACT
  // ==========================================================================
  function initSplit(root, locale, color, preset) {
    var t = TXT[locale];
    var pdfBytes = null;
    var fileName = "";
    var thumbs = [];
    var selected = new Set();
    var splitMode = (preset && preset.mode === "extract") ? "extract" : "split-all";
    var rangeText = "";
    var errorMsg = "";

    function render() {
      var errHtml = errorMsg ? '<div class="alert-error">' + escapeHtml(errorMsg) + "</div>" : "";
      if (!pdfBytes) {
        root.innerHTML =
          errHtml +
          '<input id="file-in" type="file" accept="application/pdf,.pdf" style="display:none">' +
          '<div id="dz" class="dropzone">' +
          '  <div class="drop-icon icon-' + color + '">✂️</div>' +
          '  <button type="button" class="btn btn-lg btn-' + color + '">' + escapeHtml(t.selectOnePdf) + "</button>" +
          '  <p class="drop-hint">' + escapeHtml(t.dropHintPdf) + "</p>" +
          "</div>";
        bindDropzone(document.getElementById("dz"), document.getElementById("file-in"), loadFile);
        return;
      }

      var cardsHtml = thumbs.map(function (src, i) {
        var isSel = selected.has(i);
        return (
          '<div class="page-card' + (isSel && splitMode === "extract" ? " selected" : "") + '" data-toggle-p="' + i + '" style="cursor:pointer">' +
          '  <div class="page-thumb-box">' +
          '    <span class="page-num-badge">' + (i + 1) + "</span>" +
          (isSel && splitMode === "extract" ? '<span class="page-check-badge">✓</span>' : "") +
          (src ? '<img src="' + src + '" alt="Page ' + (i + 1) + '">' : "<span>PDF</span>") +
          "  </div>" +
          "</div>"
        );
      }).join("");

      root.innerHTML =
        errHtml +
        '<div class="toolbar">' +
        '  <div class="toolbar-group">' +
        '    <strong>' + escapeHtml(fileName) + "</strong> (" + thumbs.length + "p)" +
        "  </div>" +
        '  <div class="toolbar-group">' +
        (splitMode === "extract"
          ? '<button id="sel-all" type="button" class="btn btn-sm btn-outline">' + escapeHtml(t.selectAll) + "</button>" +
            '<button id="sel-none" type="button" class="btn btn-sm btn-outline">' + escapeHtml(t.deselectAll) + "</button>"
          : "") +
        '    <button id="clr-btn" type="button" class="btn-ghost-danger">' + escapeHtml(t.clearAll) + "</button>" +
        "  </div>" +
        "</div>" +
        '<div class="option-panel">' +
        '  <div class="option-grid">' +
        '    <div class="radio-card ' + (splitMode === "extract" ? "active-blue" : "") + '" data-sm="extract"><strong>' + escapeHtml(t.splitModeExtract) + "</strong><span>" + escapeHtml(t.splitModeExtractDesc) + "</span></div>" +
        '    <div class="radio-card ' + (splitMode === "split-all" ? "active-blue" : "") + '" data-sm="split-all"><strong>' + escapeHtml(t.splitModeAll) + "</strong><span>" + escapeHtml(t.splitModeAllDesc) + "</span></div>" +
        '    <div class="radio-card ' + (splitMode === "ranges" ? "active-blue" : "") + '" data-sm="ranges"><strong>' + escapeHtml(t.splitModeRange) + "</strong><span>" + escapeHtml(t.splitModeRangeDesc) + "</span></div>" +
        "  </div>" +
        (splitMode === "ranges"
          ? '<div style="margin-top:14px"><label class="field-label">' + escapeHtml(t.rangeLabel) + '</label><input id="range-in" class="field-input" value="' + escapeHtml(rangeText) + '" placeholder="1-2, 3-5"></div>'
          : "") +
        "</div>" +
        '<div class="page-grid">' + cardsHtml + "</div>" +
        '<div class="action-footer">' +
        '  <button id="go-split" type="button" class="btn btn-lg btn-' + color + '">' + escapeHtml(t.splitBtn) + "</button>" +
        "</div>";

      document.getElementById("clr-btn").addEventListener("click", function () {
        pdfBytes = null; thumbs = []; selected.clear(); errorMsg = ""; render();
      });
      root.querySelectorAll("[data-sm]").forEach(function (el) {
        el.addEventListener("click", function () {
          splitMode = el.getAttribute("data-sm");
          render();
        });
      });
      var selAll = document.getElementById("sel-all");
      if (selAll) selAll.addEventListener("click", function () {
        for (var k = 0; k < thumbs.length; k++) selected.add(k);
        render();
      });
      var selNone = document.getElementById("sel-none");
      if (selNone) selNone.addEventListener("click", function () { selected.clear(); render(); });

      var rIn = document.getElementById("range-in");
      if (rIn) rIn.addEventListener("input", function () { rangeText = rIn.value; });

      root.querySelectorAll("[data-toggle-p]").forEach(function (card) {
        card.addEventListener("click", function () {
          if (splitMode !== "extract") { splitMode = "extract"; }
          var p = parseInt(card.getAttribute("data-toggle-p"), 10);
          if (selected.has(p)) selected.delete(p); else selected.add(p);
          render();
        });
      });

      document.getElementById("go-split").addEventListener("click", runSplit);
    }

    async function loadFile(files) {
      errorMsg = "";
      root.innerHTML = '<div class="progress-box"><strong>' + escapeHtml(t.loading) + "</strong></div>";
      try {
        var file = files[0];
        fileName = file.name;
        pdfBytes = new Uint8Array(await file.arrayBuffer());
        var doc = await window.PDFLib.PDFDocument.load(pdfBytes);
        var count = doc.getPageCount();
        thumbs = [];
        try { thumbs = await renderPdfThumbnails(pdfBytes, 0.30); }
        catch (e) { for (var k = 0; k < count; k++) thumbs.push(null); }
        selected.clear();
        if (count > 0) selected.add(0);
        rangeText = count > 1 ? ("1-" + Math.ceil(count / 2) + ", " + (Math.ceil(count / 2) + 1) + "-" + count) : "1";
      } catch (e) {
        pdfBytes = null;
        errorMsg = t.errPdf; _vt("process_error", { error_code: "pdf_error" });
      }
      render();
    }

    async function runSplit() {
      _vt("process_started");
      root.innerHTML = '<div class="progress-box"><strong>' + escapeHtml(t.processing) + "</strong></div>";
      try {
        var srcDoc = await window.PDFLib.PDFDocument.load(pdfBytes);
        var base = fileName.replace(/\.pdf$/i, "");

        if (splitMode === "extract") {
          var idxs = Array.from(selected).sort(function (a, b) { return a - b; });
          if (!idxs.length) idxs = [0];
          var outPdf = await window.PDFLib.PDFDocument.create();
          var copied = await outPdf.copyPages(srcDoc, idxs);
          copied.forEach(function (p) { outPdf.addPage(p); });
          var bytes = await outPdf.save();
          var blob = new Blob([bytes], { type: "application/pdf" });
          renderResultScreen(root, t, color, {
            url: URL.createObjectURL(blob),
            filename: base + "-extracted.pdf",
            meta: t.pageCountWord(idxs.length) + " • " + formatBytes(blob.size),
            onReset: function () { pdfBytes = null; thumbs = []; render(); }
          });
          return;
        }

        var groups = [];
        if (splitMode === "split-all") {
          for (var i = 0; i < srcDoc.getPageCount(); i++) groups.push([i]);
        } else {
          groups = parseRanges(rangeText, srcDoc.getPageCount());
          if (!groups.length) groups = [[0]];
        }

        var zip = new window.JSZip();
        for (var g = 0; g < groups.length; g++) {
          var partDoc = await window.PDFLib.PDFDocument.create();
          var pagesArr = await partDoc.copyPages(srcDoc, groups[g]);
          pagesArr.forEach(function (pg) { partDoc.addPage(pg); });
          var partBytes = await partDoc.save();
          zip.file(base + "-part-" + (g + 1) + ".pdf", partBytes);
        }
        var zipBlob = await zip.generateAsync({ type: "blob" });
        renderResultScreen(root, t, color, {
          url: URL.createObjectURL(zipBlob),
          filename: base + "-split.zip",
          meta: groups.length + (locale === "pt" ? " PDFs no ZIP • " : " PDFs in ZIP • ") + formatBytes(zipBlob.size),
          onReset: function () { pdfBytes = null; thumbs = []; render(); }
        });
      } catch (e) {
        errorMsg = t.errPdf; _vt("process_error", { error_code: "pdf_error" });
        render();
      }
    }

    render();
  }

  // ==========================================================================
  // ENGINE 3: SMART COMPRESS (LEVELS + AUTO-FIT TARGET KB)
  // ==========================================================================
  function initCompress(root, locale, color, preset) {
    var t = TXT[locale];
    var fileObj = null;
    var pdfBytes = null;
    var mode = (preset && preset.mode === "target") ? "target" : ((preset && preset.level) || "medium");
    var targetKb = (preset && preset.targetKb) ? Number(preset.targetKb) : 1950;
    var errorMsg = "";

    function render() {
      var errHtml = errorMsg ? '<div class="alert-error">' + escapeHtml(errorMsg) + "</div>" : "";
      if (!fileObj) {
        root.innerHTML =
          errHtml +
          '<input id="file-in" type="file" accept="application/pdf,.pdf" style="display:none">' +
          '<div id="dz" class="dropzone">' +
          '  <div class="drop-icon icon-' + color + '">🗜️</div>' +
          '  <button type="button" class="btn btn-lg btn-' + color + '">' + escapeHtml(t.selectOnePdf) + "</button>" +
          '  <p class="drop-hint">' + escapeHtml(t.dropHintPdf) + "</p>" +
          "</div>";
        bindDropzone(document.getElementById("dz"), document.getElementById("file-in"), loadFile);
        return;
      }

      root.innerHTML =
        errHtml +
        '<div class="toolbar">' +
        '  <div><strong>' + escapeHtml(fileObj.name) + "</strong> • " + formatBytes(fileObj.size) + "</div>" +
        '  <button id="clr-btn" type="button" class="btn-ghost-danger">' + escapeHtml(t.clearAll) + "</button>" +
        "</div>" +
        '<div class="option-panel">' +
        '  <div class="option-grid">' +
        '    <div class="radio-card ' + (mode === "light" ? "active" : "") + '" data-cm="light"><strong>' + escapeHtml(t.compLight) + "</strong><span>" + escapeHtml(t.compLightDesc) + "</span></div>" +
        '    <div class="radio-card ' + (mode === "medium" ? "active" : "") + '" data-cm="medium"><strong>' + escapeHtml(t.compMed) + "</strong><span>" + escapeHtml(t.compMedDesc) + "</span></div>" +
        '    <div class="radio-card ' + (mode === "strong" ? "active" : "") + '" data-cm="strong"><strong>' + escapeHtml(t.compStrong) + "</strong><span>" + escapeHtml(t.compStrongDesc) + "</span></div>" +
        '    <div class="radio-card ' + (mode === "target" ? "active" : "") + '" data-cm="target"><strong>' + escapeHtml(t.compTarget) + "</strong><span>" + escapeHtml(t.compTargetDesc) + "</span></div>" +
        "  </div>" +
        (mode === "target"
          ? '<div style="margin-top:16px;max-width:340px"><label class="field-label">' + escapeHtml(t.targetKbLabel) + '</label><input id="kb-in" type="number" min="100" max="50000" class="field-input" value="' + targetKb + '"></div>'
          : "") +
        "</div>" +
        '<div class="info-note">ℹ️ ' + escapeHtml(t.compressRasterNote) + '</div><div class="action-footer">' +
        '  <button id="go-comp" type="button" class="btn btn-lg btn-' + color + '">' + escapeHtml(t.compressBtn) + "</button>" +
        "</div>";

      document.getElementById("clr-btn").addEventListener("click", function () {
        fileObj = null; pdfBytes = null; errorMsg = ""; render();
      });
      root.querySelectorAll("[data-cm]").forEach(function (card) {
        card.addEventListener("click", function () {
          mode = card.getAttribute("data-cm");
          render();
        });
      });
      var kbIn = document.getElementById("kb-in");
      if (kbIn) kbIn.addEventListener("input", function () {
        var v = parseInt(kbIn.value, 10);
        if (!isNaN(v) && v >= 50) targetKb = v;
      });
      document.getElementById("go-comp").addEventListener("click", runCompress);
    }

    async function loadFile(files) {
      errorMsg = "";
      try {
        fileObj = files[0];
        pdfBytes = new Uint8Array(await fileObj.arrayBuffer());
      } catch (e) {
        fileObj = null;
        errorMsg = t.errPdf; _vt("process_error", { error_code: "pdf_error" });
      }
      render();
    }

    async function rasterizeCompress(pdf, scale, quality, onProgress) {
      var outDoc = await window.PDFLib.PDFDocument.create();
      for (var i = 1; i <= pdf.numPages; i++) {
        var page = await pdf.getPage(i);
        var origVp = page.getViewport({ scale: 1.0 });
        var vp = page.getViewport({ scale: scale });
        var canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.floor(vp.width));
        canvas.height = Math.max(1, Math.floor(vp.height));
        var ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;

        var dataUrl = canvas.toDataURL("image/jpeg", quality);
        var jpgImg = await outDoc.embedJpg(dataUrl);
        var outPage = outDoc.addPage([origVp.width, origVp.height]);
        outPage.drawImage(jpgImg, { x: 0, y: 0, width: origVp.width, height: origVp.height });
        if (onProgress) onProgress(Math.round((i / pdf.numPages) * 100));
      }
      return await outDoc.save({ useObjectStreams: true });
    }

    async function runCompress() {
      _vt("process_started");
      root.innerHTML =
        '<div class="progress-box">' +
        '  <strong id="comp-status">' + escapeHtml(t.processing) + "</strong>" +
        '  <div class="progress-bar-bg"><div id="comp-fill" class="progress-bar-fill"></div></div>' +
        "</div>";
      var fill = document.getElementById("comp-fill");

      try {
        ensurePdfJsWorker();
        var pdf = await window.pdfjsLib.getDocument({ data: pdfBytes.slice() }).promise;
        var finalBytes = null;

        if (mode === "target") {
          var limitBytes = targetKb * 1024;
          var attempts = [
            { scale: 1.45, q: 0.72 },
            { scale: 1.15, q: 0.56 },
            { scale: 0.92, q: 0.42 },
            { scale: 0.75, q: 0.32 }
          ];
          for (var a = 0; a < attempts.length; a++) {
            finalBytes = await rasterizeCompress(pdf, attempts[a].scale, attempts[a].q, function (pct) {
              if (fill) fill.style.width = Math.round(((a + pct / 100) / attempts.length) * 100) + "%";
            });
            if (finalBytes.byteLength <= limitBytes) break;
          }
        } else {
          var cfg = mode === "light" ? { scale: 1.65, q: 0.80 } : (mode === "strong" ? { scale: 0.95, q: 0.45 } : { scale: 1.25, q: 0.62 });
          finalBytes = await rasterizeCompress(pdf, cfg.scale, cfg.q, function (pct) {
            if (fill) fill.style.width = pct + "%";
          });
        }

        // If original is already smaller and fits target (or non-target mode), keep the smaller one
        var outBytes = finalBytes;
        if (pdfBytes.byteLength < finalBytes.byteLength) {
          outBytes = pdfBytes;
        }

        var blob = new Blob([outBytes], { type: "application/pdf" });
        var pctSaved = Math.max(0, Math.round((1 - blob.size / fileObj.size) * 100));
        var base = fileObj.name.replace(/\.pdf$/i, "");

        var warnMsg = "";
        if (mode === "target" && blob.size > targetKb * 1024) {
          warnMsg = t.targetMissed(formatBytes(blob.size), formatBytes(targetKb * 1024));
        }
        renderResultScreen(root, t, color, {
          url: URL.createObjectURL(blob),
          filename: base + "-compressed.pdf",
          meta: formatBytes(fileObj.size) + " → " + formatBytes(blob.size),
          savingsBadge: t.savedLabel(pctSaved),
          warningMsg: warnMsg,
          onReset: function () { fileObj = null; pdfBytes = null; render(); }
        });
      } catch (e) {
        errorMsg = t.errPdf; _vt("process_error", { error_code: "pdf_error" });
        render();
      }
    }

    render();
  }

  // ==========================================================================
  // ENGINE 4: IMAGE / HEIC / ID FRONT & BACK TO PDF
  // ==========================================================================
  function initImageToPdf(root, locale, color, preset) {
    var t = TXT[locale];
    var items = []; // { name, dataUrl, width, height }
    var pageSize = locale === "en" ? "letter" : "a4";
    var layout = (preset && preset.layout === "two-up") ? "two-up" : "single";
    var errorMsg = "";

    function loadImgDims(dataUrl) {
      return new Promise(function (resolve, reject) {
        var img = new Image();
        img.onload = function () { resolve({ w: img.naturalWidth, h: img.naturalHeight, img: img }); };
        img.onerror = reject;
        img.src = dataUrl;
      });
    }

    async function normalizeToJpegDataUrl(file) {
      var blob = file;
      var lower = file.name.toLowerCase();
      if (lower.endsWith(".heic") || lower.endsWith(".heif") || file.type === "image/heic" || file.type === "image/heif") {
        if (!window.heic2any) {
          await new Promise(function (res, rej) {
            var s = document.createElement("script");
            s.src = "https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js";
            s.onload = res;
            s.onerror = rej;
            document.head.appendChild(s);
          });
        }
        var converted = await window.heic2any({ blob: file, toType: "image/jpeg", quality: 0.9 });
        blob = Array.isArray(converted) ? converted[0] : converted;
      }
      var rawUrl = URL.createObjectURL(blob);
      try {
        var info = await loadImgDims(rawUrl);
        var canvas = document.createElement("canvas");
        canvas.width = info.w;
        canvas.height = info.h;
        var ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, info.w, info.h);
        ctx.drawImage(info.img, 0, 0);
        var jpegUrl = canvas.toDataURL("image/jpeg", 0.92);
        return { name: file.name, dataUrl: jpegUrl, width: info.w, height: info.h };
      } finally {
        URL.revokeObjectURL(rawUrl);
      }
    }

    function render() {
      var errHtml = errorMsg ? '<div class="alert-error">' + escapeHtml(errorMsg) + "</div>" : "";
      if (!items.length) {
        root.innerHTML =
          errHtml +
          '<input id="file-in" type="file" accept="image/*,.heic,.heif" multiple style="display:none">' +
          '<div id="dz" class="dropzone">' +
          '  <div class="drop-icon icon-' + color + '">🖼️</div>' +
          '  <button type="button" class="btn btn-lg btn-' + color + '">' + escapeHtml(t.selectImages) + "</button>" +
          '  <p class="drop-hint">' + escapeHtml(t.dropHintImg) + "</p>" +
          "</div>";
        bindDropzone(document.getElementById("dz"), document.getElementById("file-in"), loadImages);
        return;
      }

      var cardsHtml = items.map(function (it, idx) {
        return (
          '<div class="page-card">' +
          '  <div class="page-thumb-box">' +
          '    <span class="page-num-badge">' + (idx + 1) + "</span>" +
          '    <img src="' + it.dataUrl + '" alt="Image ' + (idx + 1) + '">' +
          "  </div>" +
          '  <div class="page-fname">' + escapeHtml(it.name) + "</div>" +
          '  <div class="page-actions">' +
          '    <div>' +
          '      <button type="button" class="mini-btn" data-im="left" data-i="' + idx + '"' + (idx === 0 ? " disabled" : "") + ">←</button>" +
          '      <button type="button" class="mini-btn" data-im="right" data-i="' + idx + '"' + (idx === items.length - 1 ? " disabled" : "") + ">→</button>" +
          "    </div>" +
          '    <button type="button" class="mini-btn danger" data-im="del" data-i="' + idx + '">✕</button>' +
          "  </div>" +
          "</div>"
        );
      }).join("");

      root.innerHTML =
        errHtml +
        '<input id="file-in" type="file" accept="image/*,.heic,.heif" multiple style="display:none">' +
        '<div class="toolbar">' +
        '  <div class="toolbar-group">' +
        '    <button id="add-btn" type="button" class="btn btn-sm btn-dark">' + escapeHtml(t.addMoreImgs) + "</button>" +
        '    <button id="clr-btn" type="button" class="btn-ghost-danger">' + escapeHtml(t.clearAll) + "</button>" +
        "  </div>" +
        '  <strong style="font-size:14px;color:var(--text-muted)">' + escapeHtml(t.imgsReady(items.length)) + "</strong>" +
        "</div>" +
        '<div class="option-panel">' +
        '  <div class="option-grid">' +
        '    <div><label class="field-label">' + escapeHtml(t.imgPageSize) + '</label>' +
        '      <select id="sz-sel" class="field-select">' +
        '        <option value="a4"' + (pageSize === "a4" ? " selected" : "") + ">A4 (210 × 297 mm)</option>" +
        '        <option value="letter"' + (pageSize === "letter" ? " selected" : "") + ">US Letter (8.5 × 11 in)</option>" +
        '        <option value="fit"' + (pageSize === "fit" ? " selected" : "") + '>' + escapeHtml(t.fitImageOpt) + '</option>' +
        "      </select></div>" +
        '    <div><label class="field-label">' + escapeHtml(t.imgLayout) + '</label>' +
        '      <select id="ly-sel" class="field-select">' +
        '        <option value="single"' + (layout === "single" ? " selected" : "") + ">" + escapeHtml(t.imgLayoutSingle) + "</option>" +
        '        <option value="two-up"' + (layout === "two-up" ? " selected" : "") + ">" + escapeHtml(t.imgLayoutTwoUp) + "</option>" +
        "      </select></div>" +
        "  </div>" +
        "</div>" +
        '<div class="page-grid">' + cardsHtml + "</div>" +
        '<div class="action-footer">' +
        '  <button id="go-img-pdf" type="button" class="btn btn-lg btn-' + color + '">' + escapeHtml(t.imgConvertBtn) + "</button>" +
        "</div>";

      var fileIn = document.getElementById("file-in");
      document.getElementById("add-btn").addEventListener("click", function () { fileIn.click(); });
      fileIn.addEventListener("change", function () { if (fileIn.files.length) { var pickedImgs = Array.from(fileIn.files); fileIn.value = ""; loadImages(pickedImgs); } });
      document.getElementById("clr-btn").addEventListener("click", function () { items = []; errorMsg = ""; render(); });
      document.getElementById("sz-sel").addEventListener("change", function (e) { pageSize = e.target.value; });
      document.getElementById("ly-sel").addEventListener("change", function (e) { layout = e.target.value; });
      root.querySelectorAll("[data-im]").forEach(function (b) {
        b.addEventListener("click", function () {
          var i = parseInt(b.getAttribute("data-i"), 10);
          var act = b.getAttribute("data-im");
          if (act === "left" && i > 0) { var t1 = items[i]; items[i] = items[i - 1]; items[i - 1] = t1; }
          if (act === "right" && i < items.length - 1) { var t2 = items[i]; items[i] = items[i + 1]; items[i + 1] = t2; }
          if (act === "del") items.splice(i, 1);
          render();
        });
      });
      document.getElementById("go-img-pdf").addEventListener("click", buildPdfFromImages);
    }

    async function loadImages(fileList) {
      errorMsg = "";
      root.innerHTML = '<div class="progress-box"><strong>' + escapeHtml(t.loading) + "</strong></div>";
      try {
        for (var i = 0; i < fileList.length; i++) {
          var item = await normalizeToJpegDataUrl(fileList[i]);
          items.push(item);
        }
      } catch (e) {
        errorMsg = t.errImg; _vt("process_error", { error_code: "image_error" });
      }
      render();
    }

    async function buildPdfFromImages() {
      _vt("process_started");
      root.innerHTML = '<div class="progress-box"><strong>' + escapeHtml(t.processing) + "</strong></div>";
      try {
        var doc = await window.PDFLib.PDFDocument.create();
        var stdW = pageSize === "letter" ? 612 : 595.28;
        var stdH = pageSize === "letter" ? 792 : 841.89;
        var margin = 32;

        if (layout === "two-up") {
          for (var i = 0; i < items.length; i += 2) {
            var page = doc.addPage([stdW, stdH]);
            var slotH = (stdH - margin * 3) / 2;
            var slotW = stdW - margin * 2;
            var pair = [items[i], items[i + 1]].filter(Boolean);
            for (var s = 0; s < pair.length; s++) {
              var emb = await doc.embedJpg(pair[s].dataUrl);
              var ratio = Math.min(slotW / pair[s].width, slotH / pair[s].height);
              var dw = pair[s].width * ratio;
              var dh = pair[s].height * ratio;
              var x = (stdW - dw) / 2;
              var y = s === 0
                ? (stdH - margin - slotH + (slotH - dh) / 2)
                : (margin + (slotH - dh) / 2);
              page.drawImage(emb, { x: x, y: y, width: dw, height: dh });
            }
          }
        } else {
          for (var k = 0; k < items.length; k++) {
            var it = items[k];
            var emb2 = await doc.embedJpg(it.dataUrl);
            if (pageSize === "fit") {
              var pgFit = doc.addPage([it.width, it.height]);
              pgFit.drawImage(emb2, { x: 0, y: 0, width: it.width, height: it.height });
            } else {
              var pg = doc.addPage([stdW, stdH]);
              var availW = stdW - margin * 2;
              var availH = stdH - margin * 2;
              var sc = Math.min(availW / it.width, availH / it.height);
              var w = it.width * sc;
              var h = it.height * sc;
              pg.drawImage(emb2, { x: (stdW - w) / 2, y: (stdH - h) / 2, width: w, height: h });
            }
          }
        }

        var outBytes = await doc.save();
        var blob = new Blob([outBytes], { type: "application/pdf" });
        renderResultScreen(root, t, color, {
          url: URL.createObjectURL(blob),
          filename: layout === "two-up" ? "vincofer-id-front-back.pdf" : "vincofer-images.pdf",
          meta: t.pageCountWord(doc.getPageCount()) + " • " + formatBytes(blob.size),
          onReset: function () { items = []; render(); }
        });
      } catch (e) {
        errorMsg = t.errImg; _vt("process_error", { error_code: "image_error" });
        render();
      }
    }

    render();
  }

  // ==========================================================================
  // ENGINE 5: PDF TO IMAGE (JPG / PNG + ZIP)
  // ==========================================================================
  function initPdfToImage(root, locale, color, preset) {
    var t = TXT[locale];
    var imgFormat = (preset && preset.format === "png") ? "png" : "jpeg";
    var scale = 2.0;
    var fileObj = null;
    var pdfBytes = null;
    var outputs = [];
    var errorMsg = "";

    function render() {
      var errHtml = errorMsg ? '<div class="alert-error">' + escapeHtml(errorMsg) + "</div>" : "";
      if (!fileObj) {
        root.innerHTML =
          errHtml +
          '<input id="file-in" type="file" accept="application/pdf,.pdf" style="display:none">' +
          '<div id="dz" class="dropzone">' +
          '  <div class="drop-icon icon-' + color + '">📸</div>' +
          '  <button type="button" class="btn btn-lg btn-' + color + '">' + escapeHtml(t.selectOnePdf) + "</button>" +
          '  <p class="drop-hint">' + escapeHtml(t.dropHintPdf) + "</p>" +
          "</div>";
        bindDropzone(document.getElementById("dz"), document.getElementById("file-in"), loadFile);
        return;
      }

      if (outputs.length > 0) {
        var ext = imgFormat === "png" ? "png" : "jpg";
        var gallery = outputs.map(function (o, idx) {
          return (
            '<div class="page-card">' +
            '  <div class="page-thumb-box"><span class="page-num-badge">' + (idx + 1) + '</span><img src="' + o.url + '" alt="Page ' + (idx + 1) + '"></div>' +
            '  <a class="btn btn-sm btn-outline" href="' + o.url + '" download="' + escapeHtml(o.name) + '">⬇ ' + escapeHtml(t.downloadOne) + " ." + ext + "</a>" +
            "</div>"
          );
        }).join("");

        root.innerHTML =
          '<div class="toolbar">' +
          '  <strong>' + outputs.length + " " + ext.toUpperCase() + " images ready</strong>" +
          '  <div class="toolbar-group">' +
          '    <button id="dl-zip" type="button" class="btn btn-sm btn-' + color + '">⬇ ' + escapeHtml(t.downloadZipBtn) + "</button>" +
          '    <button id="clr-btn" type="button" class="btn btn-sm btn-outline">↻ ' + escapeHtml(t.anotherBtn) + "</button>" +
          "  </div>" +
          "</div>" +
          '<div class="page-grid">' + gallery + "</div>";

        document.getElementById("clr-btn").addEventListener("click", function () {
          fileObj = null; pdfBytes = null; outputs = []; render();
        });
        document.getElementById("dl-zip").addEventListener("click", async function () {
          var zip = new window.JSZip();
          outputs.forEach(function (o) { zip.file(o.name, o.blob); });
          var zb = await zip.generateAsync({ type: "blob" });
          triggerDownload(zb, fileObj.name.replace(/\.pdf$/i, "") + "-images.zip");
        });
        return;
      }

      root.innerHTML =
        errHtml +
        '<div class="toolbar">' +
        '  <div><strong>' + escapeHtml(fileObj.name) + "</strong> • " + formatBytes(fileObj.size) + "</div>" +
        '  <button id="clr-btn" type="button" class="btn-ghost-danger">' + escapeHtml(t.clearAll) + "</button>" +
        "</div>" +
        '<div class="option-panel">' +
        '  <div class="option-grid">' +
        '    <div class="radio-card ' + (scale === 1.5 ? "active-cyan" : "") + '" data-sc="1.5"><strong>' + escapeHtml(t.pdfImgQualStd) + "</strong><span>150 DPI</span></div>" +
        '    <div class="radio-card ' + (scale === 2.0 ? "active-cyan" : "") + '" data-sc="2.0"><strong>' + escapeHtml(t.pdfImgQualHigh) + "</strong><span>220+ DPI</span></div>" +
        "  </div>" +
        "</div>" +
        '<div class="action-footer">' +
        '  <button id="go-p2i" type="button" class="btn btn-lg btn-' + color + '">' + escapeHtml(t.convertImgsBtn) + "</button>" +
        "</div>";

      document.getElementById("clr-btn").addEventListener("click", function () { fileObj = null; pdfBytes = null; render(); });
      root.querySelectorAll("[data-sc]").forEach(function (el) {
        el.addEventListener("click", function () { scale = parseFloat(el.getAttribute("data-sc")); render(); });
      });
      document.getElementById("go-p2i").addEventListener("click", runConvert);
    }

    async function loadFile(files) {
      errorMsg = "";
      try {
        fileObj = files[0];
        pdfBytes = new Uint8Array(await fileObj.arrayBuffer());
      } catch (e) { fileObj = null; errorMsg = t.errPdf; _vt("process_error", { error_code: "pdf_error" }); }
      render();
    }

    async function runConvert() {
      _vt("process_started");
      root.innerHTML = '<div class="progress-box"><strong>' + escapeHtml(t.processing) + "</strong></div>";
      try {
        ensurePdfJsWorker();
        var pdf = await window.pdfjsLib.getDocument({ data: pdfBytes.slice() }).promise;
        var base = fileObj.name.replace(/\.pdf$/i, "");
        var mime = imgFormat === "png" ? "image/png" : "image/jpeg";
        var ext = imgFormat === "png" ? "png" : "jpg";
        outputs = [];

        for (var i = 1; i <= pdf.numPages; i++) {
          var page = await pdf.getPage(i);
          var vp = page.getViewport({ scale: scale });
          var canvas = document.createElement("canvas");
          canvas.width = vp.width;
          canvas.height = vp.height;
          var ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: vp }).promise;

          var blob = await new Promise(function (res) { canvas.toBlob(res, mime, 0.92); });
          outputs.push({
            name: base + "-page-" + i + "." + ext,
            blob: blob,
            url: URL.createObjectURL(blob)
          });
        }
        render();
      } catch (e) {
        errorMsg = t.errPdf; _vt("process_error", { error_code: "pdf_error" });
        render();
      }
    }

    render();
  }

  // ==========================================================================
  // ENGINE 6: SIGN PDF & WATERMARK PDF
  // ==========================================================================
  function initSignWatermark(root, locale, color, preset) {
    var t = TXT[locale];
    var mode = (preset && preset.mode === "watermark") ? "watermark" : "sign";
    var fileObj = null;
    var pdfBytes = null;
    var totalPages = 1;
    var targetPage = 1;
    var errorMsg = "";

    // Watermark state
    var wmText = t.wmDefault;
    var wmColor = "gray";
    var wmOpacity = 0.25;
    var wmSize = 48;

    // Sign state
    var sigTab = "draw";
    var sigTyped = "";
    var sigInk = "#0f172a";
    var sigDataUrl = "";
    var sigX = 0.5; // normalized 0..1
    var sigY = 0.8; // normalized 0..1 from top
    var sigWidthPct = 0.28;

    function buildTypedSigDataUrl(text, ink) {
      var c = document.createElement("canvas");
      c.width = 520; c.height = 160;
      var ctx = c.getContext("2d");
      ctx.font = 'italic 54px "Brush Script MT", "Segoe Script", Georgia, cursive';
      ctx.fillStyle = ink;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text || "Signature", 260, 84);
      return c.toDataURL("image/png");
    }

    function render() {
      var errHtml = errorMsg ? '<div class="alert-error">' + escapeHtml(errorMsg) + "</div>" : "";
      if (!fileObj) {
        root.innerHTML =
          errHtml +
          '<input id="file-in" type="file" accept="application/pdf,.pdf" style="display:none">' +
          '<div id="dz" class="dropzone">' +
          '  <div class="drop-icon icon-' + color + '">' + (mode === "sign" ? "✍️" : "🛡️") + "</div>" +
          '  <button type="button" class="btn btn-lg btn-' + color + '">' + escapeHtml(t.selectOnePdf) + "</button>" +
          '  <p class="drop-hint">' + escapeHtml(t.dropHintPdf) + "</p>" +
          "</div>";
        bindDropzone(document.getElementById("dz"), document.getElementById("file-in"), loadFile);
        return;
      }

      if (mode === "watermark") {
        root.innerHTML =
          errHtml +
          '<div class="toolbar">' +
          '  <div><strong>' + escapeHtml(fileObj.name) + "</strong> (" + totalPages + "p)</div>" +
          '  <button id="clr-btn" type="button" class="btn-ghost-danger">' + escapeHtml(t.clearAll) + "</button>" +
          "</div>" +
          '<div class="option-panel">' +
          '  <div class="option-grid">' +
          '    <div><label class="field-label">' + escapeHtml(t.wmTextLabel) + '</label><input id="wm-txt" class="field-input" value="' + escapeHtml(wmText) + '"></div>' +
          '    <div><label class="field-label">' + escapeHtml(t.wmColorLabel) + '</label><select id="wm-col" class="field-select">' +
          '      <option value="gray"' + (wmColor === "gray" ? " selected" : "") + '>' + escapeHtml(t.colGray) + '</option>' +
          '      <option value="red"' + (wmColor === "red" ? " selected" : "") + '>' + escapeHtml(t.colRed) + '</option>' +
          '      <option value="blue"' + (wmColor === "blue" ? " selected" : "") + '>' + escapeHtml(t.colBlue) + '</option>' +
          '      <option value="black"' + (wmColor === "black" ? " selected" : "") + '>' + escapeHtml(t.colBlack) + '</option>' +
          "    </select></div>" +
          '    <div><label class="field-label">' + escapeHtml(t.wmOpacityLabel) + ' (<span id="op-val">' + Math.round(wmOpacity * 100) + '%</span>)</label><input id="wm-op" type="range" min="0.1" max="0.8" step="0.05" value="' + wmOpacity + '" style="width:100%"></div>' +
          '    <div><label class="field-label">' + escapeHtml(t.wmSizeLabel) + ' (<span id="sz-val">' + wmSize + '</span>)</label><input id="wm-sz" type="range" min="20" max="90" step="2" value="' + wmSize + '" style="width:100%"></div>' +
          "  </div>" +
          "</div>" +
          '<div class="action-footer"><button id="go-wm" type="button" class="btn btn-lg btn-' + color + '">' + escapeHtml(t.wmApplyBtn) + "</button></div>";

        document.getElementById("clr-btn").addEventListener("click", function () { fileObj = null; pdfBytes = null; render(); });
        document.getElementById("wm-txt").addEventListener("input", function (e) { wmText = e.target.value; });
        document.getElementById("wm-col").addEventListener("change", function (e) { wmColor = e.target.value; });
        document.getElementById("wm-op").addEventListener("input", function (e) {
          wmOpacity = parseFloat(e.target.value);
          document.getElementById("op-val").textContent = Math.round(wmOpacity * 100) + "%";
        });
        document.getElementById("wm-sz").addEventListener("input", function (e) {
          wmSize = parseInt(e.target.value, 10);
          document.getElementById("sz-val").textContent = wmSize;
        });
        document.getElementById("go-wm").addEventListener("click", applyWatermark);
        return;
      }

      // SIGN MODE UI
      var pageOpts = "";
      for (var p = 1; p <= totalPages; p++) {
        pageOpts += '<option value="' + p + '"' + (p === targetPage ? " selected" : "") + '>' + t.pageWord + ' ' + p + '</option>';
      }

      root.innerHTML =
        errHtml +
        '<div class="toolbar">' +
        '  <div><strong>' + escapeHtml(fileObj.name) + "</strong> (" + totalPages + "p)</div>" +
        '  <button id="clr-btn" type="button" class="btn-ghost-danger">' + escapeHtml(t.clearAll) + "</button>" +
        "</div>" +
        '<div class="option-panel">' +
        '  <div class="toolbar-group" style="margin-bottom:14px">' +
        '    <button id="tab-draw" type="button" class="btn btn-sm ' + (sigTab === "draw" ? "btn-violet" : "btn-outline") + '">' + escapeHtml(t.sigDrawTab) + "</button>" +
        '    <button id="tab-type" type="button" class="btn btn-sm ' + (sigTab === "type" ? "btn-violet" : "btn-outline") + '">' + escapeHtml(t.sigTypeTab) + "</button>" +
        '    <button id="tab-up" type="button" class="btn btn-sm ' + (sigTab === "upload" ? "btn-violet" : "btn-outline") + '">' + escapeHtml(t.sigUploadTab) + "</button>" +
        '    <select id="sig-ink" class="field-select" style="width:auto;padding:7px 12px"><option value="#0f172a"' + (sigInk === "#0f172a" ? " selected" : "") + '>' + escapeHtml(t.inkBlack) + '</option><option value="#1d4ed8"' + (sigInk === "#1d4ed8" ? " selected" : "") + '>' + escapeHtml(t.inkBlue) + '</option></select>' +
        (sigTab === "draw" ? '<button id="sig-clr" type="button" class="btn btn-sm btn-outline">' + escapeHtml(t.sigClear) + "</button>" : "") +
        "  </div>" +
        (sigTab === "draw"
          ? '<div class="sig-pad-wrap"><canvas id="sig-pad" width="520" height="150" style="width:100%;height:150px;display:block"></canvas></div>'
          : (sigTab === "upload"
            ? '<div style="text-align:center;padding:18px;border:2px dashed var(--border-strong);border-radius:14px;background:#fff"><input id="sig-file-in" type="file" accept="image/png,image/jpeg,image/webp" style="display:none"><button id="sig-file-btn" type="button" class="btn btn-sm btn-violet">' + escapeHtml(t.sigUploadTab) + ' (PNG / JPG)</button></div>'
            : '<input id="sig-type-in" class="field-input" placeholder="' + escapeHtml(t.sigPlaceholder) + '" value="' + escapeHtml(sigTyped) + '" style="font-size:22px;font-style:italic">')) +
        '  <div class="option-grid" style="margin-top:14px">' +
        '    <div><label class="field-label">' + escapeHtml(t.sigPageLabel) + '</label><select id="sig-pg" class="field-select">' + pageOpts + "</select></div>" +
        '    <div><label class="field-label">' + escapeHtml(t.sigSizeLabel) + '</label><input id="sig-sz" type="range" min="0.14" max="0.48" step="0.02" value="' + sigWidthPct + '" style="width:100%"></div>' +
        "  </div>" +
        "</div>" +
        '<p style="font-size:13.5px;font-weight:600;color:var(--text-muted);text-align:center;margin-bottom:10px">' + escapeHtml(t.sigClickHint) + "</p>" +
        '<div style="text-align:center">' +
        '  <div id="pdf-stage" class="sig-preview-stage">' +
        '    <canvas id="pdf-preview-cv"></canvas>' +
        '    <div id="sig-marker" class="sig-marker" style="display:none"><img id="sig-marker-img" alt="Signature"></div>' +
        "  </div>" +
        "</div>" +
        '<div class="info-note" style="margin-top:14px">ℹ️ ' + escapeHtml(t.signVisualNote) + '</div><div class="action-footer"><button id="go-sign" type="button" class="btn btn-lg btn-' + color + '">' + escapeHtml(t.sigSaveBtn) + "</button></div>";

      document.getElementById("clr-btn").addEventListener("click", function () { fileObj = null; pdfBytes = null; sigDataUrl = ""; render(); });
      document.getElementById("tab-draw").addEventListener("click", function () { sigTab = "draw"; render(); });
      document.getElementById("tab-type").addEventListener("click", function () {
        sigTab = "type";
        if (sigTyped) sigDataUrl = buildTypedSigDataUrl(sigTyped, sigInk);
        render();
      });
      var tabUp = document.getElementById("tab-up");
      if (tabUp) tabUp.addEventListener("click", function () { sigTab = "upload"; render(); });
      document.getElementById("sig-ink").addEventListener("change", function (e) {
        sigInk = e.target.value;
        if (sigTab === "type" && sigTyped) { sigDataUrl = buildTypedSigDataUrl(sigTyped, sigInk); updateMarker(); }
      });
      document.getElementById("sig-pg").addEventListener("change", function (e) {
        targetPage = parseInt(e.target.value, 10);
        renderPagePreview();
      });
      document.getElementById("sig-sz").addEventListener("input", function (e) {
        sigWidthPct = parseFloat(e.target.value);
        updateMarker();
      });

      if (sigTab === "draw") {
        var pad = document.getElementById("sig-pad");
        var pctx = pad.getContext("2d");
        var drawing = false;
        function getPos(ev) {
          var r = pad.getBoundingClientRect();
          var clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
          var clientY = ev.touches ? ev.touches[0].clientY : ev.clientY;
          return { x: (clientX - r.left) * (pad.width / r.width), y: (clientY - r.top) * (pad.height / r.height) };
        }
        function startDraw(ev) {
          ev.preventDefault();
          drawing = true;
          var pt = getPos(ev);
          pctx.beginPath();
          pctx.moveTo(pt.x, pt.y);
        }
        function moveDraw(ev) {
          if (!drawing) return;
          ev.preventDefault();
          var pt = getPos(ev);
          pctx.lineWidth = 3.2;
          pctx.lineCap = "round";
          pctx.strokeStyle = sigInk;
          pctx.lineTo(pt.x, pt.y);
          pctx.stroke();
        }
        function endDraw() {
          if (!drawing) return;
          drawing = false;
          sigDataUrl = pad.toDataURL("image/png");
          updateMarker();
        }
        pad.addEventListener("mousedown", startDraw);
        pad.addEventListener("mousemove", moveDraw);
        window.addEventListener("mouseup", endDraw);
        pad.addEventListener("touchstart", startDraw, { passive: false });
        pad.addEventListener("touchmove", moveDraw, { passive: false });
        pad.addEventListener("touchend", endDraw);
        document.getElementById("sig-clr").addEventListener("click", function () {
          pctx.clearRect(0, 0, pad.width, pad.height);
          sigDataUrl = "";
          updateMarker();
        });
      } else if (sigTab === "upload") {
        var sfIn = document.getElementById("sig-file-in");
        var sfBtn = document.getElementById("sig-file-btn");
        if (sfBtn && sfIn) {
          sfBtn.onclick = function () { sfIn.click(); };
          sfIn.onchange = function () {
            if (!sfIn.files || !sfIn.files[0]) return;
            var rd = new FileReader();
            rd.onload = function () {
              var im = new Image();
              im.onload = function () {
                var c = document.createElement("canvas");
                c.width = im.naturalWidth; c.height = im.naturalHeight;
                c.getContext("2d").drawImage(im, 0, 0);
                sigDataUrl = c.toDataURL("image/png");
                updateMarker();
              };
              im.src = rd.result;
            };
            rd.readAsDataURL(sfIn.files[0]);
          };
        }
      } else {
        var tIn = document.getElementById("sig-type-in");
        tIn.addEventListener("input", function () {
          sigTyped = tIn.value;
          sigDataUrl = sigTyped.trim() ? buildTypedSigDataUrl(sigTyped, sigInk) : "";
          updateMarker();
        });
      }

      var stage = document.getElementById("pdf-stage");
      stage.addEventListener("click", function (ev) {
        var r = stage.getBoundingClientRect();
        sigX = Math.max(0.05, Math.min(0.95, (ev.clientX - r.left) / r.width));
        sigY = Math.max(0.05, Math.min(0.95, (ev.clientY - r.top) / r.height));
        updateMarker();
      });

      document.getElementById("go-sign").addEventListener("click", applySignature);
      renderPagePreview();
    }

    function updateMarker() {
      var m = document.getElementById("sig-marker");
      var mImg = document.getElementById("sig-marker-img");
      if (!m || !mImg) return;
      if (!sigDataUrl) { m.style.display = "none"; return; }
      mImg.src = sigDataUrl;
      m.style.display = "block";
      m.style.left = (sigX * 100) + "%";
      m.style.top = (sigY * 100) + "%";
      m.style.width = (sigWidthPct * 100) + "%";
      m.style.height = (sigWidthPct * 30) + "%";
    }

    async function renderPagePreview() {
      try {
        ensurePdfJsWorker();
        var pdf = await window.pdfjsLib.getDocument({ data: pdfBytes.slice() }).promise;
        var page = await pdf.getPage(targetPage);
        var vp = page.getViewport({ scale: 1.0 });
        var targetScale = Math.min(1.4, 580 / vp.width);
        var vp2 = page.getViewport({ scale: targetScale });
        var cv = document.getElementById("pdf-preview-cv");
        if (!cv) return;
        cv.width = vp2.width;
        cv.height = vp2.height;
        await page.render({ canvasContext: cv.getContext("2d"), viewport: vp2 }).promise;
        updateMarker();
      } catch (e) {}
    }

    async function loadFile(files) {
      errorMsg = "";
      try {
        fileObj = files[0];
        pdfBytes = new Uint8Array(await fileObj.arrayBuffer());
        var doc = await window.PDFLib.PDFDocument.load(pdfBytes);
        totalPages = doc.getPageCount();
        targetPage = 1;
      } catch (e) { fileObj = null; errorMsg = t.errPdf; _vt("process_error", { error_code: "pdf_error" }); }
      render();
    }

    async function applyWatermark() {
      _vt("process_started");
      root.innerHTML = '<div class="progress-box"><strong>' + escapeHtml(t.processing) + "</strong></div>";
      try {
        var doc = await window.PDFLib.PDFDocument.load(pdfBytes);
        var colHex = { gray: "#737373", red: "#d91f33", blue: "#1f59d9", black: "#141414" };
        var text = (wmText || "COPY").trim();
        var wCanvas = document.createElement("canvas");
        var wCtx = wCanvas.getContext("2d");
        var pxSize = wmSize * 2;
        wCtx.font = "800 " + pxSize + "px -apple-system, BlinkMacSystemFont, Segoe UI, Arial, sans-serif";
        var metrics = wCtx.measureText(text);
        wCanvas.width = Math.max(40, Math.ceil(metrics.width + 60));
        wCanvas.height = Math.max(40, Math.ceil(pxSize * 1.6));
        wCtx.font = "800 " + pxSize + "px -apple-system, BlinkMacSystemFont, Segoe UI, Arial, sans-serif";
        wCtx.fillStyle = colHex[wmColor] || colHex.gray;
        wCtx.textAlign = "center";
        wCtx.textBaseline = "middle";
        wCtx.fillText(text, wCanvas.width / 2, wCanvas.height / 2);
        var wmPng = await doc.embedPng(wCanvas.toDataURL("image/png"));
        var drawW = wCanvas.width / 2;
        var drawH = wCanvas.height / 2;
        var pages = doc.getPages();
        pages.forEach(function (pg) {
          var size = pg.getSize();
          var maxW = size.width * 0.85;
          var sc = drawW > maxW ? (maxW / drawW) : 1;
          var rw = drawW * sc;
          var rh = drawH * sc;
          pg.drawImage(wmPng, {
            x: (size.width - rw) / 2,
            y: (size.height - rh) / 2,
            width: rw,
            height: rh,
            opacity: wmOpacity,
            rotate: window.PDFLib.degrees(35)
          });
        });
        var bytes = await doc.save();
        var blob = new Blob([bytes], { type: "application/pdf" });
        renderResultScreen(root, t, color, {
          url: URL.createObjectURL(blob),
          filename: fileObj.name.replace(/\.pdf$/i, "") + "-watermarked.pdf",
          meta: t.pageCountWord(totalPages) + " • " + formatBytes(blob.size),
          onReset: function () { fileObj = null; pdfBytes = null; render(); }
        });
      } catch (e) { errorMsg = t.errPdf; _vt("process_error", { error_code: "pdf_error" }); render(); }
    }

    async function applySignature() {
      _vt("process_started");
      if (!sigDataUrl) {
        errorMsg = t.errEmptySig;
        render();
        return;
      }
      root.innerHTML = '<div class="progress-box"><strong>' + escapeHtml(t.processing) + "</strong></div>";
      try {
        var doc = await window.PDFLib.PDFDocument.load(pdfBytes);
        var pngImg = await doc.embedPng(sigDataUrl);
        var pg = doc.getPage(targetPage - 1);
        var size = pg.getSize();
        var rot = ((pg.getRotation().angle || 0) % 360 + 360) % 360;
        var visW = (rot === 90 || rot === 270) ? size.height : size.width;
        var visH = (rot === 90 || rot === 270) ? size.width : size.height;
        var drawW = visW * sigWidthPct;
        var drawH = drawW * (pngImg.height / pngImg.width);
        var cx = sigX * visW;
        var cy = (1 - sigY) * visH;
        var pdfX = cx - drawW / 2;
        var pdfY = cy - drawH / 2;
        if (rot === 90) {
          // Visual size is (H x W). Center in user space: x = sigY * W, y = sigX * H
          var ucx90 = sigY * size.width;
          var ucy90 = sigX * size.height;
          pg.drawImage(pngImg, {
            x: ucx90 + drawH / 2,
            y: ucy90 - drawW / 2,
            width: drawW,
            height: drawH,
            rotate: window.PDFLib.degrees(90)
          });
        } else if (rot === 180) {
          var ucx180 = (1 - sigX) * size.width;
          var ucy180 = sigY * size.height;
          pg.drawImage(pngImg, {
            x: ucx180 + drawW / 2,
            y: ucy180 + drawH / 2,
            width: drawW,
            height: drawH,
            rotate: window.PDFLib.degrees(180)
          });
        } else if (rot === 270) {
          // Visual size is (H x W). Center in user space: x = (1 - sigY) * W, y = (1 - sigX) * H
          var ucx270 = (1 - sigY) * size.width;
          var ucy270 = (1 - sigX) * size.height;
          pg.drawImage(pngImg, {
            x: ucx270 - drawH / 2,
            y: ucy270 + drawW / 2,
            width: drawW,
            height: drawH,
            rotate: window.PDFLib.degrees(270)
          });
        } else {
          pg.drawImage(pngImg, { x: pdfX, y: pdfY, width: drawW, height: drawH });
        }
        var bytes = await doc.save();
        var blob = new Blob([bytes], { type: "application/pdf" });
        renderResultScreen(root, t, color, {
          url: URL.createObjectURL(blob),
          filename: fileObj.name.replace(/\.pdf$/i, "") + "-signed.pdf",
          meta: t.pageCountWord(totalPages) + " • " + formatBytes(blob.size),
          onReset: function () { fileObj = null; pdfBytes = null; sigDataUrl = ""; render(); }
        });
      } catch (e) { errorMsg = t.errPdf; _vt("process_error", { error_code: "pdf_error" }); render(); }
    }

    render();
  }

  // ==========================================================================
  // BOOTSTRAP TOOL WORKSPACE ON PAGE LOAD
  // ==========================================================================
  window.addEventListener("DOMContentLoaded", function () {
    var root = document.getElementById("tool-workspace");
    if (!root) return;
    var engine = root.getAttribute("data-engine");
    var locale = root.getAttribute("data-locale") === "pt" ? "pt" : "en";
    var color = root.getAttribute("data-color") || "rose";
    var preset = {};
    try { preset = JSON.parse(root.getAttribute("data-preset") || "{}"); } catch (e) {}
    window.__vfTool = engine;
    _vt("tool_open", { tool: engine, locale: locale });

    if (engine === "merge-organize") initMergeOrganize(root, locale, color, preset);
    else if (engine === "split") initSplit(root, locale, color, preset);
    else if (engine === "compress") initCompress(root, locale, color, preset);
    else if (engine === "image-to-pdf") initImageToPdf(root, locale, color, preset);
    else if (engine === "pdf-to-image") initPdfToImage(root, locale, color, preset);
    else if (engine === "sign-watermark") initSignWatermark(root, locale, color, preset);
  });
})();
