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
  const timeBeforeDrag = Number(await page.getByTestId('time').textContent());
  await page
    .getByRole('slider', { name: 'Air resistance', exact: true })
    .fill('1.37');
  expect(
    Number(await page.getByTestId('time').textContent()),
  ).toBeGreaterThanOrEqual(timeBeforeDrag);
  await expect(page.getByText('Undamped reference period')).toBeVisible();
  await expect(page.getByRole('button', { name: /Pause/ })).toBeVisible();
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

test('pendulum keeps running past the old limit, settles with live drag, and rolls its graph', async ({
  page,
}) => {
  // Advancing many animation frames costs real CPU time with software WebGL in CI.
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.clock.install();
  await page.goto('/#/experiments/simple-pendulum');
  await page.getByLabel('Mass', { exact: true }).fill('0.2');
  await page.getByLabel('String length', { exact: true }).fill('0.5');
  await page.getByLabel('Gravity', { exact: true }).fill('20');
  await page.getByLabel('Playback speed').selectOption('2');
  const air = page.getByRole('slider', { name: 'Air resistance', exact: true });
  await expect(
    page.getByRole('combobox', { name: 'Resistance strength' }),
  ).toHaveCount(0);
  await page.clock.runFor(500);
  await page.getByRole('button', { name: /Release/ }).click();
  await page.clock.runFor(5000);
  expect(Number(await page.getByTestId('time').textContent())).toBeGreaterThan(
    9,
  );
  const before = Number(await page.getByTestId('time').textContent());
  await air.fill('1.2');
  expect(
    Number(await page.getByTestId('time').textContent()),
  ).toBeGreaterThanOrEqual(before);
  await page.clock.runFor(3000);
  await expect(page.getByText('At equilibrium', { exact: true })).toBeVisible({
    timeout: 15000,
  });
  await expect(page.getByTestId('oscillation-position')).toHaveText('0.0');
  await expect(page.getByTestId('oscillation-speed')).toHaveText('0.000');
  await expect(page.getByTestId('oscillation-energy')).toHaveText('0.000');
  await page.clock.runFor(4000);
  expect(Number(await page.getByTestId('time').textContent())).toBeGreaterThan(
    22,
  );
  await expect(page.getByRole('button', { name: /Pause/ })).toBeVisible();
  await page.getByRole('button', { name: /Pause/ }).click();
  const frozen = await page.getByTestId('time').textContent();
  await air.fill('0.37');
  await air.press('ArrowRight');
  await expect(air).toHaveValue('0.38');
  await expect(page.getByTestId('time')).toHaveText(frozen!);
  const chart = page.getByRole('region', { name: 'Recorded oscillation' });
  const firstTimeTick = chart.locator('svg text').nth(3);
  expect(
    parseFloat((await firstTimeTick.textContent()) ?? '0'),
  ).toBeGreaterThan(0);
  expect(
    (await chart.locator('path.oscillation-trace').getAttribute('d'))!.match(
      /[ML]/g,
    )!.length,
  ).toBeLessThan(1000);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(air).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole('button', { name: 'Reset trial', exact: true }).click();
  await expect(page.getByTestId('time')).toHaveText('0.00');
  await expect(air).toHaveValue('0.38');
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
