# Cofre Dourado

Organizador financeiro pessoal em pt-BR, instalável no celular (PWA), com login e sincronização entre aparelhos.

**Stack:** React, TypeScript, Tailwind, Vite, Cloudflare Workers e D1 (SQLite).

## Funcionalidades
- Entradas, saídas, salário e saldo inicial
- Despesas fixas recorrentes e variáveis
- Meta anual, meta mensal e metas de compra
- Dashboard, dicas automáticas, temas claro e escuro, backup em JSON

## Estrutura
    frontend/src/lib          regras financeiras e acesso à API
    frontend/src/components   telas
    backend/                  API e esquema do banco

## Rodar localmente
Requer Node.js 22 ou mais recente.

    npm install
    cp .dev.vars.example .dev.vars   # edite a senha e o segredo
    npm run db:local
    npm run dev

Abra o endereço mostrado no terminal. Após alterar o frontend, rode `npm run build`.

## Publicar (plano gratuito da Cloudflare; confira os limites atuais)
    npx wrangler login
    npx wrangler d1 create cofre      # copie o database_id para wrangler.toml
    npm run db:remote
    npm run deploy
    npx wrangler secret put APP_PASSWORD
    npx wrangler secret put TOKEN_SECRET

Use uma senha longa. No celular, abra o site e escolha "Adicionar à tela inicial".

## Publicar o código no GitHub
    git init && git add . && git commit -m "Cofre Dourado"
    git branch -M main
    git remote add origin https://github.com/SEU_USUARIO/cofre-dourado.git
    git push -u origin main

Nunca envie o arquivo `.dev.vars` nem backups com seus dados.

## Trazer dados do app antigo
No app antigo, abra o console do navegador e rode `copy(localStorage.getItem('finance-organizer-v1'))`.
Cole em um arquivo `.json` e use "Importar backup". Depois ajuste o saldo inicial para incluir o que já estava guardado.

## O que mudou em relação ao original
| Antes | Agora |
|---|---|
| Só metas | Lançamentos, fixas, meta anual e dicas |
| localStorage | Banco D1 com login e proteção contra sobrescrita |
| Verde e dourado | Azul e preto, ou azul e branco |
| Página única sem instalação | Abas e PWA |

Mantidos: salário, valor mensal, metas padrão, depósito, saque, exclusão e os cartões de resumo.

## Como o saldo funciona
Saldo = saldo inicial + entradas − saídas. Depositar em uma meta apenas reserva parte do saldo.

## Próximos passos
Editar lançamentos, testes automatizados e gráficos por categoria.
