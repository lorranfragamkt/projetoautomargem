# AUTO MARGEM

SaaS de gestão financeira e operacional por veículo para lojas independentes de seminovos e usados.

## Stack

- React 19, TypeScript e Vite
- Tailwind CSS
- Supabase Auth, PostgreSQL, Row Level Security e Storage
- Supabase Edge Functions para convites de membros
- Decimal.js para cálculos monetários
- Vitest, Playwright, jsPDF e SheetJS

## Banco Supabase provisionado

O projeto Supabase de produção **Projeto Auto Margem** (referência **mpuafvhrvajiucvxdnep**) está provisionado.

- Migrations **0001 a 0018** aplicadas em sequência e registradas no histórico remoto.
- 17 tabelas no schema **public**, todas com RLS habilitado.
- Políticas de acesso por organização e filial nas tabelas multi-tenant.
- Bucket privado **auto-margem-documents**, com limite de 20 MB e quatro políticas de Storage.
- RPCs transacionais para despesas, vendas, recebimentos, transferências, comissões e pagamentos.
- Funções SECURITY DEFINER sem permissão de execução para o papel anon.
- Tipos TypeScript regenerados a partir do schema remoto.

### Edge Function

A função **invite-member** está implantada no projeto Supabase, status **ACTIVE**, com verificação JWT habilitada. Ela lê SUPABASE_URL, SUPABASE_PUBLISHABLE_KEYS e SUPABASE_SECRET_KEYS do ambiente gerenciado do Supabase, com fallback para as variáveis legadas SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY. Não exige secrets customizados para essas chaves padrão. A chave administrativa é usada exclusivamente no runtime da Edge Function e nunca deve ser exposta no frontend ou cadastrada na Vercel. Os valores das chaves não são registrados no README nem em logs.

## Variáveis de ambiente na Vercel

Configure somente estas duas variáveis no projeto Vercel:

| Variável | Valor |
|---|---|
| VITE_SUPABASE_URL | https://mpuafvhrvajiucvxdnep.supabase.co |
| VITE_SUPABASE_ANON_KEY | Chave pública anon do projeto Supabase |

Não configure SUPABASE_SERVICE_ROLE_KEY na Vercel. A aplicação web utiliza exclusivamente a chave pública anon; o isolamento e as permissões são aplicados pelo RLS e pelas RPCs.

## Deploy na Vercel

- Framework preset: Vite
- Build command: npm run build
- Output directory: dist
- Install command: npm install

Após cadastrar as duas variáveis, faça um novo deploy para que o Vite incorpore a configuração ao bundle.

## Desenvolvimento local

Requisitos: Node.js 22 LTS ou superior e npm 10+.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Sem as variáveis Supabase, o app abre em modo demonstração. Os dados demonstrativos ficam em memória e não devem ser usados como dados reais.

## Validação

```bash
npm test
npm run typecheck
npm run build
npm run test:ui
```

O GitHub Actions executa testes unitários, TypeScript, build de produção e verificação Deno da Edge Function.

## Regras financeiras centrais

- **Custo incorrido:** aquisição + despesas reconhecidas (incorridas, parciais ou pagas). Despesas planejadas ficam fora.
- **Custo projetado:** custo incorrido + despesas planejadas.
- **Capital desembolsado:** saídas de caixa efetivamente liquidadas, separado das obrigações pendentes.
- **Custo de oportunidade:** taxa mensal da organização, com possível override por filial, aplicada ao capital ao longo do tempo conforme as datas do livro financeiro.
- **Resultado de contribuição:** receita da venda menos custo incorrido e despesas variáveis.
- **Lucro líquido ajustado:** resultado de contribuição + retorno bancário/consórcio - custo de oportunidade - custos de garantia - comissões reconhecidas.
- **Garantia legal:** prazo de referência de 90 dias contado da data de entrega registrada na venda.
- **Comissões:** snapshot histórico por beneficiário/regra; o pagamento gera saída de caixa sem deduzir a comissão uma segunda vez do resultado.
- **Devoluções:** registradas como saídas de caixa e abatidas dos recebimentos líquidos da venda.
- **Livro financeiro:** financial_transactions é a fonte oficial do caixa; eventos que exigem atomicidade são processados por RPC.

Os cálculos monetários de domínio usam Decimal.js. Não use number para compor valores financeiros.

## Segurança e operação

- Nunca exponha service_role no navegador, repositório ou variáveis públicas da Vercel.
- RLS deve permanecer habilitado em todas as tabelas tenant-owned.
- Não use modo demonstração em produção.
- Esconder botões não substitui autorização no banco.
- Toda mutação financeira deve ser validada no servidor e registrada no livro financeiro.
- A FIPE é um valor de referência informado, não uma integração automática de cotação.

## Estado da entrega

A base de dados remota está provisionada até a migration **0018**. O app inclui o motor financeiro V2, simulador de teto de compra, gestão de repasse, checklist de vistoria, garantia/pós-venda, receitas extras, comissões, aging e exportações gerenciais PDF/Excel.

A implantação do schema e da Edge Function foi confirmada. A homologação funcional ponta a ponta com usuários reais, convites por e-mail e permissões de cada perfil deve ser realizada com contas de teste antes de liberar o produto para clientes.
