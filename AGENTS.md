# Forninho da Didi

Projeto independente: Next.js 16, React 19, TypeScript, Tailwind v4, HeroUI v3, React Hook Form e Zustand (somente sacola).
Leia README.md e os guias instalados em node_modules/next/dist/docs antes de alterar APIs de Next.

- Sem banco. Catálogo, categorias e configurações em content/catalog.json, validados por lib/catalog-schema.ts.
- Pedidos não são persistidos; WhatsApp é o canal de confirmação.
- Nunca colocar credenciais, dados de clientes ou dados de pedidos no repositório público.
- Não inventar preços, telefone, horários ou endereço.
- Formulários com React Hook Form. Não usar any, alert, shadcn ou novas stores.
- Preservar autenticação de servidor, origem, validação e controle de concorrência por SHA.
- Não alterar as artes ou preços nelas sem autorização; dados estruturados são a fonte dos preços atuais.
- Validar com npm run lint, npm run typecheck, npm test e npm run build.
- Respeitar redução de movimento, teclado e layouts móveis.
- Não aplicar regras visuais, banco, permissões ou diagramas específicos da RAYX neste projeto.


<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
