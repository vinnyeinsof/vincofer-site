/* ==========================================================================
   VINCOFER TOOLS — CALCULADORA DE Z / CLICHÊ (v9 — Visual Limpo)
   - Pré-cadastro rápido da máquina salvo no navegador (localStorage)
   - Campos vazios por padrão (sem números inventados)
   - Lista completa de Substratos
   - Qtd. de carreiras manual; apenas Repetições maximizadas pelo Z
   - Largura do material discreta (opcional)
   - Upload opcional de logo da empresa para sair no PDF
   - PDF apenas com a DATA (sem hora)
   ========================================================================== */
(function () {
  "use strict";

  var STORAGE_KEY = "vf_flexo_machine_v2";
  var LOGO_STORAGE_KEY = "vf_flexo_company_logo_v1";

  var PRESETS = {
    "flexcon-250": {
      name: "Flexcon 250",
      pitch: 3.175,
      thickness: 1.14,
      tape: 0.38,
      base: 0.127,
      layer: "Interna",
      tech: "5 Kodak 1,14 NX",
      lpi: "52"
    },
    "reflexo-160": {
      name: "Reflexo 160 DP 26 27°",
      pitch: 3.1752,
      thickness: 1.70,
      tape: 0.38,
      base: 0.127,
      layer: "Interna",
      tech: "5 Kodak 1,14 NX",
      lpi: "52"
    },
    "custom": {
      name: "Minha Máquina",
      pitch: 3.175,
      thickness: 1.14,
      tape: 0.38,
      base: 0.127,
      layer: "Interna",
      tech: "2 CRYSTAL XPS 1,14",
      lpi: "52"
    }
  };

  var SUBSTRATOS = [
    "Bopp Metalizado",
    "Bopp Adesivo",
    "Bopp Pérola",
    "Couche",
    "Couche Adesivo",
    "Couche Brilho",
    "PVC",
    "Bopp Transparente",
    "Fita de Cetim",
    "Papel RU",
    "Papel Monolúcido",
    "Papel Kraft",
    "Nylon Emborrachado"
  ];

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function fmt(n, d) {
    if (isNaN(n) || !isFinite(n)) return "";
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
  function loadSavedLogo() {
    try { return localStorage.getItem(LOGO_STORAGE_KEY) || ""; } catch (e) { return ""; }
  }
  function saveLogo(dataUrl) {
    try {
      if (dataUrl) localStorage.setItem(LOGO_STORAGE_KEY, dataUrl);
      else localStorage.removeItem(LOGO_STORAGE_KEY);
    } catch (e) {}
  }

  function initFlexo(root) {
    var pt = root.getAttribute("data-locale") === "pt";
    var machine = loadSavedMachine();
    var companyLogo = loadSavedLogo();
    var artPdfBytes = null;
    var artPdfName = "";
    var colors = [];
    var lastCalc = {};

    function renderSetup() {
      var cur = machine || Object.assign({}, PRESETS["flexcon-250"]);
      var selectedKey = "flexcon-250";
      if (cur.name === PRESETS["reflexo-160"].name) selectedKey = "reflexo-160";
      else if (cur.name !== PRESETS["flexcon-250"].name) selectedKey = "custom";

      root.innerHTML =
        '<div style="max-width:720px;margin:0 auto">' +
        '  <h2 style="margin:0 0 6px;font-size:20px;font-weight:800">' + (pt ? "Configuração da máquina" : "Press setup") + '</h2>' +
        '  <p style="margin:0 0 18px;font-size:14px;color:var(--text-muted)">' + (pt ? "Escolha um modelo ou personalize os dados. Fica salvo neste navegador." : "Pick a model or customize. Saved locally in this browser.") + '</p>' +

        '  <div class="fx-preset-grid">' +
        '    <div class="fx-preset-card ' + (selectedKey === "flexcon-250" ? "selected" : "") + '" data-pk="flexcon-250"><strong>Flexcon 250</strong><span>1/8" (3,175 mm) • Clichê 1,14 • DF 0,38</span></div>' +
        '    <div class="fx-preset-card ' + (selectedKey === "reflexo-160" ? "selected" : "") + '" data-pk="reflexo-160"><strong>Reflexo 160 DP 26 27°</strong><span>1/8" (3,1752 mm) • Clichê 1,70 • DF 0,38</span></div>' +
        '    <div class="fx-preset-card ' + (selectedKey === "custom" ? "selected" : "") + '" data-pk="custom"><strong>' + (pt ? "Outra máquina" : "Custom press") + '</strong><span>' + (pt ? "Personalizar passo, espessura e dupla face" : "Customize pitch, thickness & tape") + '</span></div>' +
        '  </div>' +

        '  <div class="fx-row fx-cols-2" style="margin-top:16px">' +
        '    <div><label class="field-label">' + (pt ? "Nome da máquina" : "Press name") + '</label><input id="st-name" class="field-input" value="' + esc(cur.name) + '"></div>' +
        '    <div><label class="field-label">' + (pt ? "Logo da empresa (para o PDF, opcional)" : "Company logo (for PDF, optional)") + '</label>' +
        '      <div class="qr-logo-row" style="margin-top:0">' +
        '        <input id="st-logo-in" type="file" accept="image/png,image/jpeg,image/webp" style="display:none">' +
        '        <button id="st-logo-btn" type="button" class="btn btn-sm btn-outline">' + (pt ? "Enviar logo" : "Upload logo") + '</button>' +
        '        <button id="st-logo-clr" type="button" class="btn-ghost-danger" style="display:' + (companyLogo ? "inline-block" : "none") + '">' + (pt ? "Remover" : "Remove") + '</button>' +
        '      </div>' +
        '    </div>' +
        '  </div>' +

        '  <details class="fx-details">' +
        '    <summary>' + (pt ? "Ajustes técnicos (espessura, dupla face, passo, tecnologia) ▾" : "Technical settings (thickness, tape, pitch, tech) ▾") + '</summary>' +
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

        '  <div class="action-footer" style="border-top:none;padding-top:14px">' +
        '    <button id="st-save" type="button" class="btn btn-lg btn-indigo">' + (pt ? "Salvar e continuar" : "Save & continue") + '</button>' +
        '  </div>' +
        '</div>';

      root.querySelectorAll(".fx-preset-card").forEach(function (card) {
        card.onclick = function () {
          var key = card.getAttribute("data-pk");
          var p = PRESETS[key];
          root.querySelectorAll(".fx-preset-card").forEach(function (c) { c.classList.remove("selected"); });
          card.classList.add("selected");
          document.getElementById("st-name").value = p.name;
          document.getElementById("st-thick").value = fmt(p.thickness, 2);
          document.getElementById("st-tape").value = fmt(p.tape, 2);
          document.getElementById("st-pitch").value = String(p.pitch);
          document.getElementById("st-layer").value = p.layer;
          document.getElementById("st-tech").value = p.tech;
          document.getElementById("st-lpi").value = p.lpi;
        };
      });

      var lIn = document.getElementById("st-logo-in");
      var lBtn = document.getElementById("st-logo-btn");
      var lClr = document.getElementById("st-logo-clr");
      lBtn.onclick = function () { lIn.click(); };
      lIn.onchange = function () {
        if (!lIn.files || !lIn.files[0]) return;
        var rd = new FileReader();
        rd.onload = function () {
          companyLogo = rd.result;
          saveLogo(companyLogo);
          lClr.style.display = "inline-block";
          lBtn.textContent = pt ? "Logo salvo" : "Logo saved";
        };
        rd.readAsDataURL(lIn.files[0]);
      };
      lClr.onclick = function () {
        companyLogo = "";
        saveLogo("");
        lClr.style.display = "none";
        lBtn.textContent = pt ? "Enviar logo" : "Upload logo";
      };

      document.getElementById("st-save").onclick = function () {
        machine = {
          name: document.getElementById("st-name").value.trim() || "Minha Máquina",
          thickness: parseFloat(document.getElementById("st-thick").value) || 1.14,
          tape: parseFloat(document.getElementById("st-tape").value) || 0.38,
          pitch: parseFloat(document.getElementById("st-pitch").value) || 3.175,
          base: 0.127,
          layer: document.getElementById("st-layer").value,
          tech: document.getElementById("st-tech").value,
          lpi: document.getElementById("st-lpi").value
        };
        saveMachine(machine);
        renderCalc();
      };
    }

    function renderCalc() {
      var subOpts = '<option value="">' + (pt ? "Selecione um substrato" : "Select a substrate") + '</option>' +
        SUBSTRATOS.map(function (s) { return '<option value="' + esc(s) + '">' + esc(s) + '</option>'; }).join("");

      root.innerHTML =
        '<div class="fx-topbar">' +
        '  <div class="fx-machine-summary">' +
        '    <strong>' + esc(machine.name) + '</strong> • ' +
        '    ' + fmt(machine.thickness, 2) + ' mm • DF ' + fmt(machine.tape, 2) + ' • Passo ' + machine.pitch + ' • ' + esc(machine.tech) +
        '  </div>' +
        '  <button id="fx-edit-machine" type="button" class="btn btn-sm btn-outline">' + (pt ? "Editar máquina / logo" : "Edit press / logo") + '</button>' +
        '</div>' +

        '<div class="fx-row fx-cols-2">' +
        '  <div><label class="field-label">' + (pt ? "Título do trabalho*" : "Job title*") + '</label><input id="fx-title" class="field-input" placeholder="' + (pt ? "Título do trabalho" : "Job title") + '"></div>' +
        '  <div><label class="field-label">' + (pt ? "Código do produto" : "Product code") + '</label><input id="fx-code" class="field-input" placeholder="' + (pt ? "Deixe em branco caso não possua" : "Optional") + '"></div>' +
        '</div>' +

        '<div class="fx-row fx-cols-3">' +
        '  <div><label class="field-label">' + (pt ? "Tamanho Arte Largura" : "Artwork Width") + '</label><div class="fx-unit-wrap"><span class="fx-unit-tag">mm</span><input id="fx-art-w" type="number" step="0.01" placeholder="0.00"></div></div>' +
        '  <div><label class="field-label">' + (pt ? "Tamanho Arte Altura" : "Artwork Height") + '</label><div class="fx-unit-wrap"><span class="fx-unit-tag">mm</span><input id="fx-art-h" type="number" step="0.01" placeholder="0.00"></div></div>' +
        '  <div><label class="field-label" style="color:#64748b;font-weight:600">' + (pt ? "Largura material (opcional)" : "Web width (optional)") + '</label><div class="fx-unit-wrap"><span class="fx-unit-tag">mm</span><input id="fx-mat-w" type="number" step="0.01" placeholder="0.00"></div></div>' +
        '</div>' +

        '<div class="fx-row fx-cols-3">' +
        '  <div><label class="field-label">Z*</label><input id="fx-z" type="number" min="1" step="1" class="field-input" placeholder="' + (pt ? "Digite o valor de Z" : "Enter Z value") + '"></div>' +
        '  <div><label class="field-label">' + (pt ? "Desenvolvimento" : "Repeat Length") + '</label><div class="fx-unit-wrap"><span class="fx-unit-tag">mm</span><input id="fx-dev-ro" type="text" readonly placeholder="0.00"></div></div>' +
        '  <div><label class="field-label">' + (pt ? "Fechamento" : "Distorted Length") + '</label><div class="fx-unit-wrap"><span class="fx-unit-tag">mm</span><input id="fx-fech-ro" type="text" readonly placeholder="0.00"></div></div>' +
        '</div>' +

        '<div class="fx-row fx-cols-2">' +
        '  <div><label class="field-label">' + (pt ? "Quantidade de carreiras" : "Lanes across") + '</label><input id="fx-lanes" type="number" min="1" step="1" class="field-input" placeholder="' + (pt ? "Ex: 2" : "e.g. 2") + '"></div>' +
        '  <div><label class="field-label">' + (pt ? "Entre carreiras" : "Lane gap") + '</label><div class="fx-unit-wrap"><span class="fx-unit-tag">mm</span><input id="fx-gapl" type="number" step="0.01" placeholder="0.00"></div></div>' +
        '</div>' +

        '<div class="fx-row fx-cols-2">' +
        '  <div><label class="field-label">' + (pt ? "Quantidade de repetições" : "Repetitions") + '</label><input id="fx-reps" type="number" min="1" step="1" class="field-input" placeholder="' + (pt ? "Calculado pelo Z" : "Calculated from Z") + '"></div>' +
        '  <div><label class="field-label">' + (pt ? "Entre repetições" : "Repeat gap") + '</label><div class="fx-unit-wrap"><span class="fx-unit-tag">mm</span><input id="fx-gapr-ro" type="text" readonly placeholder="0.00"></div></div>' +
        '</div>' +

        '<div id="fx-dist-info" style="font-size:13px;color:#475569;margin:4px 0 14px"></div>' +
        '<div id="fx-warn"></div>' +

        '<div class="fx-row fx-cols-2">' +
        '  <div><label class="field-label">' + (pt ? "Substrato" : "Substrate") + '</label><select id="fx-sub" class="field-select">' + subOpts + '</select></div>' +
        '  <div><label class="field-label">' + (pt ? "Logo no PDF (opcional)" : "Logo on PDF (optional)") + '</label>' +
        '    <div class="qr-logo-row" style="margin-top:0">' +
        '      <input id="fx-logo-in" type="file" accept="image/png,image/jpeg,image/webp" style="display:none">' +
        '      <button id="fx-logo-btn" type="button" class="btn btn-sm btn-outline">' + (companyLogo ? (pt ? "Trocar logo" : "Change logo") : (pt ? "Enviar logo" : "Upload logo")) + '</button>' +
        '      <button id="fx-logo-clr" type="button" class="btn-ghost-danger" style="display:' + (companyLogo ? "inline-block" : "none") + '">' + (pt ? "Remover" : "Remove") + '</button>' +
        '    </div>' +
        '  </div>' +
        '</div>' +

        '<div class="flexo-checks" style="margin-top:8px">' +
        '  <label><input type="checkbox" id="fx-opt-amostra"> ' + (pt ? "Amostra" : "Sample") + '</label>' +
        '  <label><input type="checkbox" id="fx-opt-cameron"> Cameron</label>' +
        '  <label><input type="checkbox" id="fx-opt-foto"> ' + (pt ? "Fotocélula" : "Eye Mark") + '</label>' +
        '  <label><input type="checkbox" id="fx-opt-micro"> ' + (pt ? "Microponto" : "Microdot") + '</label>' +
        '</div>' +

        '<div style="margin-top:16px">' +
        '  <label class="field-label">' + (pt ? "Cores" : "Colors") + '</label>' +
        '  <div class="fx-color-add-row">' +
        '    <input id="fx-color-in" class="field-input" placeholder="' + (pt ? "Adicionar cor" : "Add color") + '">' +
        '    <button id="fx-add-color" type="button" class="btn btn-sm btn-outline">+ ' + (pt ? "Adicionar cor" : "Add color") + '</button>' +
        '    <button id="fx-add-cmyk" type="button" class="btn btn-sm btn-outline">+ CMYK</button>' +
        '  </div>' +
        '  <div id="fx-color-list" class="fx-color-tags"></div>' +
        '</div>' +

        '<div style="margin-top:14px"><label class="field-label">' + (pt ? "Observações" : "Notes") + '</label><input id="fx-notes" class="field-input" placeholder="' + (pt ? "Observações" : "Notes") + '"></div>' +

        '<div style="margin-top:14px">' +
        '  <label class="field-label">' + (pt ? "Anexar PDF da arte (opcional — entra intacto como 2ª página, sem compressão)" : "Attach artwork PDF (optional — appended unmodified as page 2)") + '</label>' +
        '  <div class="qr-logo-row" style="margin-top:0">' +
        '    <input id="fx-artpdf-in" type="file" accept="application/pdf,.pdf" style="display:none">' +
        '    <button id="fx-artpdf-btn" type="button" class="btn btn-sm btn-outline">' + (artPdfName ? esc(artPdfName) : (pt ? "Selecionar PDF da arte" : "Select artwork PDF")) + '</button>' +
        '    <button id="fx-artpdf-clr" type="button" class="btn-ghost-danger" style="display:' + (artPdfBytes ? "inline-block" : "none") + '">' + (pt ? "Remover" : "Remove") + '</button>' +
        '  </div>' +
        '</div>' +

        '<div class="action-footer">' +
        '  <button id="fx-pdf-btn" type="button" class="btn btn-lg btn-indigo">' + (pt ? "Baixar Ficha em PDF" : "Download PDF Sheet") + '</button>' +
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

      function compute(autoMaxReps) {
        var artW = parseFloat(document.getElementById("fx-art-w").value) || 0;
        var artH = parseFloat(document.getElementById("fx-art-h").value) || 0;
        var matW = parseFloat(document.getElementById("fx-mat-w").value) || 0;
        var z = parseFloat(document.getElementById("fx-z").value) || 0;
        var pitch = Number(machine.pitch) || 3.175;
        var thick = Number(machine.thickness) || 1.14;
        var base = Number(machine.base) || 0.127;

        var desenv = z > 0 ? Math.round(z * pitch * 100) / 100 : 0;
        var k = Math.round(2 * Math.PI * Math.max(0, thick - base) * 100) / 100;
        var fech = desenv > 0 ? Math.max(0, Math.round((desenv - k) * 100) / 100) : 0;
        var distPct = desenv > 0 ? (fech / desenv) * 100 : 0;

        var maxReps = (artH > 0 && desenv > 0) ? Math.floor(desenv / artH) : 0;
        var repsEl = document.getElementById("fx-reps");
        if (autoMaxReps && maxReps > 0) {
          repsEl.value = maxReps;
        }
        var reps = parseInt(repsEl.value, 10) || 0;
        var gapRep = (reps > 0 && desenv > 0 && artH > 0) ? (desenv / reps) - artH : 0;

        var lanesEl = document.getElementById("fx-lanes");
        var lanes = parseInt(lanesEl.value, 10) || 0;
        var gapLaneEl = document.getElementById("fx-gapl");
        var gapLaneVal = parseFloat(gapLaneEl.value);
        if (matW > 0 && lanes > 0 && artW > 0) {
          gapLaneVal = (matW - (lanes * artW)) / lanes;
          gapLaneEl.value = fmt(gapLaneVal, 2);
        }

        document.getElementById("fx-dev-ro").value = desenv > 0 ? fmt(desenv) : "";
        document.getElementById("fx-fech-ro").value = fech > 0 ? fmt(fech) : "";
        document.getElementById("fx-gapr-ro").value = (reps > 0 && desenv > 0 && artH > 0) ? fmt(gapRep) : "";

        var infoEl = document.getElementById("fx-dist-info");
        if (desenv > 0) {
          infoEl.textContent = (pt ? "Distorção: " : "Distortion: ") + fmt(distPct) + "%" +
            (maxReps > 0 ? ("  •  " + (pt ? "Máx. repetições neste Z: " : "Max reps for Z: ") + maxReps) : "");
        } else {
          infoEl.textContent = "";
        }

        var warns = [];
        if (reps > 0 && desenv > 0 && artH > 0 && gapRep < 0) {
          warns.push(pt ? "Repetições ultrapassam o desenvolvimento do cilindro Z." : "Repetitions exceed cylinder repeat length.");
        }
        if (matW > 0 && lanes > 0 && artW > 0 && gapLaneVal < 0) {
          warns.push(pt ? "Carreiras ultrapassam a largura do material." : "Lanes exceed web width.");
        }
        document.getElementById("fx-warn").innerHTML = warns.length ? '<div class="flexo-alert">' + warns.join(" ") + '</div>' : "";

        lastCalc = {
          artW: artW, artH: artH, matW: matW, z: z, pitch: pitch, thick: thick, base: base,
          desenv: desenv, k: k, fech: fech, distPct: distPct,
          reps: reps, maxReps: maxReps, gapRep: gapRep,
          lanes: lanes, gapLane: isNaN(gapLaneVal) ? 0 : gapLaneVal
        };
      }

      document.getElementById("fx-edit-machine").onclick = function () { renderSetup(); };
      ["fx-z", "fx-art-h"].forEach(function (id) {
        document.getElementById(id).addEventListener("input", function () { compute(true); });
      });
      ["fx-art-w", "fx-mat-w", "fx-reps", "fx-lanes", "fx-gapl"].forEach(function (id) {
        document.getElementById(id).addEventListener("input", function () { compute(false); });
      });

      var fLogoIn = document.getElementById("fx-logo-in");
      var fLogoBtn = document.getElementById("fx-logo-btn");
      var fLogoClr = document.getElementById("fx-logo-clr");
      fLogoBtn.onclick = function () { fLogoIn.click(); };
      fLogoIn.onchange = function () {
        if (!fLogoIn.files || !fLogoIn.files[0]) return;
        var rd = new FileReader();
        rd.onload = function () {
          companyLogo = rd.result;
          saveLogo(companyLogo);
          fLogoBtn.textContent = pt ? "Trocar logo" : "Change logo";
          fLogoClr.style.display = "inline-block";
        };
        rd.readAsDataURL(fLogoIn.files[0]);
      };
      fLogoClr.onclick = function () {
        companyLogo = "";
        saveLogo("");
        fLogoBtn.textContent = pt ? "Enviar logo" : "Upload logo";
        fLogoClr.style.display = "none";
      };

      var apIn = document.getElementById("fx-artpdf-in");
      var apBtn = document.getElementById("fx-artpdf-btn");
      var apClr = document.getElementById("fx-artpdf-clr");
      apBtn.onclick = function () { apIn.click(); };
      apIn.onchange = async function () {
        if (!apIn.files || !apIn.files[0]) return;
        try {
          var f = apIn.files[0];
          artPdfBytes = new Uint8Array(await f.arrayBuffer());
          artPdfName = f.name;
          apBtn.textContent = artPdfName;
          apClr.style.display = "inline-block";
        } catch (e) {
          artPdfBytes = null; artPdfName = "";
        }
      };
      apClr.onclick = function () {
        artPdfBytes = null; artPdfName = "";
        apIn.value = "";
        apBtn.textContent = pt ? "Selecionar PDF da arte" : "Select artwork PDF";
        apClr.style.display = "none";
      };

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
        if (window.vfTrack) window.vfTrack("process_started", { tool: "flexo-z" });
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
          function wrapText(txt, maxChars) {
            var words = safe(txt).split(/\s+/);
            var lines = [], cur = "";
            for (var i = 0; i < words.length; i++) {
              var cand = cur ? (cur + " " + words[i]) : words[i];
              if (cand.length > maxChars && cur) { lines.push(cur); cur = words[i]; }
              else { cur = cand; }
            }
            if (cur) lines.push(cur);
            return lines.length ? lines : ["-"];
          }
          function field(lbl, val, x, y, b, maxChars) {
            page.drawText(safe(lbl), { x: x, y: y, size: 8.5, font: bold, color: window.PDFLib.rgb(0.39, 0.45, 0.54) });
            var lines = maxChars ? wrapText(val, maxChars) : [safe(val)];
            for (var li = 0; li < Math.min(lines.length, 4); li++) {
              page.drawText(lines[li], { x: x, y: y - 14 - (li * 13), size: 11, font: b ? bold : font, color: window.PDFLib.rgb(0.06, 0.09, 0.16) });
            }
          }

          // Clean white header with ONLY the logo (user logo or fallback Vincofer logo)
          page.drawRectangle({ x: 36, y: 742, width: W - 72, height: 66, color: window.PDFLib.rgb(0.97, 0.98, 0.99), borderColor: window.PDFLib.rgb(0.85, 0.88, 0.92), borderWidth: 1 });

          var logoToDraw = companyLogo;
          if (!logoToDraw) {
            try {
              var svgRes = await fetch("../assets/logo.svg");
              var svgText = await svgRes.text();
              var svgBlob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
              var svgUrl = URL.createObjectURL(svgBlob);
              logoToDraw = await new Promise(function (resolve, reject) {
                var im = new Image();
                im.onload = function () {
                  var c = document.createElement("canvas");
                  c.width = im.naturalWidth * 2 || 600;
                  c.height = im.naturalHeight * 2 || 400;
                  c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
                  URL.revokeObjectURL(svgUrl);
                  resolve(c.toDataURL("image/png"));
                };
                im.onerror = function (err) { URL.revokeObjectURL(svgUrl); reject(err); };
                im.src = svgUrl;
              });
            } catch (e) {}
          }

          if (logoToDraw) {
            try {
              var logoDataUrl = logoToDraw;
              if (logoDataUrl.indexOf("data:image/png") !== 0 && logoDataUrl.indexOf("data:image/jpeg") !== 0) {
                logoDataUrl = await new Promise(function (resolve, reject) {
                  var im = new Image();
                  im.onload = function () {
                    var c = document.createElement("canvas");
                    c.width = im.naturalWidth; c.height = im.naturalHeight;
                    c.getContext("2d").drawImage(im, 0, 0);
                    resolve(c.toDataURL("image/png"));
                  };
                  im.onerror = reject;
                  im.src = logoDataUrl;
                });
              }
              var embLogo = logoDataUrl.indexOf("data:image/png") === 0
                ? await doc.embedPng(logoDataUrl)
                : await doc.embedJpg(logoDataUrl);
              var maxH = 44, maxW = 180;
              var sc = Math.min(maxW / embLogo.width, maxH / embLogo.height);
              var lw = embLogo.width * sc, lh = embLogo.height * sc;
              page.drawImage(embLogo, { x: (W - lw) / 2, y: 742 + (66 - lh) / 2, width: lw, height: lh });
            } catch (e) {}
          }

          var y = 708;
          field(pt ? "TRABALHO" : "JOB TITLE", document.getElementById("fx-title").value || "-", 36, y, true);
          field(pt ? "CODIGO" : "CODE", document.getElementById("fx-code").value || "-", 320, y, false);

          y -= 48;
          field(pt ? "MAQUINA" : "PRESS", machine.name, 36, y, true);
          field(pt ? "CLICHE" : "PLATE", fmt(machine.thickness) + " mm", 220, y, false);
          field(pt ? "DUPLA FACE" : "TAPE", fmt(machine.tape) + " mm", 320, y, false);
          field(pt ? "TECNOLOGIA" : "TECH", machine.tech, 420, y, false);

          y -= 54;
          page.drawRectangle({ x: 36, y: y - 70, width: W - 72, height: 74, color: window.PDFLib.rgb(0.95, 0.96, 1.0), borderColor: window.PDFLib.rgb(0.31, 0.27, 0.9), borderWidth: 1 });
          field("Z", lastCalc.z > 0 ? String(lastCalc.z) : "-", 52, y - 16, true);
          field(pt ? "DESENVOLVIMENTO" : "REPEAT", lastCalc.desenv > 0 ? fmt(lastCalc.desenv) + " mm" : "-", 145, y - 16, true);
          field(pt ? "FECHAMENTO" : "DISTORTED", lastCalc.fech > 0 ? fmt(lastCalc.fech) + " mm" : "-", 295, y - 16, true);
          field(pt ? "DISTORCAO" : "DISTORTION", lastCalc.desenv > 0 ? fmt(lastCalc.distPct) + "%" : "-", 445, y - 16, true);

          field(pt ? "ARTE (L x A)" : "ART (W x H)", (lastCalc.artW || lastCalc.artH) ? (fmt(lastCalc.artW) + " x " + fmt(lastCalc.artH) + " mm") : "-", 52, y - 50, false);
          field(pt ? "REPETICOES" : "REPS", lastCalc.reps > 0 ? String(lastCalc.reps) : "-", 210, y - 50, true);
          field(pt ? "ENTRE REP." : "REP. GAP", (lastCalc.reps > 0 && lastCalc.desenv > 0) ? fmt(lastCalc.gapRep) + " mm" : "-", 310, y - 50, true);
          field(pt ? "CARREIRAS / ENTRE" : "LANES / GAP", lastCalc.lanes > 0 ? (lastCalc.lanes + " / " + fmt(lastCalc.gapLane) + " mm") : "-", 425, y - 50, true);

          y -= 105;
          field(pt ? "SUBSTRATO" : "SUBSTRATE", document.getElementById("fx-sub").value || "-", 36, y, false);
          field(pt ? "CORES" : "COLORS", colors.length ? colors.join(", ") : "-", 220, y, false, 52);

          var marks = [];
          if (document.getElementById("fx-opt-amostra").checked) marks.push("Amostra");
          if (document.getElementById("fx-opt-cameron").checked) marks.push("Cameron");
          if (document.getElementById("fx-opt-foto").checked) marks.push("Fotocelula");
          if (document.getElementById("fx-opt-micro").checked) marks.push("Microponto");
          y -= 44;
          field(pt ? "MARCACOES" : "MARKS", marks.length ? marks.join(", ") : "-", 36, y, false);

          y -= 44;
          field(pt ? "OBSERVACOES" : "NOTES", document.getElementById("fx-notes").value || "-", 36, y, false, 88);

          page.drawText("vincofer.com", { x: 36, y: 38, size: 8.5, font: font, color: window.PDFLib.rgb(0.45, 0.5, 0.58) });

          // Append attached artwork PDF pages directly with ZERO compression or rasterization
          if (artPdfBytes) {
            try {
              var artDoc = await window.PDFLib.PDFDocument.load(artPdfBytes, { ignoreEncryption: false });
              var pageIndices = artDoc.getPageIndices();
              var copiedPages = await doc.copyPages(artDoc, pageIndices);
              copiedPages.forEach(function (cp) { doc.addPage(cp); });
            } catch (artErr) {
              alert(pt ? "Não foi possível anexar o PDF da arte (verifique se não está protegido por senha)." : "Could not attach artwork PDF (check if password-protected).");
            }
          }

          var bytes = await doc.save({ useObjectStreams: false });
          var blob = new Blob([bytes], { type: "application/pdf" });
          var url = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = url;
          a.download = "ficha-z-" + (lastCalc.z || "trabalho") + ".pdf";
          document.body.appendChild(a);
          a.click();
          if (window.vfTrack) { window.vfTrack("process_success", { tool: "flexo-z", format: "pdf" }); window.vfTrack("file_download", { tool: "flexo-z", format: "pdf" }); }
          setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 200);
        } catch (err) {
          if (window.vfTrack) window.vfTrack("process_error", { tool: "flexo-z", error_code: "pdf_failed" });
          alert(pt ? "Erro ao gerar PDF." : "Failed to generate PDF.");
        } finally {
          btn.disabled = false;
          btn.textContent = orig;
        }
      };

      compute(false);
    }

    if (machine) renderCalc();
    else renderSetup();
  }

  window.addEventListener("DOMContentLoaded", function () {
    var root = document.getElementById("flexo-workspace");
    if (root) { if (window.vfTrack) window.vfTrack("tool_open", { tool: "flexo-z", locale: root.getAttribute("data-locale") || "en" }); initFlexo(root); }
  });
})();
