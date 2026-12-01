'use client';

import { usePathname } from 'next/navigation';
import { useTransition } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import type { Locale } from '@/lib/routing';
import { buildLocalizedPath, getLocaleFromPathname } from '@/lib/routing';

export default function LanguageSwitcher({ inline = false }: { inline?: boolean }) {
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const currentLocale = getLocaleFromPathname(pathname);
  const currentLocaleInfo =
    currentLocale === 'pl' ? { flag: '🇵🇱', name: 'Polski' } : { flag: '🇬🇧', name: 'English' };
  const otherLocale: Locale = currentLocale === 'pl' ? 'en' : 'pl';
  const otherLocaleInfo =
    otherLocale === 'pl' ? { flag: '🇵🇱', name: 'Polski' } : { flag: '🇬🇧', name: 'English' };

  const switchLanguage = (newLocale: Locale) => {
    startTransition(() => {
      const nextPathname = buildLocalizedPath(pathname, newLocale);
      window.location.href = `${nextPathname}${window.location.hash}`;
    });
  };

  const controlClass =
    'border-white/20 bg-slate-900 text-slate-100 hover:bg-slate-800 hover:text-white focus-visible:ring-cyan-300';

  if (inline) {
    return (
      <Button
        type="button"
        variant="outline"
        disabled={isPending}
        className={`min-h-11 ${controlClass}`}
        lang={otherLocale}
        onClick={() => switchLanguage(otherLocale)}
      >
        <span aria-hidden="true">{otherLocaleInfo.flag}</span>
        {otherLocaleInfo.name}
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={isPending}
          className={`h-9 ${controlClass}`}
          aria-label={`Current language: ${currentLocaleInfo.name}`}
        >
          <span aria-hidden="true">{currentLocaleInfo.flag}</span>
          <span>{currentLocaleInfo.name}</span>
          <ChevronDown className="size-3.5" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="border-white/20 bg-slate-900 text-slate-100">
        <DropdownMenuItem
          onClick={() => switchLanguage(otherLocale)}
          disabled={isPending}
          className="gap-2 cursor-pointer focus:bg-slate-800 focus:text-white"
        >
          <span className="text-base">{otherLocaleInfo.flag}</span>
          <span>{otherLocaleInfo.name}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
