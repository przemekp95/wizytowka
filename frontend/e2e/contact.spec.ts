import { test, expect } from '@playwright/test';

test('wysyłanie formularza kontaktowego (onepager)', async ({ page }) => {
  const devtools = await page.context().newCDPSession(page);
  const zodIssues: string[] = [];
  devtools.on('Audits.issueAdded', ({ issue }) => {
    const details = issue.details.contentSecurityPolicyIssueDetails;
    const file = details?.sourceCodeLocation?.url;
    if (details?.contentSecurityPolicyViolationType === 'kEvalViolation' && file?.includes('zod')) {
      zodIssues.push(file);
    }
  });
  await devtools.send('Audits.enable');

  await page.route('**/api/contact', async (route) => {
    const payload = route.request().postDataJSON() as {
      query?: string;
      variables?: { input?: { name?: string; email?: string; message?: string } };
    };

    expect(route.request().url()).toContain('/api/contact');
    expect(payload.query).toContain('sendContact');
    expect(payload.variables?.input).toMatchObject({
      name: 'Jan',
      email: 'jan@test.com',
      message: 'To jest test E2E',
    });

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: { sendContact: { ok: true, error: null } } }),
    });
  });

  await page.goto('/en');
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await expect(page.getByText(/Portfolio is temporarily unavailable/i)).toBeVisible();

  const name = page.getByTestId('contact-name');
  const email = page.getByTestId('contact-email');
  const message = page.getByTestId('contact-message');
  const submit = page.getByTestId('contact-submit');
  await expect(submit).toBeVisible();

  await expect(name).toBeVisible();
  await expect(email).toBeVisible();
  await expect(message).toBeVisible();

  await name.fill('Jan');
  await email.fill('jan@test.com');
  await message.fill('To jest test E2E');
  await expect(submit).toBeEnabled();
  await submit.click();

  await expect(page.getByText(/Message sent/i)).toBeVisible();
  expect(zodIssues).toEqual([]);
});

test('keeps the contact heading and fields in the responsive section layout', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [locale, title] of [
    ['pl', 'Kontakt'],
    ['en', 'Contact'],
  ]) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/${locale}#contact`);

    const section = page.getByRole('region', { name: title, exact: true });
    const heading = section.getByRole('heading', { name: title, level: 2, exact: true });
    const form = section.getByRole('form', { name: title, exact: true });
    const name = form.getByTestId('contact-name');
    const email = form.getByTestId('contact-email');

    await expect(heading).toHaveCount(1, { timeout: 5000 });
    await expect(name).toHaveAttribute('autocomplete', 'name');
    await expect(email).toHaveAttribute('autocomplete', 'email');
    const desktop = await section.evaluate((element) => {
      const heading = element.querySelector('h2')!.getBoundingClientRect();
      const form = element.querySelector('form')!.getBoundingClientRect();
      const name = element.querySelector('#contact-name')!.getBoundingClientRect();
      const email = element.querySelector('#contact-email')!.getBoundingClientRect();
      return {
        formRightOfHeading: form.left > heading.left,
        fieldsInOneRow: name.top === email.top,
      };
    });
    expect(desktop).toEqual({ formRightOfHeading: true, fieldsInOneRow: true });

    await page.setViewportSize({ width: 390, height: 844 });
    await expect
      .poll(() =>
        section.evaluate((element) => {
          const box = (selector: string) =>
            element.querySelector(selector)!.getBoundingClientRect();
          const heading = box('h2');
          const name = box('#contact-name');
          const email = box('#contact-email');
          const message = box('#contact-message');
          const counter = box('#contact-message-help');

          return {
            headingAboveForm: heading.bottom < name.top,
            fieldsStacked: name.bottom < email.top,
            counterBelowMessage: message.bottom < counter.top,
            messageWithinViewport: message.right < window.innerWidth,
          };
        })
      )
      .toEqual({
        headingAboveForm: true,
        fieldsStacked: true,
        counterBelowMessage: true,
        messageWithinViewport: true,
      });
  }
});
