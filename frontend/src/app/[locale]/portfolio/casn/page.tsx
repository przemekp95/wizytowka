import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { casnCaseStudyPath, resolveSiteUrl } from '@/lib/site-url';

const content = {
  pl: {
    title: 'CASN — migracja z Laravel do Next.js',
    summary:
      'Przeniosłem serwis analityczny CASN z Laravel i Blade do Next.js i TypeScript, oddzielając pracę redakcji od publicznego odczytu danych w MySQL. Zmodernizowany serwis działa na casn.pl.',
    back: 'Wróć do portfolio',
    sections: [
      {
        title: 'Cel migracji',
        body: 'CASN publikuje analizy wielu autorów. Modernizacja miała dać redakcji osobne środowisko pracy i zachować publiczny dostęp do archiwum. W starszej wersji pracowałem nad wspólnym rejestrem autorów, analiz, adresów i sitemapy.',
      },
      {
        title: 'Moja rola i decyzje techniczne',
        body: 'Tworzyłem i utrzymywałem obie wersje serwisu. Przeniosłem publiczny frontend do Next.js i TypeScript. Aplikacja odczytuje opublikowane wpisy z MySQL, a redakcja pracuje w osobnym panelu. Dzięki temu publiczny odczyt treści nie wymaga połączenia z panelem redakcyjnym. Środowisko uruchomieniowe oparłem na Dockerze i Nginx.',
      },
      {
        title: 'Rezultat',
        body: 'Nowa wersja jest publicznie dostępna na casn.pl. Repozytorium zawiera kod aplikacji, konfigurację uruchomieniową i dokumentację rozdzielenia odczytu publicznego od pracy redakcji. Starszy serwis pozostaje publicznym punktem odniesienia do migracji.',
      },
    ],
    live: 'Otwórz aktualny serwis CASN',
    code: 'Zobacz kod na GitHubie',
    legacy: 'Otwórz starszą wersję Laravel',
  },
  en: {
    title: 'CASN — migration from Laravel to Next.js',
    summary:
      'I migrated the CASN publishing site from Laravel and Blade to Next.js and TypeScript, separating the editorial workflow from public reads in MySQL. The modernized site is live at casn.pl.',
    back: 'Back to portfolio',
    sections: [
      {
        title: 'Migration goal',
        body: 'CASN publishes analysis by multiple authors. The modernization gave the editorial team its own workspace while keeping the archive publicly available. In the previous version, I worked on a shared registry for authors, articles, routes, and the sitemap.',
      },
      {
        title: 'My role and technical decisions',
        body: 'I built and maintained both versions of the site. I moved the public frontend to Next.js and TypeScript. The application reads published entries from MySQL, while editors work in a separate dashboard. Public reads therefore do not depend on the editorial dashboard. I used Docker and Nginx for the runtime.',
      },
      {
        title: 'Outcome',
        body: 'The new version is publicly available at casn.pl. The repository contains the application code, runtime configuration, and documentation of how public reads and editorial work are separated. The previous site is still publicly accessible as a reference for the migration.',
      },
    ],
    live: 'Open the current CASN site',
    code: 'View the code on GitHub',
    legacy: 'Open the previous Laravel site',
  },
};

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (locale !== 'pl' && locale !== 'en') notFound();

  const siteUrl = resolveSiteUrl();
  const url = `${siteUrl}/${locale}${casnCaseStudyPath}`;
  const { title, summary: description } = content[locale];

  return {
    title,
    description,
    alternates: {
      canonical: url,
      languages: {
        pl: `${siteUrl}/pl${casnCaseStudyPath}`,
        en: `${siteUrl}/en${casnCaseStudyPath}`,
        'x-default': `${siteUrl}/en${casnCaseStudyPath}`,
      },
    },
    openGraph: { title, description, url, type: 'article' },
    twitter: { card: 'summary', title, description },
  };
}

export default async function CasnCaseStudy({ params }: PageProps) {
  const { locale } = await params;
  if (locale !== 'pl' && locale !== 'en') notFound();

  const study = content[locale];
  const linkStyle =
    'text-cyan-300 underline underline-offset-4 hover:text-cyan-100 focus-visible:outline-2 focus-visible:outline-offset-4';

  return (
    <main className="min-h-screen bg-slate-950 px-5 py-14 text-white sm:px-8 sm:py-20">
      <article className="mx-auto max-w-3xl">
        <Link href={`/${locale}#portfolio`} className={linkStyle}>
          ← {study.back}
        </Link>
        <header className="mt-10 border-b border-white/15 pb-8">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{study.title}</h1>
          <p className="mt-6 text-lg leading-8 text-slate-200">{study.summary}</p>
          <p className="mt-4 text-sm text-slate-300">Przemysław Pietrzak</p>
        </header>
        {study.sections.map(({ title, body }) => (
          <section key={title} className="mt-9">
            <h2 className="text-2xl font-semibold">{title}</h2>
            <p className="mt-3 leading-7 text-slate-200">{body}</p>
          </section>
        ))}
        <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3 border-t border-white/15 pt-7">
          <li>
            <a href="https://casn.pl" className={linkStyle}>
              {study.live}
            </a>
          </li>
          <li>
            <a href="https://github.com/przemekp95/casnnext" className={linkStyle}>
              {study.code}
            </a>
          </li>
          <li>
            <a href="https://casn.pietrzakprzemyslaw.pl" className={linkStyle}>
              {study.legacy}
            </a>
          </li>
        </ul>
      </article>
    </main>
  );
}
