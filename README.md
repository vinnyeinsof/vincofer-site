# Vincofer Tools (`vincofer.com`) — v18

Site 100% estático (client-side, zero upload) com **140 URLs no `sitemap.xml`**, 5 guias completos bilíngues (Content Hub), GA4 instrumentado ponta a ponta (`G-ZYLP1S9KG7`), AdSense (`ca-pub-2862430799907163`), `BingSiteAuth.xml`, `IndexNow`, `CNAME` (`vincofer.com`) e `.nojekyll`.

## Novidades da v18 (Qualidade, Conteúdo, GA4 & Estabilidade)
- **Copy responsável em Instagram Unfollowers:** removidas garantias absolutas ("zero ban risk" / "sem risco de bloqueio"); comunicação precisa explicando que não pede senha e compara localmente a exportação oficial da Meta.
- **Conteúdo SEO aprofundado:** todas as 7 páginas EN rasas da v15 (`compress-pdf-under-1mb`, `300kb`, `job-application`, `whatsapp`, `heic-to-jpg`, `instagram`, `youtube-thumbnail`) e as 20 páginas da v17 ganharam casos de uso reais, tabelas comparativas, limitações conhecidas e FAQs específicas.
- **5 Guias Editoriais Bilíngues (10 páginas novas em `/guides/` e `/guias/`):**
  - Best Free Online PDF Tools / Melhores Ferramentas de PDF Grátis
  - How to Edit a PDF Without Adobe Acrobat / Como Editar PDF Sem Adobe Acrobat
  - How to Find Your IP Address / Como Descobrir Seu IP
  - How to Check DNS Records / Como Consultar Registros DNS
  - How to Find Instagram Unfollowers Without Giving Your Password / Como Ver Não Seguidores Sem Senha
- **GA4 completo em todos os 5 motores JS:** corrigidos `process_success` e `file_download` em `assets/extras.js` (Imagens, QR Code, Senhas) e adicionado `guide_view` nos artigos.
- **Correções de runtime em `assets/v17.js`:** limpeza de listeners no Crop Image ao trocar foto, parada automática da câmera ao trocar de aba no Scanner e proteção contra render concorrente ao paginar rapidamente no Editor de PDF.
