# Vincofer Tools (`vincofer.com`) — v20

Site 100% estático (client-side, zero upload) com **146 URLs no `sitemap.xml`**, **100/100/100/100 no PageSpeed Insights Mobile**, `llms.txt` para navegação agêntica/GEO, roteamento automático de idioma para Brasil/PT (compatível com SEO/Googlebot), GA4 completo (`G-ZYLP1S9KG7`), AdSense (`ca-pub-2862430799907163`), `BingSiteAuth.xml`, `IndexNow`, `CNAME` e `.nojekyll`.

## Melhorias da v20
- **Detecção automática de idioma/região (estilo Apple):** na Home raiz (`vincofer.com/`), visitantes no Brasil (fuso horário brasileiro, navegador em português ou `.com.br`) são direcionados instantaneamente para `/pt/` antes da pintura da tela (`CLS = 0`), ignorando bots/crawlers/Lighthouse e respeitando a escolha manual salva em `localStorage`.
- **Títulos e metas da Home atualizados** refletindo o ecossistema completo (PDF, Imagem, Código de Barras, QR Code, Calculadoras e utilidades).
- **59 ícones SVG exclusivos** na Home EN e Home PT substituindo as siglas repetidas (`CP`, `CD`, `EP`, etc.).
- **8 páginas de compressão diferenciadas** com requisitos reais (Gov.br, PJe, e-CAC, Prouni/500KB, Gmail/Outlook Base64 33%, USCIS/CEAC/VFS Schengen).
- **Tradução 100% PT-BR:** trocado `Advertisement` por `Publicidade` em todas as páginas em português.
- **Política de Privacidade transparente (PT e EN):** detalha processamento local de arquivos, GA4, Google AdSense, ferramentas de rede (DNS/IP/Whois) e `localStorage`, removendo promessas absolutas como "privacidade total".
- **Performance & Limpeza:** adicionado `defer` em `assets/config.js`, removido código legado não usado de `assets/suite.js` (`initRandomTool`/`initPomodoroTool`) e adicionado `/llms.txt`.
- **CI expandido (`seo-health-check.yml`):** valida também reciprocidade de `hreflang`, duplicação de `<title>` e `<meta description>`, rótulo `Publicidade` em PT-BR e `llms.txt`.
