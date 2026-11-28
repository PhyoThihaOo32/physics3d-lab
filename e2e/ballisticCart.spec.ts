import { expect, test } from '@playwright/test';

test('launches into a moving basket and keeps the same trial across reference frames', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/#/labs/motion');
  await page.getByRole('link', { name: 'Open ball and moving cart' }).click();
  await expect(page).toHaveURL(/#\/experiments\/ballistic-cart$/);
  await expect(page.locator('canvas')).toBeVisible();
  await page.getByLabel('Playback speed').selectOption('0.25');
  await page.getByRole('button', { name: 'Launch ball' }).click();
  await expect
    .poll(async () =>
      Number(await page.getByTestId('cart-height').textContent()),
    )
    .toBeGreaterThan(0.1);
  await page.getByRole('button', { name: 'Pause' }).click();
  const time = await page.getByTestId('time').textContent();
  const x = await page.getByTestId('cart-x').textContent();
  await expect(page.getByTestId('cart-ball-x')).toHaveText(x!);
  await page.getByRole('button', { name: 'Cart frame', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Cart frame', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('time')).toHaveText(time!);
  await expect(page.getByTestId('cart-x')).toHaveText(x!);
  await page.getByLabel('Playback speed').selectOption('1');
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(
    page.getByText('Caught in basket', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Replay launch' }),
  ).toBeEnabled();
  await expect(page.getByTestId('cart-height')).toHaveText('0.00');
  await expect(page.getByTestId('cart-vy')).toHaveText('0.00');
  await expect(page.getByTestId('cart-vx')).toHaveText('2.00');
  await expect(page.getByTestId('cart-catch-time')).toHaveText('0.815');
  await expect(page.getByTestId('cart-ball-x')).toHaveText(
    await page.getByTestId('cart-x').innerText(),
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.getByRole('button', { name: 'Replay launch' }).click();
  await expect(page.getByTestId('time')).not.toHaveText('1.57');
  await page.getByRole('button', { name: 'Reset defaults' }).click();
  await page.getByRole('slider', { name: 'Cart speed' }).fill('0');
  await page.getByRole('slider', { name: 'Upward launch speed' }).fill('2');
  await page.getByRole('slider', { name: 'Gravity' }).fill('20');
  await page.getByRole('button', { name: 'Launch ball' }).click();
  await expect(
    page.getByRole('button', { name: 'Replay launch' }),
  ).toBeEnabled();
  await expect(page.getByTestId('cart-catch-time')).toHaveText('0.200');
  await expect(page.getByTestId('cart-x')).toHaveText('0.00');
  await expect(page.getByTestId('cart-ball-x')).toHaveText('0.00');
  await page.getByRole('link', { name: 'Motion lab', exact: true }).click();
  await page.getByRole('link', { name: 'Open ball and moving cart' }).click();
  await expect(page.getByTestId('time')).toHaveText('0.00');
  expect(errors).toEqual([]);
});
