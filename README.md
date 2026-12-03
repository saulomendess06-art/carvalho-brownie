# Carvalho Brownie

Cardápio para celular com produtos e variações, sacola, retirada ou entrega e resumo do pedido no WhatsApp. O cliente ainda precisa enviar a mensagem no aplicativo. Não há pagamento online, banco de dados ou confirmação automática de pedido.

## Executar e verificar

Use Node.js 22 ou superior.

```sh
npm ci
npm run check
npm run dev
```

`npm run check` gera a configuração pública, os hashes SHA-384, os cabeçalhos HTTP e o Worker; depois verifica preços, resumo de retirada/entrega, dados locais adulterados, destino do WhatsApp, cabeçalhos e bloqueio de caminhos internos. A versão da ferramenta de publicação e suas dependências estão fixadas em `package-lock.json`.

## Hospedar na Cloudflare Workers

1. Envie os arquivos deste projeto para um repositório no GitHub. Um repositório privado pode ser conectado à hospedagem; o site publicado continuará público.
2. No painel da Cloudflare, abra **Workers & Pages → Create application → GitHub** e conecte somente o repositório deste projeto.
3. Use o nome **carvalho-brownie**, igual a `name` em `wrangler.jsonc`, e a branch `main`.
4. Defina **Build command** como `npm run check` e **Deploy command** como `npx wrangler deploy`. Use a raiz do repositório como diretório do projeto. Se a imagem de build permitir escolher a versão do Node, use 22 ou superior.
5. Publique e confirme o endereço `workers.dev` retornado pela Cloudflare. Nenhum domínio comprado é necessário para esse endereço.

Alternativamente, com uma conta já criada, execute `npx wrangler login` e `npm run deploy` no computador. Não publique tokens no repositório. O arquivo `wrangler.jsonc` não contém credenciais, conta ou domínio fixo.

A configuração não ativa GitHub Pages: o site recebe pedidos comerciais. A hospedagem é Cloudflare Workers, e o GitHub guarda o código. A integração nativa da Cloudflare permite publicar alterações da branch principal automaticamente. A primeira importação exige acesso às contas e autorização da integração pelo proprietário.

Documentação: https://developers.cloudflare.com/workers/ci-cd/builds/ e https://developers.cloudflare.com/workers/platform/pricing/

## Trocar o WhatsApp

Altere somente `whatsapp` em `store.config.json`, usando 55 + DDD + celular, sem espaços ou pontuação. O destino atual é o telefone pessoal autorizado para apresentação; ele ainda não é o telefone oficial da empresa. `testMode: false` mantém os avisos de teste ocultos, conforme solicitado.

Compile, teste e publique novamente. Não edite `public/store.js`: ele é gerado. A compilação atualiza o destino, o texto visível e os hashes de integridade juntos.

## Conteúdo e segurança

- `public/catalog.js`: produtos, variações e preços em centavos.
- `public/index.html`: conteúdo e endereço; `public/style.css`: aparência; `public/app.js`: interação.
- `scripts/`: geração; `worker/handler.mjs`: servidor somente de leitura; `tests/`: verificações.
- `dist/` e `build/`: gerados, fora do Git. Somente os arquivos públicos permitidos entram no Worker.

O Worker aplica CSP, bloqueio de incorporação em outros sites, tipos de conteúdo estritos e demais cabeçalhos HTTP. Aceita apenas GET/HEAD e não expõe o código interno. A sacola tem validação, limites e expiração; nome, endereço e pagamento não são persistidos pelo site. Os hashes de integridade verificam scripts e estilos em relação ao HTML, sem impedir alterações feitas por alguém com acesso à conta de publicação.

Proteja as contas do GitHub e da Cloudflare com autenticação em duas etapas. O site não possui painel administrativo público. A loja precisa conferir valores e disponibilidade: o remetente pode editar a mensagem do WhatsApp. A migração mantém essas proteções no Worker; ainda é necessário confirmar a versão hospedada depois da primeira publicação.

## Fotos e informações

Fotos e cardápio consultados no perfil da Carvalho Brownie no Google Maps em 23/10/2026. As imagens de hambúrguer e barca de açaí do antigo ocupante foram removidas. Fontes DM Sans e Playfair Display do Google Fonts, com alternativas locais.

Fotos e identidade visual continuam pertencendo aos respectivos titulares; este repositório não concede licença sobre esses materiais. Confirme com a empresa o catálogo, preços, telefone e condições de entrega antes de operar como canal oficial.

https://www.google.com/maps/search/?api=1&query=Carvalho+Brownie+Carnaiba


## Painel de administração (/admin)

A Carvalho cadastra, edita e exclui produtos em `https://SEU-SITE/admin`, com usuário e senha.

- Os produtos ficam em um banco Cloudflare D1 (binding `DB`). Na primeira vez que ela entrar, os 21 produtos de `public/catalog.js` são copiados para o banco. Depois disso, o site público lê do banco. Se o banco ainda não foi usado, o site continua usando `catalog.js`.
- Sessão por cookie assinado (`HttpOnly`, `Secure`, `SameSite=Strict`, 8 h). Bloqueio por 15 min após 5 tentativas erradas por IP.
- A senha **nunca** vai para o repositório. Ela é um segredo do Worker.

### Configurar (uma vez)

No painel da Cloudflare: Workers & Pages → carvalho-brownie → Settings → Variables and Secrets, e adicione:

| Nome | Tipo | Valor |
| --- | --- | --- |
| `ADMIN_USER` | Texto | nome de usuário da Carvalho (ex.: carvalho) |
| `ADMIN_PASSWORD` | Segredo | senha forte (12+ caracteres) |
| `SESSION_SECRET` | Segredo | texto aleatório com 32+ caracteres |

Pelo terminal, o equivalente é `npx wrangler secret put ADMIN_PASSWORD` (e o mesmo para os outros).
O banco D1 é criado automaticamente no primeiro deploy (veja `wrangler.jsonc`).
Para trocar a senha, altere `ADMIN_PASSWORD`. Para deslogar todos, altere `SESSION_SECRET`.

Observação: o painel não envia fotos. Cada produto usa uma das ilustrações do site (brownie, taça, salgado, refeição, bebida).
