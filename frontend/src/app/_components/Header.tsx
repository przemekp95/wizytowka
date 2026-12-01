'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, Menu, X } from 'lucide-react';
import { buildLocaleRootHref, buildLocalizedHashHref } from '@/lib/routing';
import { cn } from '@/lib/utils';
import LanguageSwitcher from './LanguageSwitcher';

type HeaderProps = {
  translations: Record<string, string>;
};

const sections = ['portfolio', 'about', 'skills', 'contact'] as const;
const focus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300';
const navLink =
  'rounded-lg px-3 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white';
const contactLink =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-cyan-300 px-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-200';

// Adapts the desktop links, actions, and mobile disclosure from Babelize's MIT-licensed NavBar.
export default function Header({ translations }: HeaderProps) {
  const headerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const homeHref = buildLocaleRootHref(pathname);
  const sectionHref = (section: (typeof sections)[number]) =>
    buildLocalizedHashHref(pathname, section);
  const t = (key: string) => translations[key] || key;

  useEffect(() => {
    if (!isMobileMenuOpen) return;

    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) {
        setIsMobileMenuOpen(false);
      }
    };
    const desktop = window.matchMedia('(min-width: 64rem)');
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setIsMobileMenuOpen(false);
    };

    document.addEventListener('pointerdown', closeOnOutsidePointer);
    desktop.addEventListener('change', closeOnDesktop);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
      desktop.removeEventListener('change', closeOnDesktop);
    };
  }, [isMobileMenuOpen]);

  return (
    <header
      ref={headerRef}
      className={cn(
        'site-header sticky top-0 bg-slate-950 text-slate-100 shadow-[inset_0_-1px_0_0_rgb(255_255_255_/_0.12)]',
        isMobileMenuOpen ? 'z-[60]' : 'z-40'
      )}
    >
      <nav
        aria-label={t('navigationLabel')}
        className="relative mx-auto max-w-6xl px-4"
        onKeyDown={(event) => {
          if (event.key === 'Escape' && isMobileMenuOpen) {
            event.preventDefault();
            setIsMobileMenuOpen(false);
            menuButtonRef.current?.focus();
          }
        }}
      >
        <div className="flex h-14 items-center justify-between gap-4">
          <Link
            className={`min-w-0 truncate rounded-sm text-base font-semibold tracking-tight text-white sm:text-lg ${focus}`}
            href={homeHref}
            onClick={() => setIsMobileMenuOpen(false)}
          >
            Przemysław Pietrzak
          </Link>

          <ul className="hidden items-center gap-1 lg:flex">
            {sections.map((section) => (
              <li key={section}>
                <Link
                  className={`inline-flex h-9 items-center whitespace-nowrap ${navLink} ${focus}`}
                  href={sectionHref(section)}
                >
                  {t(section)}
                </Link>
              </li>
            ))}
          </ul>

          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            <LanguageSwitcher />
            <Link className={`h-9 ${contactLink} ${focus}`} href={sectionHref('contact')}>
              {t('contactMe')}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <button
            ref={menuButtonRef}
            type="button"
            className={`grid size-11 shrink-0 place-items-center rounded-lg border border-white/15 bg-slate-900 hover:bg-slate-800 lg:hidden ${focus}`}
            onClick={() => setIsMobileMenuOpen((open) => !open)}
            aria-label={t('toggleMenu')}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-navigation"
          >
            {isMobileMenuOpen ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
          </button>
        </div>

        <div
          id="mobile-navigation"
          hidden={!isMobileMenuOpen}
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-3.5rem)] overflow-y-auto overscroll-y-contain rounded-b-2xl border border-white/15 bg-slate-900 p-4 shadow-xl shadow-black/30 sm:right-4 sm:left-auto sm:w-88 lg:hidden"
        >
          <ul className="space-y-1">
            {sections.map((section) => (
              <li key={section}>
                <Link
                  className={`flex min-h-11 items-center ${navLink} ${focus}`}
                  href={sectionHref(section)}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {t(section)}
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-3 space-y-3 border-t border-white/15 pt-3">
            <div className="flex items-center justify-between gap-3 px-3 text-sm text-slate-300">
              <span>{t('languageLabel')}</span>
              <LanguageSwitcher inline />
            </div>
            <Link
              className={`min-h-11 w-full ${contactLink} ${focus}`}
              href={sectionHref('contact')}
              onClick={() => setIsMobileMenuOpen(false)}
            >
              {t('contactMe')}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </nav>
    </header>
  );
}
