import '@/styles/custom.scss';
import PortfolioHero from '@/app/_components/PortfolioHero';
import { AboutHeading, SkillGroupReveal } from '@/app/_components/PortfolioSectionMotion';
import { notFound } from 'next/navigation';
import { resolveSiteUrl } from '@/lib/site-url';

import Header from '@/app/_components/Header';
import ContactForm from '@/app/_components/ContactForm';
import { ChatBot } from '@/components/Chat/ChatBot';
import { ThreeBackground } from '@/components/ThreeBackground';
import dynamicImport from 'next/dynamic';

// Import PortfolioSection as client component
const PortfolioSection = dynamicImport(() => import('@/components/PortfolioSection'));

export const revalidate = 300;

type PortfolioItem = {
  _id: string;
  title: string;
  title_en?: string;
  slug: string;
  href: string;
  desc: string;
  desc_en?: string;
  problem?: string;
  problem_en?: string;
  role?: string;
  role_en?: string;
  decisions?: string[];
  decisions_en?: string[];
  result?: string;
  result_en?: string;
  tags: string[];
  img: string;
  isLogo?: boolean;
  newTech?: boolean;
  category?: string;
  repoUrl?: string | null;
  dateFrom?: Date;
  dateTo?: Date;
};

type TranslationParams = Record<string, string | number>;
type TranslationSection = Record<string, string>;
type TranslationMessages = Record<string, unknown>;
type PortfolioFetchResult = {
  items: PortfolioItem[];
  isDegraded: boolean;
};

function getPortfolioUnavailableMessage(locale: string): string {
  return locale === 'en'
    ? 'Portfolio is temporarily unavailable. Please try again later.'
    : 'Portfolio jest chwilowo niedostępne. Spróbuj ponownie później.';
}

async function fetchPortfolio(): Promise<PortfolioFetchResult> {
  const apiOrigin = process.env.BACKEND_API_URL ?? 'http://localhost:4000';

  try {
    const res = await fetch(`${apiOrigin}/api/portfolio`, {
      next: { revalidate },
    });

    if (!res.ok) {
      return { items: [], isDegraded: true };
    }

    const data = (await res.json()) as { ok: boolean; items: PortfolioItem[] };
    if (!data?.ok) {
      return { items: [], isDegraded: true };
    }

    return {
      items: data.items ?? [],
      isDegraded: false,
    };
  } catch (error) {
    console.error('Portfolio fetch failed, using fallback data', error);
    return { items: [], isDegraded: true };
  }
}

async function loadMessages(locale: string): Promise<TranslationMessages> {
  try {
    return (await import(`@/i18n/messages/${locale}.json`)).default;
  } catch (error) {
    console.error('Error loading translations for locale:', locale, error);
    return {};
  }
}

function getSection(messages: TranslationMessages, section: string): TranslationSection {
  const value = messages[section];
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }

  const sectionEntries = Object.entries(value);
  return Object.fromEntries(
    sectionEntries.filter(([, v]) => typeof v === 'string')
  ) as TranslationSection;
}

function createTranslator(messages: TranslationMessages) {
  return (key: string, params?: TranslationParams) => {
    const keys = key.split('.');
    let value: unknown = messages;

    for (const currentKey of keys) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return key;
      }
      value = (value as TranslationMessages)[currentKey];
    }

    if (typeof value !== 'string') {
      return key;
    }

    if (!params) {
      return value;
    }

    return value.replace(/{(\w+)}/g, (match, param) => String(params[param] ?? match));
  };
}

export default async function OnePager({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  if (!['pl', 'en'].includes(locale)) {
    notFound();
  }

  // Fetch portfolio data - this will be used on the server side
  const itemsPromise = fetchPortfolio();
  const messagesPromise = loadMessages(locale);

  const [portfolioState, messages] = await Promise.all([itemsPromise, messagesPromise]);
  const t = createTranslator(messages);
  const navTranslations = getSection(messages, 'nav');
  const portfolioTranslations = getSection(messages, 'portfolio');
  const contactTranslations = getSection(messages, 'contact');
  const chatTranslations = getSection(messages, 'chat');
  const portfolioUnavailableMessage = portfolioState.isDegraded
    ? (portfolioTranslations.unavailable ?? getPortfolioUnavailableMessage(locale))
    : null;

  const skillGroups = [
    {
      title: t('skillsSection.primary'),
      technologies: ['TypeScript', 'React', 'Next.js', 'Node.js', 'NestJS', 'Fastify'],
    },
    {
      title: t('skillsSection.backend'),
      technologies: ['PHP', 'Symfony', 'Laravel', 'REST', 'GraphQL', 'OpenAPI', 'Messenger'],
    },
    {
      title: t('skillsSection.delivery'),
      technologies: [
        'PostgreSQL',
        'MySQL',
        'MongoDB',
        'Redis',
        'Docker',
        'GitHub Actions',
        'Playwright',
        'Railway',
        'Render',
      ],
    },
  ];

  const siteUrl = resolveSiteUrl();
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${siteUrl}/#person`,
    name: 'Przemysław Pietrzak',
    jobTitle: 'Full-stack TypeScript Developer',
    description:
      locale === 'en'
        ? 'Full-stack TypeScript Developer working with React, Next.js, Node.js and NestJS, plus PHP/Symfony, APIs, queues and databases.'
        : 'Full-stack TypeScript Developer: React, Next.js, Node.js i NestJS oraz PHP/Symfony, API, kolejki i bazy danych.',
    knowsAbout: [
      'Next.js',
      'React',
      'TypeScript',
      'Node.js',
      'NestJS',
      'PHP',
      'Symfony',
      'Laravel',
      'Messenger',
      'PostgreSQL',
      'MongoDB',
      'REST API',
      'GraphQL',
      'Docker',
    ],
    hasOccupation: {
      '@type': 'Occupation',
      name: 'Full-stack TypeScript Developer',
      occupationalCategory: 'Software Development',
    },
    sameAs: ['https://github.com/przemekp95', 'https://www.linkedin.com/in/przempietrzak/'],
    nationality: {
      '@type': 'Country',
      name: 'Poland',
    },
    knowsLanguage: [
      {
        '@type': 'Language',
        name: 'Polish',
        alternateName: 'pl',
      },
      {
        '@type': 'Language',
        name: 'English',
        alternateName: 'en',
      },
    ],
    url: siteUrl,
    image: 'https://wizytowka.s3.eu-north-1.amazonaws.com/PP-2-JPG-01.webp',
  };

  return (
    <>
      <script
        id="structured-data"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <ThreeBackground />
      <Header translations={navTranslations} />

      <main className="bg-transparent">
        <PortfolioHero
          title={t('hero.title')}
          description={t('hero.description')}
          projectLabel={t('hero.viewProjects')}
          contactLabel={t('hero.contactMe')}
          scrollLabel={locale === 'pl' ? 'Przewiń do realizacji' : 'Scroll to projects'}
        />

        <div id="portfolio" className="scroll-mt-14 bg-gray-800/30">
          <PortfolioSection
            items={portfolioState.items}
            locale={locale}
            translations={portfolioTranslations}
            degradedMessage={portfolioUnavailableMessage}
          />
        </div>

        <section id="about" className="scroll-mt-14 bg-gray-800/60">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:py-24 lg:px-8">
            <div className="max-w-3xl">
              <AboutHeading>{t('about.title')}</AboutHeading>
              <p className="mt-3 text-gray-300 leading-relaxed text-justify">
                {t('about.description')}
              </p>
            </div>
          </div>
        </section>

        {/* Skills section - curated around the public case studies. */}
        <section id="skills" className="scroll-mt-14 py-20 md:py-28 bg-transparent text-white">
          <div className="mx-auto max-w-6xl px-4">
            <div className="grid gap-8 border-b border-white/15 pb-12 lg:grid-cols-[0.65fr_1.35fr] lg:gap-16">
              <p className="font-mono text-xs uppercase tracking-[0.28em] text-cyan-300">
                stack / focus
              </p>
              <div>
                <h2 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                  {t('skillsSection.title')}
                </h2>
                <p className="mt-5 max-w-2xl text-base leading-7 text-gray-300 sm:text-lg">
                  {t('skillsSection.intro')}
                </p>
              </div>
            </div>

            <div className="grid gap-10 pt-12 md:grid-cols-3 md:gap-8">
              {skillGroups.map((group, index) => (
                <SkillGroupReveal key={group.title} index={index}>
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="text-lg font-semibold text-white">{group.title}</h3>
                    <span className="font-mono text-xs text-cyan-300">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-3 text-sm leading-6 text-gray-300">
                    {group.technologies.map((technology) => (
                      <li key={technology} className="border-b border-white/10 pb-1">
                        {technology}
                      </li>
                    ))}
                  </ul>
                </SkillGroupReveal>
              ))}
            </div>
          </div>
        </section>

        {/* Layout adapted from Kevin Girelli's Contact Form on 21st.dev (MIT). */}
        <section id="contact" aria-labelledby="contact-title" className="py-16 text-white sm:py-24">
          <div className="mx-auto max-w-6xl px-4">
            <div className="grid items-start gap-8 border-t border-white/15 pt-10 sm:pt-14 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
              <div>
                <h2
                  id="contact-title"
                  className="text-4xl font-semibold tracking-tight sm:text-5xl"
                >
                  {t('contact.title')}
                </h2>
                <p className="mt-4 max-w-sm text-base leading-7 text-gray-300 sm:text-lg">
                  {t('contact.description')}
                </p>
              </div>
              <ContactForm locale={locale} translations={contactTranslations} />
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-gray-900 border-t border-gray-800">
        <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-gray-300 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-gray-100">
            {t('footer.copyright', { year: new Date().getFullYear() })}
          </p>
          <div className="flex items-center gap-4">
            <a
              className="text-gray-300 hover:text-gray-100 transition-colors"
              href="https://github.com/przemekp95"
            >
              {t('footer.github')}
            </a>
            <a
              className="text-gray-300 hover:text-gray-100 transition-colors"
              href="https://www.linkedin.com/in/przempietrzak/"
            >
              {t('footer.linkedin')}
            </a>
          </div>
        </div>
      </footer>

      <ChatBot locale={locale} translations={chatTranslations} />
    </>
  );
}
