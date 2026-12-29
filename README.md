# Vincofer Tools (`vincofer.com`) — v17

Site 100% estático (client-side, zero upload) com **130 URLs no `sitemap.xml`**, GA4 com instrumentação completa de ciclo de vida (`G-ZYLP1S9KG7`), AdSense (`ca-pub-2862430799907163`), `BingSiteAuth.xml`, `IndexNow`, `CNAME` (`vincofer.com`) e `.nojekyll`.

## Correções e Novidades da v17
- **Presets corrigidos:** `heic-to-jpg-converter/` agora sai em **JPG** (`image/jpeg`), `resize-image-for-youtube-thumbnail/` sai em **1280 px** e `resize-image-for-instagram/` em **1080 px** (com `extras.js` lendo `preset.maxWidth`).
- **CNPJ Alfanumérico (julho/2026 — IN RFB 2.229/2024):** o validador agora aceita tanto CNPJ numérico quanto alfanumérico (`[A-Z0-9]{12}[0-9]{2}`, cálculo ASCII - 48 Módulo 11), mantendo a geração numérica como padrão (com opção extra para gerar CNPJ alfanumérico de teste).
- **GA4 completo (`window.vfTrack` em `assets/config.js`):** eventos `tool_open`, `file_selected`, `process_started`, `process_success`, `process_error` e `file_download` integrados em `app.js`, `extras.js`, `flexo.js`, `suite.js` e `v17.js` (zero envio de nomes de arquivos ou dados pessoais).
- **Dias Úteis com Feriados Nacionais do Brasil** integrados na Calculadora de Dias (incl. Sexta-feira Santa e Consciência Negra).
- **10 novas ferramentas bilíngues (20 páginas novas → 130 URLs):**
  - Recortar, Girar e Espelhar Imagem (`recortar-imagem/` & `crop-image/`)
  - Recibo Online em PDF com Valor por Extenso automático (`recibo-online/` & `receipt-generator/`)
  - Preencher e Editar PDF (`editar-pdf/` & `edit-pdf/`)
  - Leitor de QR Code e Código de Barras (`leitor-qr-code-codigo-de-barras/` & `qr-barcode-scanner/`)
  - Calculadora de Horas & Ponto (`calculadora-de-horas/` & `hours-calculator/`)
  - Meu IP & Localizar IP (`meu-ip/` & `my-ip-lookup/`)
  - Consulta DNS via Cloudflare/Google DoH (`consulta-dns/` & `dns-lookup/`)
  - Consulta Whois / RDAP (`consulta-whois/` & `whois-lookup/`)
  - Gerador de Link para WhatsApp + Botão HTML & QR (`gerador-de-link-whatsapp/` & `whatsapp-link-generator/`)
  - Não Seguidores no Instagram via Exportação Oficial Sem Senha (`nao-seguidores-instagram/` & `instagram-unfollowers-checker/`)
