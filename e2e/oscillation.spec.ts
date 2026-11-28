import { expect, test } from '@playwright/test';

test('opens the new lab and measures an undamped horizontal spring', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('link', { name: 'Open oscillation lab' }).click();
  await expect(
    page.getByRole('heading', { name: 'Oscillation lab' }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', {
      name: /^Open (horizontal spring|vertical spring|simple pendulum)$/,
    }),
  ).toHaveCount(3);
  await expect(page.locator('canvas')).toHaveCount(0);
  await page.getByRole('link', { name: 'Open horizontal spring' }).click();
  await expect(page.locator('canvas')).toBeVisible();
  await expect(page.getByTestId('oscillation-predicted')).toHaveText('1.987 s');
  await expect(page.getByTestId('oscillation-energy')).toHaveText('0.313');
  await expect(page.getByTestId('oscillation-period')).toHaveText('—');
  await page.getByLabel('Playback speed').selectOption('2');
  await page.getByRole('button', { name: /Release/ }).click();
  await expect(page.getByTestId('oscillation-period')).toHaveText('1.987', {
    timeout: 15000,
  });
  await expect(page.getByTestId('oscillation-energy')).toHaveText('0.313');
  await page.getByRole('button', { name: /Pause/ }).click();
  const frozen = await page.getByTestId('time').textContent();
  await page.waitForTimeout(300);
  await expect(page.getByTestId('time')).toHaveText(frozen!);
  await page.getByRole('button', { name: 'Reset trial', exact: true }).click();
  await expect(page.getByTestId('time')).toHaveText('0.00');
  await expect(page.getByTestId('oscillation-position')).toHaveText('0.250');
  expect(errors).toEqual([]);
});

test('shows gravity stretch, damping energy loss, and a nonoscillatory critical return', async ({
  page,
}) => {
  await page.goto('/#/experiments/vertical-spring');
  await expect(page.locator('canvas')).toBeVisible();
  await expect(
    page.getByText('Gravity stretch 0.981 m · displacement from equilibrium'),
  ).toBeVisible();
  await page.getByLabel('Mass', { exact: true }).fill('2');
  await expect(
    page.getByText('Gravity stretch 1.962 m · displacement from equilibrium'),
  ).toBeVisible();
  await expect(page.getByTestId('oscillation-predicted')).toHaveText('2.810 s');
  await page.getByLabel('Gravity', { exact: true }).fill('1.62');
  await expect(
    page.getByText('Gravity stretch 0.324 m · displacement from equilibrium'),
  ).toBeVisible();
  await expect(page.getByTestId('oscillation-predicted')).toHaveText('2.810 s');
  await page.getByLabel('Damping', { exact: true }).check();
  await page.getByRole('button', { name: /Release/ }).click();
  await expect
    .poll(
      async () =>
        Number(await page.getByTestId('oscillation-energy').textContent()),
      { timeout: 15000 },
    )
    .toBeLessThan(0.2);
  await page.getByLabel('Resistance strength').selectOption('critical');
  await expect(page.getByTestId('time')).toHaveText('0.00');
  await expect(page.getByTestId('oscillation-predicted')).toHaveText(
    'No oscillation',
  );
  await page.getByLabel('Playback speed').selectOption('2');
  await page.getByRole('button', { name: /Release/ }).click();
  await expect
    .poll(async () => Number(await page.getByTestId('time').textContent()))
    .toBeGreaterThan(2);
  expect(
    Number(await page.getByTestId('oscillation-position').textContent()),
  ).toBeGreaterThanOrEqual(0);
  await expect(page.getByTestId('oscillation-period')).toHaveText('—');
  await page.getByLabel('Resistance strength').selectOption('strong');
  await expect(page.getByTestId('oscillation-predicted')).toHaveText(
    'No oscillation',
  );
});

test('runs a full-angle pendulum with optional air resistance and resets when changing experiments', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/#/experiments/simple-pendulum');
  await page.getByLabel('Release angle', { exact: true }).fill('60');
  await expect(page.getByTestId('oscillation-predicted')).toHaveText('2.153 s');
  await expect(page.getByTestId('oscillation-energy')).toHaveText('4.905');
  await page.getByLabel('Playback speed').selectOption('2');
  await page.getByRole('button', { name: /Release/ }).click();
  await expect(page.getByTestId('oscillation-period')).toHaveText('2.153', {
    timeout: 15000,
  });
  await expect(page.getByTestId('oscillation-energy')).toHaveText('4.905');
  await page.getByLabel('Air resistance', { exact: true }).check();
  await page.getByLabel('Resistance strength').selectOption('strong');
  await expect(page.getByText('Undamped reference period')).toBeVisible();
  await page.getByRole('button', { name: /Release/ }).click();
  await expect
    .poll(
      async () =>
        Number(await page.getByTestId('oscillation-energy').textContent()),
      { timeout: 15000 },
    )
    .toBeLessThan(1);
  await page
    .getByRole('navigation', { name: 'Oscillation experiments' })
    .getByRole('link', { name: 'Horizontal spring', exact: true })
    .click();
  await expect(page.getByTestId('time')).toHaveText('0.00');
  await expect(page.getByLabel('Damping', { exact: true })).not.toBeChecked();
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Horizontal spring', exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId('time')).toHaveText('0.00');
  expect(errors).toEqual([]);
});

test('replays a completed trial and fits all oscillation experiments on mobile', async ({
  page,
}) => {
  await page.goto('/#/experiments/horizontal-spring');
  await page.getByLabel('Mass', { exact: true }).fill('0.2');
  await page.getByLabel('Spring stiffness', { exact: true }).fill('40');
  await page.getByLabel('Playback speed').selectOption('2');
  await page.getByRole('button', { name: /Release/ }).click();
  const replay = page.getByRole('button', { name: /Replay trial/ });
  await expect(replay).toBeEnabled({ timeout: 15000 });
  await replay.click();
  await expect(page.getByRole('button', { name: /Pause/ })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  for (const title of [
    'Vertical spring',
    'Simple pendulum',
    'Horizontal spring',
  ]) {
    await page
      .getByRole('navigation', { name: 'Oscillation experiments' })
      .getByRole('link', { name: title, exact: true })
      .click();
    await expect(
      page.getByRole('heading', { name: title, exact: true }),
    ).toBeVisible();
    await expect(page.locator('canvas')).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});
