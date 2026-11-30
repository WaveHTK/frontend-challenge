# Jungle Forge — NFT Marketplace

Aplicação web de marketplace de NFTs construída com **React**, **TypeScript**, **TanStack Router**, **TanStack Query**, **Axios**, **Socket.IO**, **Tailwind CSS**, **shadcn/ui**, **MSW**, **Playwright** e **Lighthouse**.

## Visão geral e arquitetura

- **Telas e fluxos:** Início, Detalhes do NFT, Carrinho de NFTs, Pagamento, Confirmação de pedido, Login, Cadastro, Perfil do colecionador e Carteiras (com suporte desktop e mobile, rotas privadas protegidas e persistência de estado na URL em busca, filtros, ordenação e paginação).
- **Camada de dados e tempo real:** chamadas HTTP via **Axios**, cache/mutações/invalidação com **TanStack Query**, simulação determinística de API e eventos com **MSW**, e atualizações ao vivo via **Socket.IO** (`nft.updated` e `order.updated`) com tolerância a duplicatas/eventos fora de ordem e reconciliação após reconexão.
- **Documentação detalhada:** consulta [`ARCHITECTURE.md`](./ARCHITECTURE.md) para contratos REST, eventos Socket.IO, política de sessão, carrinho, cache, reconciliação e desvios em relação ao Figma.

## Como executar localmente (checkout limpo)

1. Instala as dependências:
   ```bash
   npm ci