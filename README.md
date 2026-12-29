# Vincofer Tools (`vincofer.com`) — v16

Site 100% estático (client-side, zero upload) com **110 URLs no `sitemap.xml`**, GA4 (`G-ZYLP1S9KG7`), AdSense (`ca-pub-2862430799907163`), `BingSiteAuth.xml`, `IndexNow`, `CNAME` (`vincofer.com`) e `.nojekyll`.

## Novidades da v16
- **Gerador de Código de Barras 1D + Lote** (`/gerador-de-codigo-de-barras/` e `/barcode-generator/`) — 15 padrões (Code 128, EAN-13, EAN-8, UPC-A, UPC-E, GS1-128, ISBN-13, Code 39, ITF, ITF-14, MSI, Codabar, Pharmacode, EAN-5, EAN-2), rotação 0°–270°, fundo transparente, cores personalizadas, exportação **PNG (2x/3x/4x)** e **SVG vetorial puro** + modo lote até 60 códigos.
- **+12 ferramentas completas (24 páginas EN/PT-BR):** Manipulador de Texto, Comparar Textos (Diff), Binário/Morse (áudio)/César/Base64, Roleta/Sorteio/Dado, Gerador & Validador CPF/CNPJ, UUID v4/Lorem/Timestamp, Calculadora de Dias/Dias Úteis/Idade, Pomodoro & Cronômetro, Conversor de Medidas (incl. `mm`/`in`/`pt`), Regra de 3 Simples, Etanol vs Gasolina + Viagem e Calculadora de IMC.
- **SEO & Design:** JSON-LD completo (`SoftwareApplication` + `FAQPage` + `BreadcrumbList`), `hreflang` recíproco, CSS corrigido (`.chip`, `.seo-grid`, `.seo-box` e suite `.vf-*`), `sitemap.xml` com **110 URLs** e Health Check semanal validando JSON-LD.

## Como publicar no GitHub Pages
1. Descompacte na **raiz** do repositório `vinnyeinsof/vincofer-site` (substituindo os arquivos antigos).
2. No Finder do macOS, pressione **`Cmd + Shift + .`** para garantir o envio da pasta oculta `.github/workflows/` e do `.nojekyll`.
3. Após o status mudar para **Pronto** no painel do Google AdSense, edite `assets/config.js` e altere `adsenseEnabled: false` para `adsenseEnabled: true`.
