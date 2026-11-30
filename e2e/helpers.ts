import { expect, type Page } from '@playwright/test';

export async function resetScenario(page: Page, scenario = 'default') {
  await page.goto('/');
  await page.evaluate(async (sc) => {
    localStorage.clear();
    sessionStorage.clear();
    await fetch('/api/debug/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenario: sc }),
    });
  }, scenario);
  await page.reload({ waitUntil: 'networkidle' });
}

export async function loginAsDemoUser(page: Page) {
  await page.goto('/login');
  await page.getByLabel(/e-mail/i).fill('lucas@junglegaming.io');
  await page.getByLabel(/palavra-passe|senha/i).fill('Password123!');
  await page.getByRole('main').getByRole('button', { name: /entrar|iniciar sessão/i }).click();
  await expect(page.getByText(/lucas/i).first()).toBeVisible();
}