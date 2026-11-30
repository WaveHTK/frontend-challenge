# Arquitetura — Jungle Forge

## 1. Visão geral e stack

A aplicação **Jungle Forge** é uma SPA desenvolvida em **React** e **TypeScript** com **Vite**, estruturada para cobrir os fluxos de descoberta, compra e conta do colecionador em *desktop*, *tablet* e *mobile*.

- **Roteamento:** **TanStack Router** para navegação, parâmetros de busca sincronizados com a URL e proteção de rotas privadas.
- **Estado remoto e cache:** **TanStack Query** para consultas, *mutations*, cache, *retries* e sincronização de dados.
- **Transporte HTTP:** **Axios** centralizado para chamadas REST.
- **Interface e estilo:** **Tailwind CSS** e componentes **shadcn/ui**, com *skeletons* de *shimmer* em áreas dependentes de dados e respeito à preferência por movimento reduzido.
- **Mocks e tempo real:** **MSW** na camada de rede e **Socket.IO** (`src/lib/realtime.ts`) para eventos ao vivo.
- **Qualidade:** **Playwright** para testes E2E e regressão visual, e **Lighthouse** para auditorias de desempenho, acessibilidade, boas práticas e SEO.

## 2. Organização do projeto

- `src/lib/routes`: definição de rotas, parâmetros de busca e guardas de acesso.
- `src/lib/pages.tsx`: páginas e fluxos da aplicação.
- `src/lib/mocks/browser.ts`, `database.ts` e `handlers.ts`: configuração do MSW, estado simulado, *handlers* REST e rota de *reset* (`POST /api/debug/reset`).
- `src/lib/realtime.ts`: cliente e integração em tempo real via Socket.IO.
- `e2e/`: especificações de testes E2E, *helpers* e *snapshots* de regressão visual.
- `lighthouse-audits/`: relatórios HTML e JSON das auditorias de performance e qualidade.

## 3. Contratos REST e eventos Socket.IO

### Recursos REST simulados
A camada MSW expõe endpoints simulados para:
- **Sessão e conta:** cadastro, login, consulta de sessão, logout e expiração.
- **NFTs:** listagem com busca, filtros, ordenação e paginação, além de detalhe por identificador.
- **Favoritos:** consulta, inclusão e remoção para utilizador autenticado.
- **Carrinho:** consulta, inclusão, alteração de quantidade e remoção de itens.
- **Cotação:** validação de cupom, disponibilidade, descontos, taxas e totais.
- **Pedidos:** criação com chave de idempotência, consulta de estado e recibo.
- **Perfil e carteiras:** consulta e atualização de dados/avatar/senha e gestão de carteiras principal e secundária.

As respostas cobrem cenários de sucesso, resultados vazios, validação, sessão inválida/expirada, permissão, recurso inexistente, conflito de disponibilidade e falhas transitórias/de rede.

### Eventos em tempo real (Socket.IO)
- `nft.updated`: propaga alterações de preço e disponibilidade para catálogo, detalhe e carrinho.
- `order.updated`: atualiza o estado do pedido (`pendente`, `confirmado` ou `recusado`).

### Ordenação, duplicatas, limpeza e reconciliação
- Os eventos carregam identidade estável, recurso afetado e versão/sequência para descartar mensagens antigas ou duplicadas sem regredir estados mais recentes nem reaplicar efeitos.
- *Listeners* e *subscriptions* são encerrados ao sair do ciclo de vida ou na troca de sessão.
- Após reconexão, os recursos ativos são reconciliados com a API REST para manter consistência.

## 4. Sessão, carrinho, cache e idempotência

- **Sessão:** recuperável após *refresh*, com bloqueio de rotas privadas quando não autenticado, tratamento de expiração (incluindo retomada de contexto) e limpeza de dados privados em cache ao terminar sessão ou trocar de utilizador.
- **Carrinho e valores:** suporta adição, alteração de quantidade, remoção e cupom, preservando itens após *refresh* e autenticação. Valores em ETH são tratados como *strings* decimais e a cotação da API serve de referência para o pedido, exigindo nova confirmação se houver alteração antes de concluir.
- **Cache e atualização otimista:** o TanStack Query isola consultas por chave e parâmetros, aplica invalidação após *mutations* e eventos e suporta atualização otimista com *rollback* em falha (ex.: favoritos).
- **Idempotência e pedidos:** a criação de pedidos usa chave de idempotência para evitar duplicação em cliques repetidos ou *timeouts* e retomar o mesmo pedido. Em caso de falha/recusa, os itens são preservados; na confirmação, apenas o que foi comprado é removido do carrinho e o recibo reflete o *snapshot* do pedido.

## 5. Limitações, decisões de UX e desvios do Figma

- **Ambiente simulado:** não há integração com *blockchain* real, extensões de carteira ou *backend* de produção; pagamentos, carteiras e eventos operam de forma simulada.
- **Transporte de tempo real e mocks:** o transporte usa `VITE_REALTIME_URL` quando configurada, com *fallback* para `wss://realtime.junglegaming.local` em `src/lib/realtime.ts`, e a ativação no *browser* segue a configuração de ambiente definida no projeto.
- **Acessibilidade e responsividade:** foco visível, navegação por teclado, *labels* e mensagens acessíveis, prevenção de *overflow* horizontal e adaptação entre *mobile* (`390px`), *tablet* (`768px`) e *desktop* (`1440px`).
- **Desvios em relação ao Figma:**
  - *Registe aqui quaisquer ajustes visuais, de rota, de espaçamento, de asset ou de comportamento adotados durante a implementação em relação ao protótipo do Figma.*
