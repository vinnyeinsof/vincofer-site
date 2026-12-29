# Vincofer Tools (`vincofer.com`)

Site 100% estático já configurado com o arquivo **`CNAME` (`vincofer.com`)** e **`.nojekyll`** para subir direto no GitHub Pages sem precisar mexer no DNS.

## Como publicar (sem reconfigurar DNS)
1. Se ainda tiver o repositório `vincofer-site`, apague-o ou substitua todos os arquivos dele pelos arquivos deste ZIP (mantendo o `CNAME` na raiz).
2. No repositório do GitHub, vá em **Settings → Pages → Branch: `main` / `/ (root)` → Save**.
3. Verifique se o campo **Custom domain** puxou automaticamente `vincofer.com` e marque **Enforce HTTPS**.

## Como usar também o `vincofer.com.br`
O GitHub Pages aceita apenas **1 domínio por repositório** (`CNAME`). Para usar os dois domínios sem custo:
- **Opção mais rápida (no painel do domínio `.com.br`):** crie um redirecionamento 301 de `vincofer.com.br` para `https://vincofer.com/pt/`.
- **Opção com os 2 domínios separados (Cloudflare Pages):** conecte esse mesmo repositório no Cloudflare Pages e adicione `vincofer.com` e `vincofer.com.br` em *Custom domains* (o site já detecta `.com.br` e abre automaticamente em Português).

## Ativar Google AdSense após aprovação
Edite `assets/config.js` (`adsenseEnabled: true` + seu `ca-pub-ID`) e atualize o `ads.txt` na raiz.
