# ABATTI · Controle de estoque e tabela de valores

Sistema web para cadastrar produtos com fotos, controlar estoque e manter a tabela de valores atualizada.
Funciona no computador e no celular, com login, perfis de acesso e histórico de todas as alterações.

Preparado para milhares de produtos: listagem paginada no servidor, busca indexada sem acentos,
fotos convertidas automaticamente em miniaturas leves (WebP) e carregamento sob demanda.

---

## 1. Requisitos

- **Node.js 22 ou 24 (LTS)**: baixe em https://nodejs.org (versão LTS).
- **VS Code** (recomendado).

Para conferir a versão instalada, rode `node -v` no terminal.

## 2. Primeira execução

Abra a pasta `abatti-estoque` no VS Code e, no terminal (menu **Terminal > Novo Terminal**):

```bash
npm install
npm run dev
```

Pronto. Abra **http://localhost:5173** no navegador.

| Acesso inicial | |
|---|---|
| E-mail | `admin@abatti.com.br` |
| Senha  | Consulte `ADMIN_PASSWORD` em `server/.env` (gerada aleatoriamente na primeira execução) |

No primeiro acesso o sistema pede para criar uma senha nova.
Para usar outro e-mail e senha iniciais, copie `server/.env.example` para `server/.env` e defina uma senha única com ao menos 16 caracteres antes do primeiro `npm run dev`.

> Atalho: no VS Code, `Ctrl+Shift+B` (ou `Cmd+Shift+B` no Mac) também inicia o sistema.

### Testar com produtos de exemplo (opcional)

```bash
npm run seed:demo          # cria 600 produtos com fotos ilustrativas
npm run seed:demo -- 1000  # quantidade personalizada
```

Útil para ver o sistema com volume real. Para começar do zero depois, apague as pastas
`server/data` e `server/storage` (com o sistema parado) e rode `npm run dev` de novo.

### Abrir no celular

Com o computador e o celular na mesma rede Wi-Fi, o terminal mostra um endereço como
`Network: http://192.168.0.10:5173`. Abra esse endereço no celular.

---

## 3. O que o sistema faz

- **Painel**: resumo do estoque, últimas alterações de valor e produtos para repor.
- **Produtos**: busca por nome, SKU ou código de barras (tecla `/` foca a busca), filtros por categoria
  e situação do estoque, ordenação, visualização em lista ou grade, exportação para planilha (CSV/Excel).
- **Tela do produto**: fotos com ampliação, valor com data da última atualização, estoque, custo, margem,
  descrição, histórico de valores e de movimentações.
- **Cadastro e edição**: até 8 fotos por produto (arrastar e soltar no computador, câmera/galeria no celular),
  a primeira é a capa.
- **Tabela de valores**: altere vários valores como numa planilha (Enter vai para o próximo item),
  reajuste em lote por percentual com arredondamento (,90 ou inteiro). Nada é gravado até clicar em
  **Salvar alterações**, e tudo vai para o histórico com data, usuário e motivo.
- **Movimentação de estoque**: entrada, saída e ajuste de inventário, com saldo registrado.
- **Categorias** e **Usuários** (perfis Administrador, Editor e Consulta).

---

## 4. Estrutura do projeto

```
abatti-estoque/
├── server/                     API (Node.js + Express + SQLite)
│   ├── .env                    configurações (criado automaticamente na 1ª execução)
│   ├── data/                   banco de dados (abatti.db)            <- fazer backup
│   ├── storage/uploads/        fotos dos produtos                    <- fazer backup
│   ├── scripts/                dados de demonstração e redefinição de senha
│   └── src/
│       ├── config/env.ts       leitura e validação das configurações
│       ├── db/                 conexão, migrações e dados iniciais
│       ├── lib/                utilitários (imagens, CSV, busca, erros)
│       ├── middleware/         autenticação, segurança, upload, erros
│       └── modules/            uma pasta por área do sistema
│           ├── auth/           login, sessão e troca de senha
│           ├── products/       routes -> service (regras) -> repository (SQL)
│           ├── categories/
│           ├── users/
│           └── dashboard/
│
└── web/                        Interface (React + TypeScript + Tailwind)
    └── src/
        ├── api/                cliente HTTP, endpoints e tipos
        ├── components/ui/      componentes visuais reutilizáveis
        ├── components/layout/  menu lateral, barra inferior, logotipo
        ├── features/           uma pasta por tela
        ├── lib/                formatação (R$, datas), permissões
        └── styles/index.css    cores, fontes e tokens de design
```

**Tecnologias:** React 19, React Router, TanStack Query, Tailwind CSS 4, Radix UI (acessibilidade),
Lucide (ícones), Express 5, SQLite (better-sqlite3), Sharp (fotos), Zod (validação), bcrypt e JWT.

### Onde mexer

| Quero... | Arquivo |
|---|---|
| Mudar cores ou fontes | `web/src/styles/index.css` (bloco `@theme`) |
| Adicionar item no menu | `web/src/components/layout/navigation.ts` |
| Adicionar campo no produto | 1. nova migração em `server/src/db/migrations.ts` · 2. `products.schemas.ts` e `products.repository.ts` · 3. `web/src/api/types.ts` e `ProductFormPage.tsx` |
| Mudar regra de negócio | `server/src/modules/<área>/*.service.ts` |
| Limites de fotos | `server/.env` (`MAX_UPLOAD_MB`, `MAX_IMAGES_PER_PRODUCT`) |

Migrações: **nunca edite uma migração já aplicada**; adicione uma nova ao final da lista
(ex.: `002_add_brand`). Ela roda sozinha na próxima inicialização.

---

## 5. Segurança

- Senhas com bcrypt (custo 12); senha provisória obrigatoriamente trocada no primeiro acesso.
- Sessão em cookie `httpOnly` + `SameSite=Strict` (inacessível a scripts), expira em 10 h.
- Proteção contra CSRF por verificação de origem; cabeçalhos de segurança (Helmet/CSP).
- Limite de tentativas de login (10 a cada 15 min) e limite geral de requisições.
- Todas as entradas validadas no servidor (Zod); consultas SQL sempre parametrizadas.
- Fotos validadas pelo conteúdo real do arquivo e regravadas (remove metadados como GPS).
- Fotos só podem ser vistas por usuários logados.
- Perfis de acesso verificados no servidor, não só na tela.

---

## 6. Publicar em produção

```bash
npm run build      # compila interface e API
npm start          # sobe tudo em http://localhost:3333 (API + interface)
```

Antes de publicar, em `server/.env`:

- `NODE_ENV=production`
- `COOKIE_SECURE=true` (exige HTTPS; use um proxy como Nginx, Caddy ou o painel da sua hospedagem)
- `JWT_SECRET` longo e aleatório (gerado automaticamente na primeira execução)

Para manter rodando em servidor, use um gerenciador de processos como `pm2`
(`npx pm2 start npm --name abatti -- start`).

### Backup

Copie regularmente as pastas `server/data` e `server/storage`. Elas contêm todo o banco e as fotos.

### Escala

SQLite em modo WAL atende com folga dezenas de milhares de produtos e vários usuários simultâneos.
Se no futuro houver necessidade de múltiplos servidores, a camada `*.repository.ts` concentra o SQL
para facilitar a migração para PostgreSQL.

---

## 7. Problemas comuns

| Sintoma | Solução |
|---|---|
| `npm install` falha em `better-sqlite3` ou `sharp` | Use Node 22 ou 24 LTS. Apague `node_modules` e rode `npm install` de novo. |
| "Sem conexão com o servidor" | Verifique se o terminal mostra `[api] ABATTI Estoque rodando`. |
| Porta em uso | Mude `PORT` em `server/.env` e o alvo `API` em `web/vite.config.ts`. |
| Esqueci a senha do administrador | Outro administrador pode redefinir em **Usuários**. Ou, no terminal: `npm run reset-password -- admin@abatti.com.br NovaSenha123` (a senha deverá ser trocada no próximo acesso). |
