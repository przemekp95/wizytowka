const defaultSiteUrl = 'https://pietrzakprzemyslaw.pl';

export const casnCaseStudyPath = '/portfolio/casn';

export function resolveSiteUrl(): string {
  const configuredSiteUrl = process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL;
  return (configuredSiteUrl?.trim() || defaultSiteUrl).replace(/\/+$/, '');
}
