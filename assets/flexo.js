/* ==========================================================================
   VINCOFER TOOLS — CALCULADORA DE Z / CLICHÊ (v7 — Pré-cadastro + Tela Limpa)
   Salva suas máquinas no navegador (localStorage) para não redigitar nada.
   ========================================================================== */
(function () {
  "use strict";

  var STORAGE_KEY = "vf_flexo_machine_v1";

  var PRESETS = {
    "flexcon-250": {
      name: "Flexcon 250",
      pitch: 3.175,
      thickness: 1.14,
      tape: 0.38,
      base: 0.127,
      layer: "Interna",
      tech: "5 Kodak 1,14 NX",
      lpi: "52",
      matW: 250
    },
    "reflexo-160": {
      name: "Reflexo 160 DP 26 27°",
      pitch: 3.1752,
      thickness: 1.70,
      tape: 0.38,
      base: 0.127,
      layer: "Interna",
      tech: "5 Kodak 1,14 NX",
      lpi: "52",
      matW: 160
    },
    "custom": {
      name: "Minha Máquina",
      pitch: 3.175,
      thickness: 1.14,
      tape: 0.38,
      base: 0.127,
      layer: "Interna",
      tech: "2 CRYSTAL XPS 1,14",
      lpi: "52",
      matW: 250
    }
  };

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function fmt(n, d) {
    if (isNaN(n) || !isFinite(n)) return "0.00";
    return Number(n).toFixed(d === undefined ? 2 : d);
  }
  function loadSavedMachine() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function saveMachine(m) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(m)); } catch (e) {}
  }

  function initFlexo(root) {
    var pt = root.getAttribute("data-locale") === "pt";
    var machine = loadSavedMachine();
    var step = machine ? "calc" : "setup";
    var colors = [];
    var lastCalc = {};

    // ======================================================================
    // STEP 1: PRÉ-CADASTRO RÁPIDO DA MÁQUINA
    // ======================================================================
    function renderSetup() {
      var cur = machine || Object.assign({}, PRESETS["flexcon-250"]);
      var selectedKey = "flexcon-250";
      if (cur.name === PRESETS["reflexo-160"].name) selectedKey = "reflexo-160";
      else if (cur.name !== PRESETS["flexcon-250"].name) selectedKey = "custom";

      root.innerHTML =
        '<div style="max-width:720px;margin:0 auto">' +
        '  <h2 style="margin:0 0 6px;font-size:20px;font-weight:800">' + (pt ? "Configure sua máquina uma única vez" : "Set up your press once") + '</h2>' +
        '  <p style="margin:0 0 18px;font-size:14px;color:var(--text-muted)">' + (pt ? "Escolha um modelo pronto ou personalize abaixo. Isso fica salvo no seu navegador para as próximas contas." : "Pick a ready preset or customize below. Saved locally in your browser for future jobs.") + '</p>' +

        '  <div class="fx-preset-grid">' +
        '    <div class="fx-preset-card ' + (selectedKey === "flexcon-250" ? "selected" : "") + '" data-pk="flexcon-250"><strong>Flexcon 250</strong><span>1/8" (3,175 mm) • Clichê 1,14 • DF 0,38</span></div>' +
        '    <div class="fx-preset-card ' + (selectedKey === "reflexo-160" ? "selected" : "") + '" data-pk="reflexo-160"><strong>Reflexo 160 DP 26 27°</strong><span>1/8" (3,1752 mm) • Clichê 1,70 • DF 0,38</span></div>' +
        '    <div class="fx-preset-card ' + (selectedKey === "custom" ? "selected" : "") + '" data-pk="custom"><strong>' + (pt ? "Outra máquina" : "Custom press") + '</strong><span>' + (pt ? "Personalize passo, espessura e dupla face" : "Customize pitch, thickness & tape") + '</span></div>' +
        '  </div>' +

        '  <div class="fx-row fx-cols-2" style="margin-top:16px">' +
        '    <div><label class="field-label">' + (pt ? "Nome da máquina" : "Press name") + '</label><input id="st-name" class="field-input" value="' + esc(cur.name) + '"></div>' +
        '    <div><label class="field-label">' + (pt ? "Largura padrão do material (mm)" : "Default web width (mm)") + '</label><input id="st-matw" type="number" step="0.1" class="field-input" value="' + esc(cur.matW) + '"></div>' +
        '  </div>' +

        '  <details class="fx-details">' +
        '    <summary>' + (pt ? "Ajustes técnicos avançados (espessura, passo, tecnologia) ▾" : "Advanced technical settings (thickness, pitch, tech) ▾") + '</summary>' +
        '    <div class="fx-details-body">' +
        '      <div class="fx-row fx-cols-3">' +
        '        <div><label class="field-label">' + (pt ? "Espessura clichê (mm)" : "Plate thickness (mm)") + '</label><select id="st-thick" class="field-select">' +
        '          <option value="1.14"' + (Number(cur.thickness) === 1.14 ? " selected" : "") + '>1.14 mm</option>' +
        '          <option value="1.70"' + (Number(cur.thickness) === 1.70 ? " selected" : "") + '>1.70 mm</option>' +
        '          <option value="2.54"' + (Number(cur.thickness) === 2.54 ? " selected" : "") + '>2.54 mm</option>' +
        '          <option value="2.84"' + (Number(cur.thickness) === 2.84 ? " selected" : "") + '>2.84 mm</option>' +
        '        </select></div>' +
        '        <div><label class="field-label">' + (pt ? "Dupla face (mm)" : "Mounting tape (mm)") + '</label><select id="st-tape" class="field-select">' +
        '          <option value="0.38"' + (Number(cur.tape) === 0.38 ? " selected" : "") + '>0.38 mm</option>' +
        '          <option value="0.50"' + (Number(cur.tape) === 0.50 ? " selected" : "") + '>0.50 mm</option>' +
        '          <option value="0.55"' + (Number(cur.tape) === 0.55 ? " selected" : "") + '>0.55 mm</option>' +
        '        </select></div>' +
        '        <div><label class="field-label">' + (pt ? "Passo (mm)" : "Gear pitch (mm)") + '</label><select id="st-pitch" class="field-select">' +
        '          <option value="3.175"' + (Number(cur.pitch) === 3.175 ? " selected" : "") + '>1/8" — 3.175 mm</option>' +
        '          <option value="3.1752"' + (Number(cur.pitch) === 3.1752 ? " selected" : "") + '>1/8" Reflexo — 3.1752</option>' +
        '          <option value="5"' + (Number(cur.pitch) === 5 ? " selected" : "") + '>Métrico — 5.000 mm</option>' +
        '        </select></div>' +
        '      </div>' +
        '      <div class="fx-row fx-cols-3">' +
        '        <div><label class="field-label">' + (pt ? "Camada" : "Layer") + '</label><select id="st-layer" class="field-select">' +
        '          <option value="Interna"' + (cur.layer === "Interna" ? " selected" : "") + '>' + (pt ? "Interna" : "Inside") + '</option>' +
        '          <option value="Externa"' + (cur.layer === "Externa" ? " selected" : "") + '>' + (pt ? "Externa" : "Outside") + '</option>' +
        '        </select></div>' +
        '        <div><label class="field-label">' + (pt ? "Tecnologia" : "Technology") + '</label><select id="st-tech" class="field-select">' +
        '          <option value="5 Kodak 1,14 NX"' + (cur.tech === "5 Kodak 1,14 NX" ? " selected" : "") + '>5 Kodak 1,14 NX</option>' +
        '          <option value="2 CRYSTAL XPS 1,14"' + (cur.tech === "2 CRYSTAL XPS 1,14" ? " selected" : "") + '>2 CRYSTAL XPS 1,14</option>' +
        '          <option value="Digital Standard"' + (cur.tech === "Digital Standard" ? " selected" : "") + '>Digital Standard</option>' +
        '        </select></div>' +
        '        <div><label class="field-label">' + (pt ? "Lineatura" : "Line screen") + '</label><select id="st-lpi" class="field-select">' +
        '          <option value="48"' + (cur.lpi === "48" ? " selected" : "") + '>48</option>' +
        '          <option value="52"' + (cur.lpi === "52" ? " selected" : "") + '>52</option>' +
        '          <option value="60"' + (cur.lpi === "60" ? " selected" : "") + '>60</option>' +
        '        </select></div>' +
        '      </div>' +
        '    </div>' +
        '  </details>' +

        '  <div class="action-footer" style="border-top:none;padding-top:12px">' +
        '    <button id="st-save" type="button" class="btn btn-lg btn-indigo">' + (pt ? "Salvar e ir para o cálculo" : "Save & open calculator") + '</button>' +
        '  </div>' +
        '</div>';

      root.querySelectorAll(".fx-preset-card").forEach(function (card) {
        card.onclick = function () {
          var key = card.getAttribute("data-pk");
          var p = PRESETS[key];
          root.querySelectorAll(".fx-preset-card").forEach(function (c) { c.classList.remove("selected"); });
          card.classList.add("selected");
          document.getElementById("st-name").value = p.name;
          document.getElementById("st-matw").value = p.matW;
          document.getElementById("st-thick").value = fmt(p.thickness, 2);
          document.getElementById("st-tape").value = fmt(p.tape, 2);
          document.getElementById("st-pitch").value = String(p.pitch);
          document.getElementById("st-layer").value = p.layer;
          document.getElementById("st-tech").value = p.tech;
          document.getElementById("st-lpi").value = p.lpi;
        };
      });

      document.getElementById("st-save").onclick = function () {
        machine = {
          name: document.getElementById("st-name").value.trim() || "Minha Máquina",
          matW: parseFloat(document.getElementById("st-matw").value) || 250,
          thickness: parseFloat(document.getElementById("st-thick").value) || 1.14,
          tape: parseFloat(document.getElementById("st-tape").value) || 0.38,
          pitch: parseFloat(document.getElementById("st-pitch").value) || 3.175,
          base: 0.127,
          layer: document.getElementById("st-layer").value,
          tech: document.getElementById("st-tech").value,
          lpi: document.getElementById("st-lpi").value
        };
        saveMachine(machine);
        step = "calc";
        renderCalc();
      };
    }

    // ======================================================================
    // STEP 2: TELA LIMPA DE CÁLCULO (IGUAL AO SISTEMA DA GRÁFICA)
    // ======================================================================
    function renderCalc() {
      root.innerHTML =
        '<div class="fx-topbar">' +
        '  <div class="fx-machine-summary">' +
        '    <strong>' + esc(machine.name) + '</strong> • ' +
        '    ' + fmt(machine.thickness, 2) + ' mm • DF ' + fmt(machine.tape, 2) + ' • Passo ' + machine.pitch + ' • ' + esc(machine.tech) +
        '  </div>' +
        '  <button id="fx-edit-machine" type="button" class="btn btn-sm btn-outline">' + (pt ? "Trocar / Editar máquina" : "Change press") + '</button>' +
        '</div>' +

        '<div class="fx-row fx-cols-2">' +
        '  <div><label class="field-label">' + (pt ? "Título do trabalho" : "Job title") + '</label><input id="fx-title" class="field-input" placeholder="' + (pt ? "Ex: Rótulo Garrafa 500ml" : "e.g. Bottle Label 500ml") + '"></div>' +
        '  <div><label class="field-label">' + (pt ? "Código / Substrato" : "Code / Substrate") + '</label><input id="fx-sub" class="field-input" placeholder="' + (pt ? "Ex: OS-124 • BOPP Branco" : "e.g. JOB-124 • White BOPP") + '"></div>' +
        '</div>' +

        '<div class="fx-row fx-cols-3">' +
        '  <div><label class="field-label">' + (pt ? "Largura da Arte" : "Artwork Width") + '</label><div class="fx-unit-wrap"><span class="fx-unit-tag">mm</span><input id="fx-art-w" type="number" step="0.01" value="100.00"></div></div>' +
        '  <div><label class="field-label">' + (pt ? "Altura da Arte" : "Artwork Height") + '</label><div class="fx-unit-wrap"><span class="fx-unit-tag">mm</span><input id="fx-art-h" type="number" step="0.01" value="50.00"></div></div>' +
        '  <div><label class="field-label">' + (pt ? "Largura material" : "Web Width") + '</label><div class="fx-unit-wrap"><span class="fx-unit-tag">mm</span><input id="fx-mat-w" type="number" step="0.01" value="' + fmt(machine.matW, 2) + '"></div></div>' +
        '</div>' +

        '<div class="fx-row fx-cols-3">' +
        '  <div><label class="field-label">Z (' + (pt ? "dentes" : "teeth") + ')*</label><input id="fx-z" type="number" min="1" step="1" class="field-input" value="58"></div>' +
        '  <div><label class="field-label">' + (pt ? "Desenvolvimento" : "Repeat Length") + '</label><div class="fx-unit-wrap"><span class="fx-unit-tag">mm</span><input id="fx-dev-ro" type="text" readonly></div></div>' +
        '  <div><label class="field-label">' + (pt ? "Fechamento" : "Distorted Length") + '</label><div class="fx-unit-wrap"><span class="fx-unit-tag">mm</span><input id="fx-fech-ro" type="text" readonly></div></div>' +
        '</div>' +

        '<div class="fx-result-bar">' +
        '  <div class="fx-result-pill"><strong id="p-dist">96.54%</strong><span>' + (pt ? "Fator distorção" : "Distortion %") + '</span></div>' +
        '  <div class="fx-result-pill"><strong id="p-max-rep">3</strong><span>' + (pt ? "Máx. repetições" : "Max reps") + '</span></div>' +
        '  <div class="fx-result-pill"><strong id="p-gap-rep">11.38 mm</strong><span>' + (pt ? "Entre repetições" : "Repeat gap") + '</span></div>' +
        '  <div class="fx-result-pill"><strong id="p-gap-lane">25.00 mm</strong><span>' + (pt ? "Entre carreiras" : "Lane gap") + '</span></div>' +
        '</div>' +

        '<div class="fx-row fx-cols-4">' +
        '  <div><label class="field-label">' + (pt ? "Qtd. repetições" : "Repetitions") + '</label><input id="fx-reps" type="number" min="1" step="1" class="field-input" value="3"></div>' +
        '  <div><label class="field-label">' + (pt ? "Entre repetições" : "Repeat gap") + '</label><div class="fx-unit-wrap"><span class="fx-unit-tag">mm</span><input id="fx-gapr-ro" type="text" readonly></div></div>' +
        '  <div><label class="field-label">' + (pt ? "Qtd. carreiras" : "Lanes") + '</label><input id="fx-lanes" type="number" min="1" step="1" class="field-input" value="2"></div>' +
        '  <div><label class="field-label">' + (pt ? "Entre carreiras" : "Lane gap") + '</label><div class="fx-unit-wrap"><span class="fx-unit-tag">mm</span><input id="fx-gapl-ro" type="text" readonly></div></div>' +
        '</div>' +
        '<div id="fx-warn"></div>' +

        '<div style="margin-top:14px">' +
        '  <label class="field-label">' + (pt ? "Cores" : "Colors") + '</label>' +
        '  <div class="fx-color-add-row">' +
        '    <input id="fx-color-in" class="field-input" placeholder="' + (pt ? "Digite uma cor (ex: Pantone 485C, Branco)" : "Type a color (e.g. Pantone 485C, White)") + '">' +
        '    <button id="fx-add-color" type="button" class="btn btn-sm btn-outline">+ ' + (pt ? "Adicionar" : "Add") + '</button>' +
        '    <button id="fx-add-cmyk" type="button" class="btn btn-sm btn-outline">+ CMYK</button>' +
        '  </div>' +
        '  <div id="fx-color-list" class="fx-color-tags"></div>' +
        '</div>' +

        '<div class="flexo-checks" style="margin-top:16px">' +
        '  <label><input type="checkbox" id="fx-opt-amostra"> ' + (pt ? "Amostra" : "Sample") + '</label>' +
        '  <label><input type="checkbox" id="fx-opt-cameron"> Cameron</label>' +
        '  <label><input type="checkbox" id="fx-opt-foto" checked> ' + (pt ? "Fotocélula" : "Eye Mark") + '</label>' +
        '  <label><input type="checkbox" id="fx-opt-micro"> ' + (pt ? "Microponto" : "Microdot") + '</label>' +
        '</div>' +

        '<div style="margin-top:14px"><label class="field-label">' + (pt ? "Observações" : "Notes") + '</label><input id="fx-notes" class="field-input" placeholder="' + (pt ? "Sangria, verniz, observações para a gráfica..." : "Bleed, varnish, press notes...") + '"></div>' +

        '<div class="action-footer">' +
        '  <button id="fx-pdf-btn" type="button" class="btn btn-lg btn-indigo">' + (pt ? "Baixar Ficha Técnica (PDF)" : "Download Spec Sheet (PDF)") + '</button>' +
        '</div>';

      function renderColors() {
        var box = document.getElementById("fx-color-list");
        box.innerHTML = colors.map(function (c, i) {
          return '<span class="fx-color-tag">' + esc(c) + ' <button type="button" data-ci="' + i + '">×</button></span>';
        }).join("");
        box.querySelectorAll("button").forEach(function (b) {
          b.onclick = function () {
            colors.splice(parseInt(b.getAttribute("data-ci"), 10), 1);
            renderColors();
          };
        });
      }

      function compute(autoMax) {
        var artW = parseFloat(document.getElementById("fx-art-w").value) || 0;
        var artH = parseFloat(document.getElementById("fx-art-h").value) || 0;
        var matW = parseFloat(document.getElementById("fx-mat-w").value) || 0;
        var z = parseFloat(document.getElementById("fx-z").value) || 0;
        var pitch = Number(machine.pitch) || 3.175;
        var thick = Number(machine.thickness) || 1.14;
        var base = Number(machine.base) || 0.127;

        var desenv = z * pitch;
        var k = 2 * Math.PI * Math.max(0, thick - base);
        var fech = Math.max(0, desenv - k);
        var distPct = desenv > 0 ? (fech / desenv) * 100 : 100;

        var maxReps = (artH > 0 && desenv > 0) ? Math.floor(desenv / artH) : 0;
        var maxLanes = (artW > 0 && matW > 0) ? Math.floor(matW / artW) : 0;

        var repsEl = document.getElementById("fx-reps");
        var lanesEl = document.getElementById("fx-lanes");
        if (autoMax) {
          if (maxReps > 0) repsEl.value = maxReps;
          if (maxLanes > 0) lanesEl.value = maxLanes;
        }
        var reps = parseInt(repsEl.value, 10) || (maxReps || 1);
        var lanes = parseInt(lanesEl.value, 10) || (maxLanes || 1);
        var gapRep = (reps > 0 && desenv > 0) ? (desenv / reps) - artH : 0;
        var gapLane = (lanes > 0 && matW > 0) ? (matW - (lanes * artW)) / lanes : 0;

        document.getElementById("fx-dev-ro").value = fmt(desenv);
        document.getElementById("fx-fech-ro").value = fmt(fech);
        document.getElementById("fx-gapr-ro").value = fmt(gapRep);
        document.getElementById("fx-gapl-ro").value = fmt(gapLane);

        document.getElementById("p-dist").textContent = fmt(distPct) + "%";
        document.getElementById("p-max-rep").textContent = String(maxReps);
        document.getElementById("p-gap-rep").textContent = fmt(gapRep) + " mm";
        document.getElementById("p-gap-lane").textContent = fmt(gapLane) + " mm";

        var warns = [];
        if (gapRep < 0) warns.push(pt ? "Repetições ultrapassam o desenvolvimento do cilindro Z." : "Repetitions exceed cylinder repeat length.");
        if (matW > 0 && gapLane < 0) warns.push(pt ? "Carreiras ultrapassam a largura do material." : "Lanes exceed web width.");
        document.getElementById("fx-warn").innerHTML = warns.length ? '<div class="flexo-alert">' + warns.join(" ") + '</div>' : "";

        lastCalc = {
          artW: artW, artH: artH, matW: matW, z: z, pitch: pitch, thick: thick, base: base,
          desenv: desenv, k: k, fech: fech, distPct: distPct,
          reps: reps, maxReps: maxReps, gapRep: gapRep,
          lanes: lanes, maxLanes: maxLanes, gapLane: gapLane
        };
      }

      document.getElementById("fx-edit-machine").onclick = function () { step = "setup"; renderSetup(); };
      ["fx-z", "fx-art-h", "fx-art-w", "fx-mat-w"].forEach(function (id) {
        document.getElementById(id).addEventListener("input", function () { compute(true); });
      });
      ["fx-reps", "fx-lanes"].forEach(function (id) {
        document.getElementById(id).addEventListener("input", function () { compute(false); });
      });

      document.getElementById("fx-add-color").onclick = function () {
        var inp = document.getElementById("fx-color-in");
        var v = inp.value.trim();
        if (!v) return;
        if (colors.indexOf(v) === -1) colors.push(v);
        inp.value = "";
        renderColors();
      };
      document.getElementById("fx-add-cmyk").onclick = function () {
        ["Ciano (C)", "Magenta (M)", "Amarelo (Y)", "Preto (K)"].forEach(function (c) {
          var lbl = pt ? c : c.replace("Ciano", "Cyan").replace("Amarelo", "Yellow").replace("Preto", "Black");
          if (colors.indexOf(lbl) === -1) colors.push(lbl);
        });
        renderColors();
      };

      document.getElementById("fx-pdf-btn").onclick = async function () {
        compute(false);
        var btn = document.getElementById("fx-pdf-btn");
        var orig = btn.textContent;
        btn.disabled = true;
        btn.textContent = pt ? "Gerando PDF..." : "Generating PDF...";
        try {
          var doc = await window.PDFLib.PDFDocument.create();
          var page = doc.addPage([595.28, 841.89]);
          var font = await doc.embedFont(window.PDFLib.StandardFonts.Helvetica);
          var bold = await doc.embedFont(window.PDFLib.StandardFonts.HelveticaBold);
          var W = 595.28;
          function safe(s) {
            return String(s || "-").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x20-\x7E]/g, " ");
          }
          function field(lbl, val, x, y, b) {
            page.drawText(safe(lbl), { x: x, y: y, size: 8.5, font: bold, color: window.PDFLib.rgb(0.39, 0.45, 0.54) });
            page.drawText(safe(val), { x: x, y: y - 14, size: 11, font: b ? bold : font, color: window.PDFLib.rgb(0.06, 0.09, 0.16) });
          }

          page.drawRectangle({ x: 36, y: 748, width: W - 72, height: 60, color: window.PDFLib.rgb(0.06, 0.09, 0.16) });
          page.drawText("VINCOFER TOOLS", { x: 52, y: 782, size: 16, font: bold, color: window.PDFLib.rgb(1, 1, 1) });
          page.drawText(pt ? "FICHA TECNICA - CALCULO DE Z / CLICHE" : "FLEXOGRAPHY Z / PLATE SPEC SHEET", { x: 52, y: 763, size: 9.5, font: font, color: window.PDFLib.rgb(0.8, 0.85, 0.92) });
          var now = new Date();
          page.drawText(now.toLocaleDateString(pt ? "pt-BR" : "en-US"), { x: W - 110, y: 782, size: 9.5, font: font, color: window.PDFLib.rgb(0.8, 0.85, 0.92) });

          var y = 716;
          field(pt ? "TRABALHO" : "JOB TITLE", document.getElementById("fx-title").value || "-", 36, y, true);
          field(pt ? "CODIGO / SUBSTRATO" : "CODE / SUBSTRATE", document.getElementById("fx-sub").value || "-", 320, y, false);

          y -= 48;
          field(pt ? "MAQUINA" : "PRESS", machine.name, 36, y, true);
          field(pt ? "CLICHE" : "PLATE", fmt(machine.thickness) + " mm", 220, y, false);
          field(pt ? "DUPLA FACE" : "TAPE", fmt(machine.tape) + " mm", 320, y, false);
          field(pt ? "TECNOLOGIA" : "TECH", machine.tech, 420, y, false);

          y -= 54;
          page.drawRectangle({ x: 36, y: y - 70, width: W - 72, height: 74, color: window.PDFLib.rgb(0.93, 0.95, 1.0), borderColor: window.PDFLib.rgb(0.31, 0.27, 0.9), borderWidth: 1 });
          field("Z", String(lastCalc.z), 52, y - 16, true);
          field(pt ? "DESENVOLVIMENTO" : "REPEAT", fmt(lastCalc.desenv) + " mm", 145, y - 16, true);
          field(pt ? "FECHAMENTO" : "DISTORTED", fmt(lastCalc.fech) + " mm", 295, y - 16, true);
          field(pt ? "DISTORCAO" : "DISTORTION", fmt(lastCalc.distPct) + "%", 445, y - 16, true);

          field(pt ? "ARTE (L x A)" : "ART (W x H)", fmt(lastCalc.artW) + " x " + fmt(lastCalc.artH) + " mm", 52, y - 50, false);
          field(pt ? "REPETICOES / MAX" : "REPS / MAX", lastCalc.reps + " / " + lastCalc.maxReps, 210, y - 50, true);
          field(pt ? "ENTRE REP." : "REP. GAP", fmt(lastCalc.gapRep) + " mm", 335, y - 50, true);
          field(pt ? "ENTRE CARR." : "LANE GAP", fmt(lastCalc.gapLane) + " mm", 445, y - 50, true);

          y -= 105;
          field(pt ? "CORES" : "COLORS", colors.length ? colors.join(", ") : "-", 36, y, false);
          var marks = [];
          if (document.getElementById("fx-opt-amostra").checked) marks.push("Amostra");
          if (document.getElementById("fx-opt-cameron").checked) marks.push("Cameron");
          if (document.getElementById("fx-opt-foto").checked) marks.push("Fotocelula");
          if (document.getElementById("fx-opt-micro").checked) marks.push("Microponto");
          y -= 42;
          field(pt ? "MARCACOES" : "MARKS", marks.length ? marks.join(", ") : "-", 36, y, false);
          y -= 42;
          field(pt ? "OBSERVACOES" : "NOTES", document.getElementById("fx-notes").value || "-", 36, y, false);

          page.drawText("Gerado localmente em vincofer.com", { x: 36, y: 38, size: 8.5, font: font, color: window.PDFLib.rgb(0.45, 0.5, 0.58) });

          var bytes = await doc.save();
          var blob = new Blob([bytes], { type: "application/pdf" });
          var url = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = url;
          a.download = "vincofer-ficha-z-" + lastCalc.z + ".pdf";
          document.body.appendChild(a);
          a.click();
          setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 200);
        } catch (err) {
          alert(pt ? "Erro ao gerar PDF." : "Failed to generate PDF.");
        } finally {
          btn.disabled = false;
          btn.textContent = orig;
        }
      };

      compute(true);
    }

    if (step === "setup") renderSetup();
    else renderCalc();
  }

  window.addEventListener("DOMContentLoaded", function () {
    var root = document.getElementById("flexo-workspace");
    if (root) initFlexo(root);
  });
})();
