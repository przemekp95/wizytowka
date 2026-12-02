import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const appBaseUrl = process.env.E2E_BASE_URL ?? '';

const siteUrl = 'https://pietrzakprzemyslaw.pl';

test('localized pages provide server-rendered identity', async ({ request }) => {
  for (const locale of ['pl', 'en']) {
    const response = await request.get(`${appBaseUrl}/${locale}`);
    const markup = await response.text();
    const jsonLd = markup.match(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/s);
    expect(jsonLd?.[1]).toBeDefined();
    expect(JSON.parse(jsonLd![1])).toMatchObject({
      '@type': 'Person',
      '@id': `${siteUrl}/#person`,
    });
  }
});

test('localized pages provide one contact heading for the named form', async ({ page }) => {
  for (const [locale, title] of [
    ['pl', 'Kontakt'],
    ['en', 'Contact'],
  ]) {
    await page.goto(`${appBaseUrl}/${locale}#contact`);
    const contact = page.locator('#contact');
    await expect(contact.getByRole('heading', { name: title, exact: true })).toHaveCount(1, {
      timeout: 2000,
    });
    await expect(contact.getByRole('form', { name: title })).toHaveCount(1);
  }
});

test('portfolio sections share a dark canvas and aligned content gutters', async ({ page }) => {
  for (const [locale, width] of [
    ['pl', 390],
    ['en', 1440],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${appBaseUrl}/${locale}#skills`);

    const portfolio = page.locator('#portfolio section');
    const background = await portfolio.evaluate(
      (element) => getComputedStyle(element).backgroundColor
    );
    expect(background).not.toBe('rgba(0, 0, 0, 0)');
    await expect(page.getByRole('main')).toHaveCSS('background-color', background);
    await expect(page.getByRole('contentinfo')).toHaveCSS('background-color', background);

    const gutter = await portfolio
      .locator(':scope > div')
      .evaluate((element) => getComputedStyle(element).paddingInlineStart);
    for (const id of ['about', 'skills', 'contact']) {
      await expect(page.locator(`#${id} > div`)).toHaveCSS('padding-inline-start', gutter);
    }
  }
});

test('CASN case study has localized URLs, proof links and sitemap entries', async ({
  request,
  page,
}) => {
  const path = '/portfolio/casn';
  for (const locale of ['pl', 'en']) {
    const url = `${siteUrl}/${locale}${path}`;
    const response = await page.goto(`${appBaseUrl}/${locale}${path}`);
    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole('heading', { level: 1, name: /CASN.*Laravel.*Next.js/ })
    ).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', url);
    await expect(page.locator('link[hreflang="pl"]')).toHaveAttribute(
      'href',
      `${siteUrl}/pl${path}`
    );
    await expect(page.locator('link[hreflang="en"]')).toHaveAttribute(
      'href',
      `${siteUrl}/en${path}`
    );
    await expect(
      page.locator('main a[href="https://github.com/przemekp95/casnnext"]')
    ).toBeVisible();
  }
  const sitemap = await request.get(`${appBaseUrl}/sitemap.xml`);
  expect(await sitemap.text()).toContain(`${siteUrl}/pl${path}`);
  expect(await sitemap.text()).toContain(`${siteUrl}/en${path}`);
});

test('localized metadata and accessible chat controls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const response = await page.goto(`${appBaseUrl}/en`);
  const policy = response?.headers()['content-security-policy'];

  expect(policy).toContain("script-src 'self' 'nonce-");
  expect(policy).not.toContain("script-src 'self' 'unsafe-inline'");
  await expect(page.locator('script[nonce]').first()).toBeAttached();

  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://pietrzakprzemyslaw.pl/en'
  );
  await expect(page.locator('link[rel="alternate"][hreflang="pl"]')).toHaveAttribute(
    'href',
    'https://pietrzakprzemyslaw.pl/pl'
  );
  await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute(
    'href',
    'https://pietrzakprzemyslaw.pl/en'
  );
  await expect(page.locator('body')).not.toHaveClass(/custom-cursor-active/);

  const openChat = page.getByRole('button', { name: /open chat with ai assistant/i });
  await openChat.click();
  await expect(page.getByRole('dialog', { name: /ai assistant/i })).toBeVisible();
  await expect(page.getByRole('log')).toHaveAttribute('aria-live', 'polite');

  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(openChat).toBeFocused();
});

test('low mobile navigation scrolls, preserves language routing, and closes with Escape', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 300 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${appBaseUrl}/pl#about`);

  const toggle = page.getByRole('banner').locator('button[aria-controls="mobile-navigation"]');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  const panel = page.locator('#mobile-navigation');
  await expect(panel).toBeVisible();

  await expect
    .poll(() =>
      panel.evaluate((element) => {
        const { bottom } = element.getBoundingClientRect();
        return bottom <= window.innerHeight && element.scrollHeight > element.clientHeight;
      })
    )
    .toBe(true);
  await panel.hover();
  await page.mouse.wheel(0, 900);
  await expect.poll(() => panel.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const contactButton = panel.getByRole('link', { name: 'Napisz do mnie' });
  await expect(contactButton).toBeInViewport();
  expect(
    await contactButton.evaluate((link) => {
      const { right, top, height } = link.getBoundingClientRect();
      // The floating chat button shares these coordinates on a short screen.
      return link.contains(document.elementFromPoint(right - 35, top + height / 2));
    })
  ).toBe(true);

  await panel.getByRole('link', { name: 'Portfolio' }).focus();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(toggle).toBeFocused();

  await toggle.click();
  await panel.getByRole('button', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/en#about$/);
});

test('the custom mouse cursor stays above the open navigation', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(`${appBaseUrl}/pl#portfolio`);

  const toggle = page.getByRole('banner').locator('button[aria-controls="mobile-navigation"]');
  await toggle.click();
  const skillsLink = page
    .locator('#mobile-navigation')
    .getByRole('link', { name: 'Umiejętności i technologie' });
  await skillsLink.hover();

  const cursor = page.locator('body > .fixed.pointer-events-none.w-6.h-6');
  await expect(cursor).toHaveCSS('pointer-events', 'none');
  await expect
    .poll(() =>
      cursor.evaluate((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        const centerX = x + width / 2;
        const centerY = y + height / 2;
        const underlyingLink = document.elementFromPoint(centerX, centerY)?.closest('a');
        if (underlyingLink?.getAttribute('href') !== '/pl#skills') return 'outside skills link';

        // Include the overlay in hit testing to check its paint order at the pointer.
        element.style.pointerEvents = 'auto';
        try {
          return element.contains(document.elementFromPoint(centerX, centerY))
            ? 'cursor'
            : 'navigation';
        } finally {
          element.style.removeProperty('pointer-events');
        }
      })
    )
    .toBe('cursor');

  await skillsLink.click();
  await expect(page).toHaveURL(/#skills$/);
});

test('header switches at 1024px and keeps desktop labels on one row', async ({ page }) => {
  for (const locale of ['pl', 'en']) {
    await page.setViewportSize({ width: 768, height: 900 });
    await page.goto(`${appBaseUrl}/${locale}`);
    const header = page.getByRole('banner');
    const toggle = header.locator('button[aria-controls="mobile-navigation"]');
    const portfolio = header.getByRole('link', { name: 'Portfolio' });
    await expect(toggle).toBeVisible();
    await expect(portfolio).toBeHidden();
    await page.setViewportSize({ width: 1023, height: 900 });
    await expect(toggle).toBeVisible();
    await page.setViewportSize({ width: 1024, height: 900 });
    await expect(toggle).toBeHidden();
    await expect(portfolio).toBeVisible();

    expect(
      await header.evaluate((element) => {
        const row = element.querySelector('nav')!.firstElementChild!;
        const visible = [...row.querySelectorAll('a,button')].filter(
          (item) => item.getClientRects().length
        );
        return visible.every((item) => {
          const box = item.getBoundingClientRect();
          const text = document.createRange();
          text.selectNodeContents(item);
          return (
            box.right <= innerWidth &&
            box.left >= 0 &&
            item.scrollWidth <= item.clientWidth &&
            text.getBoundingClientRect().height <= box.height
          );
        });
      })
    ).toBe(true);
  }
});

test('sticky header keeps its dark background when scrolling with a light system theme', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.goto(`${appBaseUrl}/pl`);
  const header = page.getByRole('banner');
  const toggle = header.locator('button[aria-controls="mobile-navigation"]');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await toggle.click();

  const background = await header.evaluate((element) => getComputedStyle(element).backgroundColor);
  await page.evaluate(() => window.scrollTo({ top: 500, behavior: 'instant' }));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  const scrolledBackground = await header.evaluate(async (element) => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await Promise.all(element.getAnimations().map((animation) => animation.finished));
    return getComputedStyle(element).backgroundColor;
  });
  expect(scrolledBackground).toBe(background);
  expect(background).not.toBe('rgb(255, 255, 255)');
});

test('localized desktop and mobile pages have no automated WCAG A/AA violations', async ({
  page,
}) => {
  for (const scenario of [
    { locale: 'en', width: 1440, height: 900 },
    { locale: 'pl', width: 390, height: 844 },
  ]) {
    await page.setViewportSize({ width: scenario.width, height: scenario.height });
    await page.goto(`${appBaseUrl}/${scenario.locale}`);

    const hero = page.locator('#home');
    await expect(hero.getByRole('heading', { level: 1 })).toHaveAccessibleName(
      'Przemysław Pietrzak'
    );
    const portrait = hero.locator('img');
    await expect(portrait).toBeVisible();
    const heading = hero.getByRole('heading', { level: 1 });
    const spacing = await heading.evaluate((element) => {
      const heroTop = element.closest('section')?.getBoundingClientRect().top;
      if (heroTop === undefined) throw new Error('Missing hero section');
      return element.getBoundingClientRect().top - heroTop;
    });
    expect(spacing).toBeLessThan(scenario.height * 0.3);
    for (const action of await hero.locator('a').all()) {
      await expect(action).toBeInViewport({ ratio: 1 });
    }
    await expect(page.locator('#about img')).toHaveCount(0);
    const centers = await portrait.evaluate((image) => {
      const frame = image.parentElement?.getBoundingClientRect();
      const section = image.closest('section')?.getBoundingClientRect();
      if (!frame || !section) throw new Error('Missing portrait frame or hero section');
      return { portrait: frame.left + frame.width / 2, hero: section.left + section.width / 2 };
    });
    expect(Math.abs(centers.hero - centers.portrait)).toBeLessThan(2);

    const scan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(scan.violations, `${scenario.locale} ${scenario.width}px`).toEqual([]);
  }
});
