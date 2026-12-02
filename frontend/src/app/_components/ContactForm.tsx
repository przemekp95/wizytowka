'use client';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { AlertCircle, CheckCircle, Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';

const CONTACT_API_ROUTE = '/api/contact';
const MAX_MESSAGE_LENGTH = 2000;

// Use Zod validation without dynamic code generation under the site CSP.
z.config({ jitless: true });

const contactSchema = z.object({
  name: z.string().min(2, 'nameTooShort').max(100, 'nameTooLong'),
  email: z.string().email('invalidEmail'),
  message: z.string().min(10, 'messageTooShort').max(MAX_MESSAGE_LENGTH, 'messageTooLong'),
  website: z.string().default(''),
});

type ContactFormData = z.input<typeof contactSchema>;

type ContactTranslations = Record<string, string>;

type ContactSectionProps = {
  locale: string;
  translations: ContactTranslations;
};

const polishDefaults: ContactTranslations = {
  name: 'Imię i nazwisko',
  email: 'E-mail',
  message: 'Wiadomość',
  maxChars: 'Maksymalnie 2000 znaków',
  send: 'Wyślij',
  sending: 'Wysyłanie...',
  sentButton: 'Wysłano',
  retryButton: 'Spróbuj ponownie',
  success: 'Wiadomość wysłana',
  sendError: 'Błąd wysyłki',
  unknownError: 'Nieznany błąd',
  title: 'Kontakt',
  nameTooShort: 'Imię i nazwisko muszą mieć co najmniej 2 znaki.',
  nameTooLong: 'Imię i nazwisko mogą mieć najwyżej 100 znaków.',
  invalidEmail: 'Wpisz poprawny adres e-mail.',
  messageTooShort: 'Wiadomość musi mieć co najmniej 10 znaków.',
  messageTooLong: 'Wiadomość może mieć najwyżej 2000 znaków.',
  messagePlaceholder: 'Treść wiadomości...',
  privacyNotice:
    'Imię, e-mail, wiadomość i techniczne dane połączenia są używane wyłącznie do obsługi zapytania i przechowywane maksymalnie przez 90 dni.',
};

const englishDefaults: ContactTranslations = {
  name: 'Full name',
  email: 'E-mail',
  message: 'Message',
  maxChars: 'Maximum 2000 characters',
  send: 'Send',
  sending: 'Sending...',
  sentButton: 'Sent',
  retryButton: 'Try again',
  success: 'Message sent',
  sendError: 'Send error',
  unknownError: 'Unknown error',
  title: 'Contact',
  nameTooShort: 'Enter at least 2 characters for your name.',
  nameTooLong: 'Enter no more than 100 characters for your name.',
  invalidEmail: 'Enter a valid email address.',
  messageTooShort: 'Enter at least 10 characters for your message.',
  messageTooLong: 'Enter no more than 2000 characters for your message.',
  messagePlaceholder: 'Write your message here...',
  privacyNotice:
    'Your name, email, message and technical connection data are used only to handle your enquiry and stored for up to 90 days.',
};

const nameInputId = 'contact-name';
const emailInputId = 'contact-email';
const messageInputId = 'contact-message';
const websiteInputId = 'contact-website';
const nameErrorId = 'contact-name-error';
const emailErrorId = 'contact-email-error';
const messageErrorId = 'contact-message-error';
const messageHelpId = 'contact-message-help';
const fieldClassName =
  'block w-full rounded-lg border border-slate-500 bg-slate-950/60 px-3.5 py-3 text-base text-white placeholder:text-gray-400 focus:border-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-300/30 aria-invalid:border-rose-400';
const labelClassName = 'block text-sm font-medium text-gray-100';

function joinIds(...ids: Array<string | undefined | false>): string | undefined {
  const filtered = ids.filter(Boolean);
  return filtered.length > 0 ? filtered.join(' ') : undefined;
}

export default function ContactSection({ locale, translations }: ContactSectionProps) {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [err, setErr] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isValid },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    mode: 'onChange',
    defaultValues: {
      website: '',
    },
  });

  const messageLength = watch('message')?.length || 0;

  const defaults = locale === 'pl' ? polishDefaults : englishDefaults;

  const t = (key: string) => translations[key] ?? defaults[key] ?? key;
  const buttonLabel = t(
    { idle: 'send', sending: 'sending', sent: 'sentButton', error: 'retryButton' }[status]
  );

  const onSubmit = async (data: ContactFormData) => {
    if (data.website?.trim()) {
      return;
    }

    setStatus('sending');
    setErr('');

    try {
      const input = {
        name: data.name.trim(),
        email: data.email.trim(),
        message: data.message.trim(),
      };

      const query = `
        mutation SendContact($input: ContactMessageInput!) {
          sendContact(input: $input) {
            ok
            error
          }
        }
      `;

      const r = await fetch(CONTACT_API_ROUTE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, variables: { input } }),
        cache: 'no-store',
      });

      const j = await r.json().catch(() => ({}));
      const response = j?.data?.sendContact;

      if (!r.ok || j?.errors || response?.ok !== true) {
        throw new Error(response?.error || j?.errors?.[0]?.message || t('sendError'));
      }

      setStatus('sent');
      reset();
    } catch (e) {
      setStatus('error');
      setErr(e instanceof Error ? e.message : t('unknownError'));
    }
  };

  return (
    <form
      aria-label={t('title')}
      onSubmit={handleSubmit(onSubmit)}
      onChange={() => {
        if (status === 'sent') setStatus('idle');
      }}
      className="min-w-0 space-y-5 rounded-2xl border border-white/15 bg-slate-900 p-5 shadow-lg shadow-black/20 sm:p-8"
    >
      <input
        type="hidden"
        {...register('website')}
        id={websiteInputId}
        autoComplete="off"
        tabIndex={-1}
        aria-hidden="true"
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <label htmlFor={nameInputId} className={labelClassName}>
            {t('name')}
          </label>
          <input
            id={nameInputId}
            {...register('name')}
            className={fieldClassName}
            autoComplete="name"
            required
            data-testid="contact-name"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? nameErrorId : undefined}
          />
          {errors.name?.message && (
            <p id={nameErrorId} className="text-sm text-rose-300" role="alert">
              {t(errors.name.message)}
            </p>
          )}
        </div>

        <div className="min-w-0 space-y-2">
          <label htmlFor={emailInputId} className={labelClassName}>
            {t('email')}
          </label>
          <input
            id={emailInputId}
            type="email"
            {...register('email')}
            className={fieldClassName}
            autoComplete="email"
            required
            data-testid="contact-email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? emailErrorId : undefined}
          />
          {errors.email?.message && (
            <p id={emailErrorId} className="text-sm text-rose-300" role="alert">
              {t(errors.email.message)}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor={messageInputId} className={labelClassName}>
          {t('message')}
        </label>
        <textarea
          id={messageInputId}
          {...register('message')}
          rows={5}
          required
          className={`${fieldClassName} resize-y`}
          placeholder={
            translations.messagePlaceholder ??
            translations.placeholderMessage ??
            t('messagePlaceholder')
          }
          data-testid="contact-message"
          aria-invalid={Boolean(errors.message)}
          aria-describedby={joinIds(messageHelpId, errors.message && messageErrorId)}
        />
        <p
          id={messageHelpId}
          className="flex flex-wrap justify-between gap-x-3 text-xs text-gray-300"
        >
          <span>{t('maxChars')}</span>
          <span className="tabular-nums">
            {messageLength}/{MAX_MESSAGE_LENGTH}
          </span>
        </p>
        {errors.message?.message && (
          <p id={messageErrorId} className="text-sm text-rose-300" role="alert">
            {t(errors.message.message)}
          </p>
        )}
      </div>

      <p className="text-xs leading-relaxed text-gray-300">{t('privacyNotice')}</p>

      <Button
        type="submit"
        size="lg"
        disabled={status === 'sending' || !isValid}
        aria-busy={status === 'sending'}
        className="min-h-11 w-full rounded-lg bg-cyan-300 text-gray-950 hover:bg-cyan-200 focus-visible:ring-cyan-200 sm:w-auto"
        data-testid="contact-submit"
      >
        {status === 'sending' ? (
          <Loader2 className="motion-safe:animate-spin" aria-hidden="true" />
        ) : status === 'sent' ? (
          <CheckCircle aria-hidden="true" />
        ) : (
          <Send aria-hidden="true" />
        )}
        {buttonLabel}
      </Button>

      {status === 'sent' && (
        <p className="flex items-start gap-2 text-sm text-green-300" role="status">
          <CheckCircle className="size-5 shrink-0" aria-hidden="true" />
          {t('success')}
        </p>
      )}

      {status === 'error' && (
        <p className="flex items-start gap-2 text-sm text-rose-300" role="alert">
          <AlertCircle className="size-5 shrink-0" aria-hidden="true" />
          {err}
        </p>
      )}
    </form>
  );
}
