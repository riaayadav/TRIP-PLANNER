const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  try {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => {
      process.exitCode = 1;
      console.error(e);
    });
    p.on('response', (r) => {
      if (r.status() >= 400) {
        process.exitCode = 1;
        console.error('HTTP', r.url());
      }
    });
    const go = async (route) => {
      await p.goto('http://127.0.0.1:8193/' + route);
      await p.waitForTimeout(180);
      if (
        await p.evaluate(
          () =>
            document.body.scrollWidth > innerWidth ||
            document.body.innerText.includes('We couldn’t open'),
        )
      )
        throw Error(route);
    };
    const route = async (s) => {
      await go('TRIP-PLANNER/#' + s);
      console.log(
        s,
        (await p.locator('body').innerText()).slice(0, 58),
        await p.evaluate(() => document.body.scrollWidth),
      );
    };
    const action = (a) =>
      p
        .locator('[data-action="' + a + '"]')
        .first()
        .click();
    for (const role of ['riya', 'admin']) {
      await go('TRIP-PLANNER/#login');
      await p.click('[data-demo="' + role + '"]');
      await p.waitForSelector('main h1');
      for (const key of (role === 'riya'
        ? 'home season explore perfect itinerary/1 budget/1 packing/1 compare wishlist memories countdown feedback profile plan packages bookings'
        : 'operations admin-packages admin-hotels admin-transport admin-bookings admin profile'
      ).split(' ')) {
        await route(key);
        if (key === 'budget/1') {
          await action('expense-new');
          await p.fill('[name=label]', 'Food');
          await p.fill('[name=amount]', '420');
          await p.click('dialog button[type=submit]');
          await p.waitForSelector('dialog:not([open])', { state: 'attached' });
        }
        if (key === 'packing/1') {
          await p.locator('[data-pack]').first().click();
          await p.waitForTimeout(200);
          await p.reload();
          await p.waitForSelector('[data-pack]:checked');
        }
        if (key === 'plan') {
          await p.fill('[name=title]', 'A new trip');
          await p.click('[data-form=trip] button[type=submit]');
          await p.waitForURL('**/#itinerary/*');
          await p.getByText('A new trip').first().waitFor();
        }
        if (key === 'packages') {
          await action('package-view');
          await p.check('[name=accepted_terms]');
          await p.click('dialog button[type=submit]');
          await p.waitForURL('**/#bookings');
        }
        if (key === 'bookings') {
          await action('booking-view');
          await action('demo-payment');
          await p.click('dialog form button.btn-primary');
          await p.waitForSelector('dialog:not([open])', { state: 'attached' });
          await p.reload();
          await p.getByText('PAID', { exact: true }).first().waitFor();
        }
      }
      await p.evaluate(() => sessionStorage.clear());
      await p.reload();
    }
  } finally {
    await browser.close();
  }
})();
