import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import Header from '../Header';

let mockPathnameValue = '/en';

vi.stubGlobal(
  'matchMedia',
  vi.fn(() => ({
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
);

// Mock next/navigation
vi.mock('next/navigation', () => ({
  usePathname: () => mockPathnameValue,
}));

const navTranslations = {
  portfolio: 'Portfolio',
  about: 'About me',
  skills: 'Skills',
  contact: 'Contact',
  contactMe: 'Contact me',
  toggleMenu: 'Toggle mobile menu',
  navigationLabel: 'Main navigation',
  languageLabel: 'Language',
};

describe('Header', () => {
  beforeEach(() => {
    mockPathnameValue = '/en';
  });

  it('renders locale-aware navigation links for English', () => {
    mockPathnameValue = '/en';
    render(<Header translations={navTranslations} />);

    expect(screen.getByRole('navigation')).toBeInTheDocument();

    const brandLink = screen.getByRole('link', { name: /Przemysław Pietrzak/ });
    const portfolioLink = screen.getByRole('link', { name: /portfolio/i });
    const aboutLink = screen.getByRole('link', { name: /about/i });
    const contactLink = screen.getByRole('link', { name: /^contact$/i });

    expect(brandLink).toBeInTheDocument();
    expect(brandLink).toHaveAttribute('href', '/en');
    expect(portfolioLink).toBeInTheDocument();
    expect(portfolioLink).toHaveAttribute('href', '/en#portfolio');
    expect(aboutLink).toBeInTheDocument();
    expect(aboutLink).toHaveAttribute('href', '/en#about');
    expect(contactLink).toBeInTheDocument();
    expect(contactLink).toHaveAttribute('href', '/en#contact');
  });

  it('renders locale-aware navigation links for Polish', () => {
    mockPathnameValue = '/pl';
    render(<Header translations={navTranslations} />);

    const brandLink = screen.getByRole('link', { name: /Przemysław Pietrzak/ });
    const contactButton = screen.getByRole('link', { name: /contact me/i });

    expect(brandLink).toHaveAttribute('href', '/pl');
    expect(contactButton).toHaveAttribute('href', '/pl#contact');
  });

  it('renders brand link pointing to home', () => {
    mockPathnameValue = '/pl';
    render(<Header translations={navTranslations} />);

    const brandLink = screen.getByRole('link', { name: /Przemysław Pietrzak/ });
    expect(brandLink).toHaveAttribute('href', '/pl');
  });

  it('has proper header structure', () => {
    render(<Header translations={navTranslations} />);

    const header = screen.getByRole('banner');
    expect(header).toBeInTheDocument();
    expect(header).toHaveClass('site-header', 'sticky', 'top-0', 'z-40');
  });

  it('exposes the mobile menu expanded state and controlled region', async () => {
    render(<Header translations={navTranslations} />);

    const toggle = screen.getByRole('button', { name: /toggle mobile menu/i });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls', 'mobile-navigation');

    await userEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById('mobile-navigation')).toBeVisible();
  });
});
