# Forninho da Didi

Catálogo de empadas e encomendas por WhatsApp, com identidade baseada nas artes originais fornecidas. Projeto independente da RAYX.

## Tecnologias

Next.js 16 App Router, React 19, TypeScript estrito, Tailwind CSS v4, HeroUI v3, Zustand para a sacola e React Hook Form para os formulários. Sem banco de dados.

## Começar

Use Node.js 22 ou superior.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Abra http://localhost:3000. O catálogo público funciona sem credenciais, usando `content/catalog.json`. A sacola persiste no navegador; nome, endereço e observações não são persistidos nem enviados ao servidor.

## Conteúdo inicial e referências

As imagens originais fornecidas estão em `public/images`. Foram preservadas, sem alteração dos produtos ou do logo. As artes contêm preços históricos: o aviso do catálogo esclarece que não são preços vigentes. Todos os preços estruturados começam como `null` (sob consulta), e o telefone fica vazio até confirmação. Sabores e combos foram extraídos das artes: carne seca 250 g, camarão 250 g, chocolate com avelã e combos com Coca-Cola 350 ml. Descrições são editoriais e devem ser revisadas pela loja.

A tipografia usa fontes alternativas locais caso Barlow Condensed, Satisfy e DM Sans não estejam instaladas. Não exige baixar fontes durante o build.

## Painel e GitHub

Acesse `/admin`. Configure no servidor:

| Variável | Uso |
| --- | --- |
| ADMIN_PASSWORD | Senha administrativa com pelo menos 16 caracteres |
| SESSION_SECRET | Segredo aleatório com pelo menos 32 caracteres |
| GITHUB_TOKEN | Token fine-grained restrito somente a este repositório, Contents: read/write |
| GITHUB_OWNER | renatogsantos |
| GITHUB_REPO | forninho-da-didi |
| GITHUB_BRANCH | main |
| SITE_URL | Origem exata do site, por exemplo https://seu-dominio.com |

Não coloque tokens no código, JSON, variáveis NEXT_PUBLIC ou mensagens de commit. Gere os segredos no seu gerenciador de senhas. O painel permanece bloqueado sem configuração válida.

O painel permite criar/editar/remover produtos e categorias, preços, disponibilidade, destaques e configurações da loja. Preços são informados em centavos (1250 = R$ 12,50); vazio significa sob consulta. Todas as alterações são salvas em um único commit de `content/catalog.json` pela API Contents do GitHub, com SHA para impedir sobrescritas concorrentes. Um conflito preserva o formulário e pede revisão. Não há histórico de clientes ou pedidos no GitHub.

Para imagens novas, envie JPG/PNG/WebP em `public/images` pelo GitHub e informe o caminho `/images/nome.ext` no produto. A imagem deve estar publicada antes de ser vinculada. O painel não faz upload binário. Use apenas imagens locais confiáveis; SVG exige revisão de origem.

Quando a integração está configurada, a vitrine lê o catálogo remoto a cada visita. Em falha de leitura, usa o catálogo do último deploy como fallback; assim, informações podem ficar antigas durante indisponibilidade do GitHub. Uma edição no painel também pode disparar um novo deploy se a hospedagem estiver vinculada ao repositório. Imagens novas exigem deploy.

## Encomendas

O visitante filtra produtos, adiciona itens, informa nome, retirada/entrega, endereço e observações. O botão abre uma mensagem revisável no WhatsApp; **não envia automaticamente nem confirma a compra**. A loja confirma disponibilidade, preços, taxa de entrega, prazo e pagamento. O envio fica desabilitado enquanto o WhatsApp não for configurado. Não existe integração com pagamento, estoque transacional ou cálculo de frete.

## Segurança e limites

Sessão de oito horas assinada com HMAC, cookie HttpOnly/SameSite Strict, Secure em produção, senha comparada com scrypt e comparação de tempo constante. Endpoints administrativos conferem sessão no servidor; mutações verificam a origem e limitam o corpo do request. Os dados são validados com Zod, sem campos extras e com vínculos de categoria. Token GitHub permanece no servidor e as respostas administrativas usam no-store.

Antes de liberar o painel na internet, ative limite de tentativas no firewall da hospedagem para POST /api/admin/session. Não há limitador distribuído em banco, conforme a arquitetura sem banco de dados. Rotacionar SESSION_SECRET invalida todas as sessões. Configurar SITE_URL corretamente é obrigatório em produção.

Dados do checkout ficam apenas em memória até a navegação ao WhatsApp. A sacola guarda somente IDs e quantidades em localStorage. Nenhum tracker foi incluído.

## Testes e validação

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

Os testes automatizados cobrem contrato do catálogo, integridade, centavos, variantes de retirada/entrega, montagem segura da mensagem, indisponibilidade, assinatura, expiração e adulteração de sessão. Não enviam mensagens nem escrevem no GitHub.

O workflow GitHub Actions executa lint, tipos, testes e build. Um arquivo de workflow versionado não comprova que o CI remoto já executou.

## Hospedagem

Importe o repositório em uma hospedagem com suporte a Next.js/Node, como Vercel, configure as variáveis e publique. Não use GitHub Pages: os endpoints e o painel precisam de servidor. Repositório público e site hospedado são publicações distintas. Credenciais e dados comerciais não confirmados precisam ser configurados antes de receber encomendas reais.
