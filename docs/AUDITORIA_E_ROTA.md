# AUTO MARGEM | Auditoria técnica e rota de continuidade

Data da inspeção: 30/12/2026

## 1. Estado real do repositório

A branch principal `main` contém os arquivos de configuração do projeto, mas não contém o código-fonte da aplicação. Foram confirmados `README.md`, `package.json`, `index.html`, `vite.config.ts`, `tailwind.config.ts`, os arquivos TypeScript de configuração, `.gitignore` e `.env.example`.

Os seguintes caminhos esperados não existem na branch consultada: `src/main.tsx`, `src/App.tsx`, `src/domain/finance/calculator.ts`, `supabase/config.toml`, `supabase/migrations/`, `tests/` e `docs/IMPLEMENTATION_STATUS.md`.

O `index.html` aponta para `/src/main.tsx`. Portanto, a aplicação não pode iniciar no estado atual do repositório. O `tsconfig.app.json` também inclui diretórios `src` e `tests` que ainda não foram publicados.

## 2. Pacote de código analisado

Também foi inspecionado o pacote `auto-margem-v1.0.0(2).zip` fornecido nesta conversa. Ele contém 67 arquivos de projeto, incluindo 41 arquivos TypeScript/TSX, dez migrations SQL, testes e documentação. A árvore interna não está sincronizada com a branch `main`.

A revisão estática encontrou:
- Nenhuma importação relativa quebrada entre os arquivos TypeScript/TSX verificados.
- As chamadas RPC identificadas no cliente têm funções correspondentes nas migrations: `bootstrap_organization`, `cancel_sale`, `mark_expense_incurred`, `record_expense_payment`, `record_sale` e `record_sale_receipt`.
- O pacote não contém `package-lock.json`, portanto a instalação não é reproduzível por `npm ci`.
- A instalação de dependências não terminou neste ambiente por timeout de rede.
- A verificação TypeScript não pôde concluir: faltam os pacotes e tipos `node`, `vite/client` e `vitest/globals`.
- As migrations ainda não foram aplicadas a um projeto Supabase real e não há evidência de testes reais de RLS, RPC, concorrência ou isolamento entre organizações.

## 3. O que já existe no pacote

- Interface React com Dashboard, Estoque, Financeiro, Vendas, Relatórios e Configurações.
- Modo demonstração com dados em memória.
- Motor financeiro com Decimal.js.
- Fluxos de cadastro de veículos, despesas, reconhecimento de despesas planejadas, pagamentos parciais, vendas e recebimentos.
- Adaptadores demo e Supabase.
- Dez migrations SQL com schema multi-organização, RLS, triggers e RPCs.
- Três arquivos de testes unitários e um arquivo Playwright com dois cenários E2E.
- Documentação de arquitetura, regras de domínio, segurança e estado de implementação.

## 4. Limites funcionais conhecidos

A documentação do próprio pacote classifica a entrega como fundação, não como produto pronto para produção. Permanecem pendentes:
1. Seletor de organização e filial para usuários com múltiplos vínculos.
2. Gestão de usuários, convites e permissões na interface.
3. Telas completas de aquisição, pagamentos e estornos.
4. Reembolsos e devoluções de excedentes na interface.
5. Transferências e transferência de responsabilidade na interface.
6. Fluxo de caixa, contas a pagar/receber e saldo inicial na interface.
7. Categorias, anexos, fotos, documentos e limites de armazenamento.
8. Relatórios com filtros e exportação PDF/Excel.
9. Alertas, busca global, preferências, tema escuro e auditoria operacional completa.
10. Testes reais das migrations, RLS, RPCs, idempotência e concorrência.

O modo demonstração mantém alterações apenas em memória. Ele serve para avaliar navegação e fluxos visuais, não para persistir dados nem representar um ambiente operacional real.

## 5. Rota recomendada

### Fase A | Restaurar a fonte no GitHub
Publicar a árvore completa do pacote na raiz do repositório, preservando a estrutura `src/`, `supabase/`, `tests/` e `docs/`. Comparar os arquivos de configuração da raiz com os equivalentes do pacote e resolver divergências. Gerar e versionar `package-lock.json`.

Critério de saída: `src/main.tsx`, `src/App.tsx`, migrations, testes e documentação acessíveis na branch `main`.

### Fase B | Preview de demonstração
Executar instalação, testes unitários e build em CI. Publicar o artefato estático no GitHub Pages com base path correto e fallback SPA. O preview deve abrir sem credenciais Supabase em modo demonstração e exibir claramente que os dados são fictícios e voláteis.

Critério de saída: workflow verde e URL pública de preview navegável em Dashboard, Estoque, Financeiro, Vendas, Relatórios e Configurações.

### Fase C | Estabilizar a fundação
Corrigir todos os erros de TypeScript/build/testes. Validar responsividade, formulários, estados vazios, erros, cálculos e consistência entre as telas. Revisar se o modo demo não pode ser confundido com produção.

Critério de saída: build repetível, testes unitários verdes e E2E essenciais aprovados.

### Fase D | Validar backend
Criar ambiente Supabase de desenvolvimento, aplicar migrations em banco limpo, verificar policies e testar RPCs com duas organizações e diferentes papéis. Validar atomicidade, idempotência, ledger e concorrência.

Critério de saída: evidências de testes de isolamento e operações financeiras no PostgreSQL/Supabase real.

### Fase E | Completar o produto
Implementar as telas e operações pendentes listadas na seção 4, seguindo os Documentos Mestres aprovados. Só depois iniciar preparação de produção, observabilidade, backup, termos, privacidade e cobrança.

## 6. Segurança e publicação

- Não adicionar chave `service_role`, senha, token ou segredo ao frontend ou ao repositório.
- Não conectar dados reais ao preview público.
- Não considerar migrations escritas como migrations validadas.
- Não chamar a demonstração pública de produção.
- A publicação do preview estático não equivale a liberar o SaaS para clientes.

## 7. Bloqueio atual

A infraestrutura de preview pode ser preparada no repositório, mas o preview só poderá compilar quando a árvore de código do pacote estiver efetivamente publicada. A inspeção confirmou que a branch atual ainda não contém essa árvore.

## 8. Achados adicionais da revisão de código e banco

### Segurança / backend
- As policies da tabela `documents` verificam acesso à entidade vinculada, mas as policies de `storage.objects` da migration 0002 verificam somente associação à organização pelo primeiro segmento do caminho. Assim, um membro limitado a uma filial pode conseguir ler objetos de outras filiais da mesma organização se conhecer/obtiver o caminho. Antes de armazenar documentos reais, a autorização do Storage precisa herdar o escopo da entidade vinculada, ou o acesso precisa ser mediado por URLs assinadas geradas após validação de filial.
- A trigger `lock_direct_expense_vehicle` da migration 0007 corrige `branch_id` de despesas diretas para a filial operacional do veículo e rejeita divergências. É uma proteção útil, mas precisa de testes específicos durante transferências de veículo e mudança de responsabilidade.
- A trigger `validate_financial_transaction_origin` também valida acesso à filial no momento da gravação do livro financeiro. Esse controle é importante porque algumas RPCs validam papel organizacional e deixam a validação de filial para a trigger. O comportamento precisa ser testado por papel e por filial, não apenas lido no SQL.
- A autorização de leitura de `audit_logs` e `branch_memberships` merece decisão explícita: as policies iniciais são organizacionais, não estritamente limitadas à filial.

### UX / integridade operacional
- O formulário de cadastro cria veículos com status `preparation`, mas a interface atual não apresenta um fluxo claro para mudar o veículo para `available`. Como a tela de vendas só oferece veículos disponíveis/reservados, o usuário pode cadastrar um veículo e não conseguir avançar pelo fluxo comercial sem uma operação adicional que ainda não está exposta.
- O simulador recebe o valor de aquisição e custos adicionais digitados manualmente; ele não soma automaticamente as despesas diretas já registradas para o veículo. O resultado é um cenário hipotético e pode divergir da rentabilidade real exibida após a integração dos custos.
- O formulário de aquisição usa coerção para `number` antes de converter o valor para string. Para preservar a representação decimal digitada desde a entrada, o valor monetário deve permanecer como string e ser validado sem conversão binária no formulário.
- O modo demonstração é volátil: alterações são mantidas em memória e desaparecem ao recarregar a página. Isso é aceitável para um preview visual, mas precisa ser informado de forma visível e não pode ser confundido com persistência real.

## 9. Infraestrutura de preview preparada

Foi adicionado `.github/workflows/preview.yml`, que instala dependências, executa testes unitários, compila o projeto, cria fallback SPA e publica o artefato no GitHub Pages. O `vite.config.ts` agora define o caminho base `/projetoautomargem/` em GitHub Actions.

O workflow verifica a existência de `src/main.tsx` e `src/App.tsx` antes de compilar. Como esses arquivos ainda não estão na branch, a publicação permanece bloqueada até a restauração da árvore de código. O GitHub Pages também precisa estar habilitado para publicação por Actions nas configurações do repositório.
