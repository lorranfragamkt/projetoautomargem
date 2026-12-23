# AUTO MARGEM

SaaS de gestão financeira e rentabilidade por veículo para lojas independentes de seminovos.

## Stack
- React 19 + TypeScript + Vite
- Tailwind CSS, React Router e TanStack Query
- React Hook Form + Zod
- Supabase Auth / PostgreSQL / Storage
- Decimal.js para cálculos monetários
- Vitest e Playwright

## Requisitos
- Node.js 22 LTS ou superior
- npm 10 ou superior
- Projeto Supabase para persistência e autenticação reais

## Rodar localmente
```bash
npm install
cp .env.example .env.local
npm run dev
```

Sem variáveis Supabase, a aplicação abre em modo demonstração. Os dados demonstrativos ficam em memória e não devem ser usados como dados reais nem em produção.

Para conectar um Supabase, preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em `.env.local`, aplique as migrations em `supabase/migrations` e conclua a configuração de Auth/organização descrita em `docs/IMPLEMENTATION_STATUS.md`.

## Scripts
```bash
npm run dev
npm run typecheck
npm test
npm run build
npm run test:ui
```

## Regras financeiras
O motor financeiro em `src/domain/finance` utiliza Decimal.js. Não use `number` para cálculos monetários de domínio. A persistência deve usar PostgreSQL `NUMERIC(14,2)`.

- Custo incorrido = aquisição líquida + despesas diretas incorridas.
- Custo projetado = custo incorrido + despesas diretas planejadas.
- Capital desembolsado = pagamentos efetivos líquidos.
- Obrigações pendentes = aquisição pendente + despesas incorridas ainda não liquidadas.
- Lucro bruto = preço de venda - custo direto incorrido.
- Margem de contribuição = lucro bruto - despesas variáveis da venda.
- ROI = margem de contribuição / custo incorrido.

O livro `financial_transactions` é a fonte oficial do caixa. Eventos de origem e movimentações devem ser gravados atomicamente por RPC.

## Segurança
- Nunca exponha `service_role` no frontend.
- RLS deve permanecer habilitada em todas as tabelas tenant-owned.
- Não use modo demonstração em produção.
- Esconder botões não substitui autorização.
- Toda mutação financeira deve ser validada no servidor e registrada em auditoria.

## Estado da entrega
A fundação contém interface de demonstração, domínio financeiro, testes e migrations iniciais. Autenticação completa, onboarding de organização, fluxo de venda e demais RPCs operacionais ainda precisam ser finalizados e validados contra um projeto Supabase real. Consulte `docs/IMPLEMENTATION_STATUS.md`.
