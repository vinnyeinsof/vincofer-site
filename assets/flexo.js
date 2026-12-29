/* ==========================================================================
   VINCOFER TOOLS — CALCULADORA DE Z / CLICHÊ (FLEXOGRAFIA)
   Matemática calibrada + Autopreenchimento + Exportação de Ficha em PDF
   ========================================================================== */
(function () {
  "use strict";

  var MACHINES = {
    "flexcon-250": {
      label: "Flexcon 250",
      pitch: 3.175,
      thickness: 1.14,
      tape: 0.38,
      tech: "5 Kodak 1,14 NX"
    },
    "reflexo-160": {
      label: "Reflexo 160 DP 26 27°",
      pitch: 3.1752,
      thickness: 1.70,
      tape: 0.38,
      tech: "5 Kodak 1,14 NX"
    },
    "custom": {
      label: "Personalizada / Outra",
      pitch: 3.175,
      thickness: 1.14,
      tape: 0.38,
      tech: "2 CRYSTAL XPS 1,14"
    }
  };

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function fmt(num, dec) {
    if (isNaN(num) || !isFinite(num)) return "0.00";
    return Number(num).toFixed(dec === undefined ? 2 : dec);
  }

  function initFlexo(root) {
    var pt = root.getAttribute("data-locale") === "pt";

    root.innerHTML =
      '<div class="flexo-section-title">' + (pt ? "1. Identificação do Trabalho" : "1. Job Details") + '</div>' +
      '<div class="option-grid">' +
      '  <div><label class="field-label">' + (pt ? "Título do trabalho" : "Job Title") + '</label><input id="fx-title" class="field-input" placeholder="' + (pt ? "Ex: Rótulo Garrafa 500ml" : "e.g. 500ml Bottle Label") + '"></div>' +
      '  <div><label class="field-label">' + (pt ? "Código do produto / ID" : "Product Code / ID") + '</label><input id="fx-code" class="field-input" placeholder="' + (pt ? "Ex: OS-2026-01" : "e.g. JOB-2026-01") + '"></div>' +
      '  <div><label class="field-label">' + (pt ? "Substrato / Material" : "Substrate / Material") + '</label><input id="fx-sub" class="field-input" placeholder="' + (pt ? "Ex: BOPP Branco / Couché" : "e.g. White BOPP / Matte") + '"></div>' +
      '</div>' +

      '<div class="flexo-section-title">' + (pt ? "2. Dimensões da Arte & Material (mm)" : "2. Artwork & Web Dimensions (mm)") + '</div>' +
      '<div class="option-grid">' +
      '  <div><label class="field-label">' + (pt ? "Largura da Arte (mm)" : "Artwork Width (mm)") + '</label><input id="fx-art-w" type="number" step="0.01" value="100.00" class="field-input"></div>' +
      '  <div><label class="field-label">' + (pt ? "Altura da Arte (mm)" : "Artwork Height (mm)") + '</label><input id="fx-art-h" type="number" step="0.01" value="50.00" class="field-input"></div>' +
      '  <div><label class="field-label">' + (pt ? "Largura do Material (mm)" : "Web Width (mm)") + '</label><input id="fx-mat-w" type="number" step="0.01" value="250.00" class="field-input"></div>' +
      '</div>' +

      '<div class="flexo-section-title">' + (pt ? "3. Máquina & Clichê" : "3. Press & Plate Setup") + '</div>' +
      '<div class="option-grid">' +
      '  <div><label class="field-label">' + (pt ? "Máquina" : "Press / Machine") + '</label>' +
      '    <select id="fx-machine" class="field-select">' +
      '      <option value="flexcon-250">Flexcon 250</option>' +
      '      <option value="reflexo-160">Reflexo 160 DP 26 27°</option>' +
      '      <option value="custom">' + (pt ? "Personalizada / Outra" : "Custom / Other") + '</option>' +
      '    </select></div>' +
      '  <div><label class="field-label">' + (pt ? "Camada" : "Print Side") + '</label>' +
      '    <select id="fx-layer" class="field-select">' +
      '      <option value="Interna">' + (pt ? "Interna" : "Reverse (Inside)") + '</option>' +
      '      <option value="Externa">' + (pt ? "Externa" : "Surface (Outside)") + '</option>' +
      '    </select></div>' +
      '  <div><label class="field-label">' + (pt ? "Espessura do Clichê (mm)" : "Plate Thickness (mm)") + '</label>' +
      '    <select id="fx-thick" class="field-select">' +
      '      <option value="1.14">1.14 mm</option>' +
      '      <option value="1.70">1.70 mm</option>' +
      '      <option value="2.54">2.54 mm</option>' +
      '      <option value="2.84">2.84 mm</option>' +
      '      <option value="3.94">3.94 mm</option>' +
      '    </select></div>' +
      '  <div><label class="field-label">' + (pt ? "Dupla face (mm)" : "Mounting Tape (mm)") + '</label>' +
      '    <select id="fx-tape" class="field-select">' +
      '      <option value="0.38">0.38 mm</option>' +
      '      <option value="0.50">0.50 mm</option>' +
      '      <option value="0.55">0.55 mm</option>' +
      '    </select></div>' +
      '  <div><label class="field-label">' + (pt ? "Tecnologia" : "Technology") + '</label>' +
      '    <select id="fx-tech" class="field-select">' +
      '      <option value="5 Kodak 1,14 NX">5 Kodak 1,14 NX</option>' +
      '      <option value="2 CRYSTAL XPS 1,14">2 CRYSTAL XPS 1,14</option>' +
      '      <option value="Digital Standard">Digital Standard</option>' +
      '    </select></div>' +
      '  <div><label class="field-label">' + (pt ? "Lineatura (l/cm)" : "Screen Ruling") + '</label>' +
      '    <select id="fx-lpi" class="field-select">' +
      '      <option value="48">48</option>' +
      '      <option value="52" selected>52</option>' +
      '      <option value="60">60</option>' +
      '      <option value="120">120 LPI</option>' +
      '      <option value="150">150 LPI</option>' +
      '    </select></div>' +
      '</div>' +

      '<div class="flexo-section-title">' + (pt ? "4. Cilindro Z, Passo & Montagem" : "4. Cylinder Z, Pitch & Step/Repeat") + '</div>' +
      '<div class="option-grid">' +
      '  <div><label class="field-label">Z (' + (pt ? "Dentes do cilindro" : "Gear Teeth") + ')</label><input id="fx-z" type="number" step="1" min="1" value="58" class="field-input"></div>' +
      '  <div><label class="field-label">' + (pt ? "Passo da engrenagem (mm)" : "Gear Pitch (mm)") + '</label>' +
      '    <select id="fx-pitch" class="field-select">' +
      '      <option value="3.175">1/8" — 3.175 mm</option>' +
      '      <option value="3.1752">1/8" Reflexo — 3.1752 mm</option>' +
      '      <option value="5">Métrico — 5.000 mm</option>' +
      '    </select></div>' +
      '  <div><label class="field-label">' + (pt ? "Qtd. Repetições (Auto = máx)" : "Repetitions (Auto = max)") + '</label><input id="fx-reps" type="number" min="1" step="1" class="field-input" value="3"></div>' +
      '  <div><label class="field-label">' + (pt ? "Qtd. Carreiras (Auto = máx)" : "Lanes Across (Auto = max)") + '</label><input id="fx-lanes" type="number" min="1" step="1" class="field-input" value="2"></div>' +
      '  <div><label class="field-label">' + (pt ? "Base poliéster (mm)" : "Polyester Base (mm)") + '</label><input id="fx-base" type="number" step="0.001" value="0.127" class="field-input"></div>' +
      '  <div><label class="field-label">' + (pt ? "Cores" : "Colors") + '</label><input id="fx-colors" class="field-input" placeholder="' + (pt ? "Ex: CMYK + Branco + Pantone 485C" : "e.g. CMYK + White + Pantone 485C") + '"></div>' +
      '</div>' +

      '<div class="flexo-checks">' +
      '  <label><input type="checkbox" id="fx-opt-amostra"> ' + (pt ? "Amostra" : "Sample") + '</label>' +
      '  <label><input type="checkbox" id="fx-opt-cameron"> Cameron</label>' +
      '  <label><input type="checkbox" id="fx-opt-foto" checked> ' + (pt ? "Fotocélula" : "Eye Mark") + '</label>' +
      '  <label><input type="checkbox" id="fx-opt-micro"> ' + (pt ? "Microponto" : "Microdot") + '</label>' +
      '</div>' +

      '<div style="margin-top:14px"><label class="field-label">' + (pt ? "Observações" : "Notes") + '</label><input id="fx-notes" class="field-input" placeholder="' + (pt ? "Ex: Sangria de 2mm, verniz fosco..." : "e.g. 2mm bleed, matte varnish...") + '"></div>' +

      '<div class="flexo-section-title" style="margin-top:24px">' + (pt ? "Resultados Calculados Automaticamente" : "Auto-Calculated Results") + '</div>' +
      '<div class="stat-grid">' +
      '  <div class="stat-card flexo-stat-highlight"><span id="r-desenv" class="stat-val">184.15 mm</span><span class="stat-lbl">' + (pt ? "Desenvolvimento" : "Repeat / Dev.") + '</span></div>' +
      '  <div class="stat-card flexo-stat-highlight"><span id="r-fech" class="stat-val">177.79 mm</span><span class="stat-lbl">' + (pt ? "Fechamento (Arte)" : "Distorted Length") + '</span></div>' +
      '  <div class="stat-card"><span id="r-dist" class="stat-val">96.54%</span><span class="stat-lbl">' + (pt ? "Fator Distorção" : "Distortion %") + '</span></div>' +
      '  <div class="stat-card"><span id="r-k" class="stat-val">6.36 mm</span><span class="stat-lbl">K (2π × (e − b))</span></div>' +
      '</div>' +
      '<div class="stat-grid">' +
      '  <div class="stat-card"><span id="r-max-reps" class="stat-val">3</span><span class="stat-lbl">' + (pt ? "Máx. Repetições no Z" : "Max Reps on Z") + '</span></div>' +
      '  <div class="stat-card"><span id="r-gap-rep" class="stat-val">11.38 mm</span><span class="stat-lbl">' + (pt ? "Entre Repetições" : "Gap (Repeat)") + '</span></div>' +
      '  <div class="stat-card"><span id="r-max-lanes" class="stat-val">2</span><span class="stat-lbl">' + (pt ? "Máx. Carreiras" : "Max Lanes") + '</span></div>' +
      '  <div class="stat-card"><span id="r-gap-lane" class="stat-val">25.00 mm</span><span class="stat-lbl">' + (pt ? "Entre Carreiras" : "Gap (Lanes)") + '</span></div>' +
      '</div>' +
      '<div id="fx-warn"></div>' +

      '<div class="action-footer">' +
      '  <button id="fx-auto-btn" type="button" class="btn btn-outline">' + (pt ? "Usar Máx. Rep. e Carreiras" : "Auto-Fill Max Reps & Lanes") + '</button>' +
      '  <button id="fx-pdf-btn" type="button" class="btn btn-lg btn-indigo">' + (pt ? "Baixar Ficha Técnica (PDF)" : "Download Spec Sheet (PDF)") + '</button>' +
      '</div>';

    var lastCalc = {};

    function compute(autoFillCounts) {
      var artW = parseFloat(document.getElementById("fx-art-w").value) || 0;
      var artH = parseFloat(document.getElementById("fx-art-h").value) || 0;
      var matW = parseFloat(document.getElementById("fx-mat-w").value) || 0;
      var thick = parseFloat(document.getElementById("fx-thick").value) || 1.14;
      var base = parseFloat(document.getElementById("fx-base").value) || 0.127;
      var z = parseFloat(document.getElementById("fx-z").value) || 0;
      var pitch = parseFloat(document.getElementById("fx-pitch").value) || 3.175;

      var desenv = z * pitch;
      var k = 2 * Math.PI * Math.max(0, thick - base);
      var fech = Math.max(0, desenv - k);
      var distPct = desenv > 0 ? (fech / desenv) * 100 : 100;

      var maxReps = (artH > 0 && desenv > 0) ? Math.floor(desenv / artH) : 0;
      var maxLanes = (artW > 0 && matW > 0) ? Math.floor(matW / artW) : 0;

      var repsEl = document.getElementById("fx-reps");
      var lanesEl = document.getElementById("fx-lanes");
      if (autoFillCounts) {
        if (maxReps > 0) repsEl.value = maxReps;
        if (maxLanes > 0) lanesEl.value = maxLanes;
      }

      var reps = parseInt(repsEl.value, 10) || (maxReps || 1);
      var lanes = parseInt(lanesEl.value, 10) || (maxLanes || 1);

      var gapRep = (reps > 0 && desenv > 0) ? (desenv / reps) - artH : 0;
      var gapLane = (lanes > 0 && matW > 0) ? (matW - (lanes * artW)) / lanes : 0;

      document.getElementById("r-desenv").textContent = fmt(desenv) + " mm";
      document.getElementById("r-fech").textContent = fmt(fech) + " mm";
      document.getElementById("r-dist").textContent = fmt(distPct) + "%";
      document.getElementById("r-k").textContent = fmt(k) + " mm";
      document.getElementById("r-max-reps").textContent = String(maxReps);
      document.getElementById("r-gap-rep").textContent = fmt(gapRep) + " mm";
      document.getElementById("r-max-lanes").textContent = String(maxLanes);
      document.getElementById("r-gap-lane").textContent = fmt(gapLane) + " mm";

      var warnEl = document.getElementById("fx-warn");
      var warns = [];
      if (gapRep < 0) warns.push(pt ? "As repetições escolhidas ultrapassam o desenvolvimento do cilindro Z." : "Selected repetitions exceed cylinder repeat length.");
      if (matW > 0 && gapLane < 0) warns.push(pt ? "As carreiras escolhidas ultrapassam a largura do material." : "Selected lanes exceed web width.");
      warnEl.innerHTML = warns.length ? '<div class="flexo-alert">' + warns.join(" ") + '</div>' : "";

      lastCalc = {
        artW: artW, artH: artH, matW: matW, thick: thick, base: base, z: z, pitch: pitch,
        desenv: desenv, k: k, fech: fech, distPct: distPct,
        reps: reps, maxReps: maxReps, gapRep: gapRep,
        lanes: lanes, maxLanes: maxLanes, gapLane: gapLane
      };
    }

    document.getElementById("fx-machine").addEventListener("change", function (e) {
      var m = MACHINES[e.target.value];
      if (!m) return;
      document.getElementById("fx-pitch").value = String(m.pitch);
      document.getElementById("fx-thick").value = fmt(m.thickness, 2);
      document.getElementById("fx-tape").value = fmt(m.tape, 2);
      document.getElementById("fx-tech").value = m.tech;
      compute(false);
    });

    ["fx-z", "fx-art-h", "fx-art-w", "fx-mat-w", "fx-pitch"].forEach(function (id) {
      document.getElementById(id).addEventListener("input", function () { compute(true); });
    });
    ["fx-thick", "fx-base", "fx-reps", "fx-lanes"].forEach(function (id) {
      document.getElementById(id).addEventListener("input", function () { compute(false); });
    });

    document.getElementById("fx-auto-btn").addEventListener("click", function () { compute(true); });
    document.getElementById("fx-pdf-btn").addEventListener("click", exportPdfReport);

    async function exportPdfReport() {
      compute(false);
      var btn = document.getElementById("fx-pdf-btn");
      var origLabel = btn.textContent;
      btn.textContent = pt ? "Gerando PDF..." : "Generating PDF...";
      btn.disabled = true;

      try {
        var doc = await window.PDFLib.PDFDocument.create();
        var page = doc.addPage([595.28, 841.89]); // A4
        var font = await doc.embedFont(window.PDFLib.StandardFonts.Helvetica);
        var bold = await doc.embedFont(window.PDFLib.StandardFonts.HelveticaBold);
        var W = 595.28, y = 795;

        function drawLine(label, value, colX, rowY, isBoldVal) {
          page.drawText(String(label), { x: colX, y: rowY, size: 9, font: bold, color: window.PDFLib.rgb(0.35, 0.4, 0.48) });
          page.drawText(String(value || "-"), { x: colX, y: rowY - 14, size: 11, font: isBoldVal ? bold : font, color: window.PDFLib.rgb(0.06, 0.09, 0.16) });
        }

        // Clean safe ASCII fallback for Helvetica standard PDF font
        function safePdf(s) {
          return String(s || "-").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x20-\x7E]/g, " ");
        }

        // Header bar
        page.drawRectangle({ x: 36, y: 748, width: W - 72, height: 60, color: window.PDFLib.rgb(0.06, 0.09, 0.16) });
        page.drawText("VINCOFER TOOLS", { x: 52, y: 782, size: 16, font: bold, color: window.PDFLib.rgb(1, 1, 1) });
        page.drawText(pt ? "FICHA TECNICA - CALCULO DE Z / CLICHE (FLEXOGRAFIA)" : "FLEXOGRAPHY Z / PLATE SPECIFICATION SHEET", { x: 52, y: 763, size: 10, font: font, color: window.PDFLib.rgb(0.8, 0.85, 0.92) });

        var dt = new Date();
        var dtStr = dt.toLocaleDateString(pt ? "pt-BR" : "en-US") + " " + dt.toLocaleTimeString(pt ? "pt-BR" : "en-US", { hour: "2-digit", minute: "2-digit" });
        page.drawText(dtStr, { x: W - 150, y: 782, size: 9, font: font, color: window.PDFLib.rgb(0.8, 0.85, 0.92) });

        y = 716;
        page.drawText(pt ? "IDENTIFICACAO DO TRABALHO" : "JOB DETAILS", { x: 36, y: y, size: 10, font: bold, color: window.PDFLib.rgb(0.31, 0.27, 0.9) });
        y -= 10;
        page.drawLine({ start: { x: 36, y: y }, end: { x: W - 36, y: y }, thickness: 0.7, color: window.PDFLib.rgb(0.85, 0.88, 0.92) });
        y -= 20;

        drawLine(pt ? "TITULO" : "JOB TITLE", safePdf(document.getElementById("fx-title").value || "-"), 36, y, true);
        drawLine(pt ? "CODIGO / ID" : "CODE / ID", safePdf(document.getElementById("fx-code").value || "-"), 280, y, false);
        drawLine("SUBSTRATO", safePdf(document.getElementById("fx-sub").value || "-"), 420, y, false);

        y -= 50;
        page.drawText(pt ? "CONFIGURACAO DE MAQUINA & CLICHE" : "PRESS & PLATE SETUP", { x: 36, y: y, size: 10, font: bold, color: window.PDFLib.rgb(0.31, 0.27, 0.9) });
        y -= 10;
        page.drawLine({ start: { x: 36, y: y }, end: { x: W - 36, y: y }, thickness: 0.7, color: window.PDFLib.rgb(0.85, 0.88, 0.92) });
        y -= 20;

        var mSel = document.getElementById("fx-machine");
        drawLine(pt ? "MAQUINA" : "MACHINE", safePdf(mSel.options[mSel.selectedIndex].text), 36, y, true);
        drawLine(pt ? "CAMADA" : "LAYER", safePdf(document.getElementById("fx-layer").value), 220, y, false);
        drawLine(pt ? "ESPESSURA" : "THICKNESS", fmt(lastCalc.thick) + " mm", 330, y, false);
        drawLine(pt ? "DUPLA FACE" : "TAPE", document.getElementById("fx-tape").value + " mm", 445, y, false);

        y -= 42;
        drawLine(pt ? "TECNOLOGIA" : "TECHNOLOGY", safePdf(document.getElementById("fx-tech").value), 36, y, false);
        drawLine(pt ? "LINEATURA" : "SCREEN", safePdf(document.getElementById("fx-lpi").value), 220, y, false);
        drawLine(pt ? "BASE POLIESTER" : "BASE", fmt(lastCalc.base, 3) + " mm", 330, y, false);
        drawLine(pt ? "PASSO" : "PITCH", fmt(lastCalc.pitch, 4) + " mm", 445, y, false);

        y -= 50;
        page.drawText(pt ? "RESULTADOS DE Z, DESENVOLVIMENTO & FECHAMENTO" : "Z, REPEAT & DISTORTION RESULTS", { x: 36, y: y, size: 10, font: bold, color: window.PDFLib.rgb(0.31, 0.27, 0.9) });
        y -= 10;
        page.drawRectangle({ x: 36, y: y - 78, width: W - 72, height: 74, color: window.PDFLib.rgb(0.93, 0.95, 1.0), borderColor: window.PDFLib.rgb(0.31, 0.27, 0.9), borderWidth: 1 });

        drawLine("Z", String(lastCalc.z), 52, y - 22, true);
        drawLine(pt ? "DESENVOLVIMENTO" : "REPEAT LENGTH", fmt(lastCalc.desenv) + " mm", 140, y - 22, true);
        drawLine(pt ? "FECHAMENTO (ARTE)" : "DISTORTED LENGTH", fmt(lastCalc.fech) + " mm", 295, y - 22, true);
        drawLine(pt ? "FATOR DISTORCAO" : "DISTORTION", fmt(lastCalc.distPct) + "%", 445, y - 22, true);

        drawLine(pt ? "K = 2pi*(e-b)" : "K = 2pi*(e-b)", fmt(lastCalc.k) + " mm", 52, y - 58, false);
        drawLine(pt ? "ARTE (L x A)" : "ARTWORK (W x H)", fmt(lastCalc.artW) + " x " + fmt(lastCalc.artH) + " mm", 140, y - 58, false);
        drawLine(pt ? "LARG. MATERIAL" : "WEB WIDTH", fmt(lastCalc.matW) + " mm", 295, y - 58, false);
        drawLine(pt ? "TOTAL ETIQ./VOLTA" : "TOTAL / REV", String(lastCalc.reps * lastCalc.lanes), 445, y - 58, true);

        y -= 110;
        drawLine(pt ? "REPETICOES / MAX" : "REPS / MAX", lastCalc.reps + " / " + lastCalc.maxReps, 36, y, true);
        drawLine(pt ? "ENTRE REPETICOES" : "REPEAT GAP", fmt(lastCalc.gapRep) + " mm", 170, y, true);
        drawLine(pt ? "CARREIRAS / MAX" : "LANES / MAX", lastCalc.lanes + " / " + lastCalc.maxLanes, 315, y, true);
        drawLine(pt ? "ENTRE CARREIRAS" : "LANE GAP", fmt(lastCalc.gapLane) + " mm", 445, y, true);

        y -= 50;
        drawLine(pt ? "CORES" : "COLORS", safePdf(document.getElementById("fx-colors").value || "-"), 36, y, false);

        var opts = [];
        if (document.getElementById("fx-opt-amostra").checked) opts.push("Amostra");
        if (document.getElementById("fx-opt-cameron").checked) opts.push("Cameron");
        if (document.getElementById("fx-opt-foto").checked) opts.push("Fotocelula");
        if (document.getElementById("fx-opt-micro").checked) opts.push("Microponto");
        y -= 42;
        drawLine(pt ? "MARCACOES" : "MARKS", opts.length ? opts.join(", ") : "-", 36, y, false);

        y -= 42;
        drawLine(pt ? "OBSERVACOES" : "NOTES", safePdf(document.getElementById("fx-notes").value || "-"), 36, y, false);

        // Footer
        page.drawLine({ start: { x: 36, y: 54 }, end: { x: W - 36, y: 54 }, thickness: 0.5, color: window.PDFLib.rgb(0.8, 0.84, 0.88) });
        page.drawText("Gerado localmente em vincofer.com - Calculo matematico padrao de flexografia (base poliester 0.127 mm).", { x: 36, y: 38, size: 8.5, font: font, color: window.PDFLib.rgb(0.45, 0.5, 0.58) });

        var bytes = await doc.save();
        var blob = new Blob([bytes], { type: "application/pdf" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        var slugTitle = (document.getElementById("fx-code").value || "ficha-z-" + lastCalc.z).toLowerCase().replace(/[^a-z0-9]+/g, "-");
        a.download = "vincofer-" + slugTitle + ".pdf";
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 200);
      } catch (err) {
        alert(pt ? "Erro ao gerar o PDF." : "Failed to generate PDF.");
      } finally {
        btn.textContent = origLabel;
        btn.disabled = false;
      }
    }

    compute(true);
  }

  window.addEventListener("DOMContentLoaded", function () {
    var root = document.getElementById("flexo-workspace");
    if (root) initFlexo(root);
  });
})();
