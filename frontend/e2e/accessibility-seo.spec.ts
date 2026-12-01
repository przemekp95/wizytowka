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

test('mobile navigation exposes its expanded state', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${appBaseUrl}/pl`);

  const menuButton = page.getByRole('button', { name: /toggle mobile menu/i });
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
  await menuButton.click();
  await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#mobile-navigation')).toBeVisible();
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
