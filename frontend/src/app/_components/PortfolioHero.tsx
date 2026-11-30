import Image from 'next/image';
import { ChevronDown } from 'lucide-react';
import styles from './PortfolioHero.module.css';

type PortfolioHeroProps = {
  title: string;
  description: string;
  projectLabel: string;
  contactLabel: string;
  scrollLabel: string;
};

const buttonClassName =
  'inline-flex items-center rounded-lg border border-gray-600 bg-gray-800 px-3 py-3 text-sm font-medium text-gray-100 transition-colors hover:bg-gray-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 sm:px-6 sm:text-base';

// Adapted from Portfolio Hero by waleedkibhen on 21st.dev.
// The name uses a short staggered blur animation on page load.
function BlurText({ text }: { text: string }) {
  return (
    <span className={styles.nameLine}>
      {Array.from(text).map((letter, index) => (
        <span key={index} style={{ animationDelay: `${index * 65}ms` }}>
          {letter}
        </span>
      ))}
    </span>
  );
}

export default function PortfolioHero({
  title,
  description,
  projectLabel,
  contactLabel,
  scrollLabel,
}: PortfolioHeroProps) {
  return (
    <section id="home" className={styles.hero} aria-labelledby="portfolio-hero-name">
      <div className={styles.identity}>
        <h1 id="portfolio-hero-name" className={styles.name} aria-label="Przemysław Pietrzak">
          <span aria-hidden="true">
            <BlurText text="Przemysław" />
            <BlurText text="Pietrzak" />
          </span>
        </h1>
        <div className={styles.portrait}>
          <Image
            src="/portfolio/ai-offline.jpg"
            alt=""
            fill
            sizes="(min-width: 1200px) 400px, (min-width: 640px) 34vw, 180px"
            className={styles.portraitImage}
            priority
          />
        </div>
      </div>
      <div className={styles.details}>
        <p className={styles.title}>{title}</p>
        <p className={styles.description}>{description}</p>
        <div className={styles.actions}>
          <a href="#portfolio" className={buttonClassName}>
            {projectLabel}
          </a>
          <a href="#contact" className={buttonClassName}>
            {contactLabel}
          </a>
        </div>
        <a className={styles.scroll} href="#portfolio" aria-label={scrollLabel}>
          <ChevronDown size={24} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
