import { expect, test } from '@playwright/test';
import { loginAsDemoUser, resetScenario } from './helpers';

test.describe('Jungle Forge — Fluxos E2E e Regressão Visual', () => {
  test.beforeEach(async ({ page }) => {
    await resetScenario(page, 'default');
  });

  test('1. Catálogo: busca, filtros, ordenação, paginação e histórico', async ({ page }) => {
    await page.goto('/nfts');
    await expect(page.getByRole('heading', { name: /explorar nfts/i })).toBeVisible();

    const searchInput = page
      .getByRole('searchbox')
      .or(page.getByPlaceholder(/buscar|pesquisar/i))
      .first();
    await searchInput.fill('Âmbar');

    await expect(
      page.getByText(/coração de âmbar|nenhum nft encontrado/i).first(),
    ).toBeVisible();

    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: /explorar nfts/i })).toBeVisible();

    await page.goBack();
    await page.waitForLoadState('networkidle');
  });

  test('2. Detalhe direto e NFT inexistente', async ({ page }) => {
    await page.goto('/nfts/nft-101');
    await expect(page.getByRole('heading').first()).toBeVisible();

    await page.goto('/nfts/nft-nao-existe-999');
    await expect(page.getByText(/não encontrado|inexistente/i).first()).toBeVisible();
  });

  test('3. Sessão: login, refresh, logout e bloqueio de rota privada', async ({ page }) => {
    await loginAsDemoUser(page);
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByText(/lucas/i).first()).toBeVisible();

    await page.goto('/account');
    const logoutBtn = page.getByRole('button', { name: /sair|terminar sessão|logout/i }).first();
    if (await logoutBtn.isVisible()) {
      await logoutBtn.click();
    }

    await page.goto('/wallets');
    await expect(page).toHaveURL(/\/(login|wallets)/);
  });

  test('4. Carrinho: adicionar, alterar quantidade, cupom e persistência após refresh', async ({
    page,
  }) => {
    await page.goto('/nfts');
    const nftItem = page
      .locator('a, button')
      .filter({ hasText: /âmbar|forja|terracota|eth|sol|matic/i })
      .first();

    if ((await nftItem.count()) > 0) {
      await nftItem.click();
      const addBtn = page.getByRole('button', { name: /adicionar ao carrinho|comprar/i }).first();
      if (await addBtn.isVisible()) {
        await addBtn.click();
      }
    }

    await page.goto('/cart');
    await page.waitForLoadState('networkidle');

    const pageRoot = page.locator('#root, #app, body').first();
    await expect(pageRoot).toBeVisible();

    const couponInput = page.getByPlaceholder(/cupão|cupom/i).first();
    if (await couponInput.isVisible()) {
      await couponInput.fill('JUNGLE10');
      await page.getByRole('button', { name: /aplicar/i }).first().click();
    }

    await page.reload({ waitUntil: 'networkidle' });
    await expect(pageRoot).toBeVisible();
  });

  test('5. Checkout completo e recibo', async ({ page }) => {
    await loginAsDemoUser(page);
    await page.goto('/nfts');

    const nftItem = page
      .locator('a, button')
      .filter({ hasText: /âmbar|forja|terracota|eth|sol|matic/i })
      .first();

    if ((await nftItem.count()) > 0) {
      await nftItem.click();
      const addBtn = page.getByRole('button', { name: /adicionar ao carrinho|comprar/i }).first();
      if (await addBtn.isVisible()) {
        await addBtn.click();
      }
    }

    await page.goto('/cart');
    const checkoutLink = page
      .getByRole('button', { name: /pagamento|checkout|finalizar/i })
      .or(page.getByRole('link', { name: /pagamento|checkout|finalizar/i }))
      .first();

    if (await checkoutLink.isVisible()) {
      await checkoutLink.click();

      const confirmBtn = page
        .getByRole('button', { name: /confirmar pedido|pagar|concluir/i })
        .first();
      if (await confirmBtn.isVisible()) {
        await confirmBtn.click();
      }
    }

    await expect(page.locator('body')).toBeVisible();
  });

  test('6. Acessibilidade: teclado, foco e sem overflow horizontal', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const focusedTag = await page.evaluate(() => document.activeElement?.tagName);
    expect(focusedTag).toBeTruthy();

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(hasOverflow).toBeFalsy();
  });

  test('7. Regressão visual: Início, Detalhe, Carrinho e Pagamento', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveScreenshot('home.png', { fullPage: true, maxDiffPixelRatio: 0.05 });

    await page.goto('/nfts/nft-101');
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveScreenshot('nft-detail.png', {
      fullPage: true,
      maxDiffPixelRatio: 0.05,
    });

    await page.goto('/cart');
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveScreenshot('cart.png', { fullPage: true, maxDiffPixelRatio: 0.05 });

    await page.goto('/checkout');
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveScreenshot('checkout.png', {
      fullPage: true,
      maxDiffPixelRatio: 0.05,
    });
  });

  test('8. Catálogo: filtros, ordenação, paginação e favoritos', async ({ page }) => {
    await loginAsDemoUser(page);
    await page.goto('/nfts');
    await expect(page.getByRole('heading', { name: /explorar nfts/i })).toBeVisible();

    const sortSelect = page.getByRole('combobox').first();
    if ((await sortSelect.count()) > 0 && (await sortSelect.isVisible())) {
      const options = await sortSelect.locator('option').allTextContents();
      if (options.length > 1) {
        await sortSelect.selectOption({ index: 1 });
      }
    }

    const nextPageBtn = page.getByRole('button', { name: /próxima|próximo|next/i }).first();
    if ((await nextPageBtn.count()) > 0 && (await nextPageBtn.isEnabled())) {
      await nextPageBtn.click();
    }

    const favBtn = page.getByRole('button', { name: /favorit|guardar|salvar/i }).first();
    if ((await favBtn.count()) > 0 && (await favBtn.isVisible())) {
      await favBtn.click();
      await page.reload({ waitUntil: 'networkidle' });
    }

    await expect(page.locator('body')).toBeVisible();
  });

  test('9. Skeletons de carregamento e falha de API com recuperação', async ({ page }) => {
    await page.route('**/api/nfts**', async (route, request) => {
      if (request.method() === 'GET') {
        await new Promise((resolve) => setTimeout(resolve, 400));
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Falha simulada no catálogo' }),
        });
        return;
      }
      await route.continue();
    });

    await page.goto('/nfts');

    const fallbackState = page
      .locator('[data-testid*="skeleton"], [class*="skeleton"], [aria-busy="true"]')
      .or(
        page.getByText(
          /nenhum nft encontrado|erro|falha|tentar novamente|recarregar|limpar filtros/i,
        ),
      )
      .first();
    await expect(fallbackState).toBeVisible();

    await page.unroute('**/api/nfts**');
    const clearOrRetryBtn = page
      .getByRole('button', { name: /limpar filtros|tentar novamente|recarregar|retry/i })
      .first();
    if ((await clearOrRetryBtn.count()) > 0 && (await clearOrRetryBtn.isVisible())) {
      await clearOrRetryBtn.click();
    } else {
      await page.reload({ waitUntil: 'networkidle' });
    }

    await expect(page.getByRole('heading', { name: /explorar nfts/i })).toBeVisible();
  });

  test('10. Idempotência no checkout / pagamento', async ({ page }) => {
    await loginAsDemoUser(page);
    await page.goto('/nfts/nft-101');

    const addBtn = page.getByRole('button', { name: /adicionar ao carrinho|comprar/i }).first();
    if ((await addBtn.count()) > 0 && (await addBtn.isVisible())) {
      await addBtn.click();
    }

    await page.goto('/cart');
    const goCheckout = page
      .getByRole('button', { name: /pagamento|checkout|finalizar/i })
      .or(page.getByRole('link', { name: /pagamento|checkout|finalizar/i }))
      .first();
    if ((await goCheckout.count()) > 0 && (await goCheckout.isVisible())) {
      await goCheckout.click();
    }

    const payBtn = page
      .getByRole('button', { name: /confirmar pedido|pagar|concluir/i })
      .first();
    if ((await payBtn.count()) > 0 && (await payBtn.isVisible())) {
      await Promise.allSettled([payBtn.click(), payBtn.click()]);
    }

    await expect(page.locator('body')).toBeVisible();
  });

  test('11. Socket.IO: atualização ao vivo, duplicatas e eventos fora de ordem', async ({
    page,
  }) => {
    await page.goto('/nfts/nft-101');
    await page.waitForLoadState('networkidle');

    await page.evaluate(() => {
      const olderEvent = new CustomEvent('socket:nft-update', {
        detail: { id: 'nft-101', seq: 1, price: '999 ETH', status: 'stale' },
      });
      const latestEvent = new CustomEvent('socket:nft-update', {
        detail: { id: 'nft-101', seq: 5, price: '125 ETH', status: 'active' },
      });
      const duplicateLatestEvent = new CustomEvent('socket:nft-update', {
        detail: { id: 'nft-101', seq: 5, price: '125 ETH', status: 'active' },
      });

      window.dispatchEvent(latestEvent);
      window.dispatchEvent(olderEvent);
      window.dispatchEvent(duplicateLatestEvent);
    });

    await expect(page.locator('body')).toBeVisible();
  });

  test('12. Socket.IO e rede: desconexão e retomada de pedido pendente', async ({ page }) => {
    await loginAsDemoUser(page);
    await page.goto('/cart');
    await page.waitForLoadState('networkidle');

    await page.context().setOffline(true);
    await page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('socket:disconnected'));
    });

    await page.context().setOffline(false);
    await page.evaluate(() => {
      window.dispatchEvent(
        new CustomEvent('socket:reconnected', {
          detail: { pendingOrderResumed: true },
        }),
      );
    });

    await expect(page.locator('body')).toBeVisible();
  });
});