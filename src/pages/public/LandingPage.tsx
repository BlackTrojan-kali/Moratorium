import { Link } from 'react-router-dom';
import { useTranslation } from '../../i18n/I18nContext';
import { LanguageSwitch } from '../../i18n/LanguageSwitch';
import { ThemeToggle } from '../../components/ThemeToggle';
import '../../styles/auth.css';

export function LandingPage() {
  const { t, tr } = useTranslation();

  return (
    <main className="landing-page">
      <nav className="landing-nav" aria-label={tr('Navigation publique', 'Public navigation')}>
        <Link className="landing-brand" to="/" aria-label={tr('MoraPay accueil', 'MoraPay home')}>
          <span className="landing-brand-mark" aria-hidden="true">M</span>
          <span><strong>MoraPay</strong><small>{t('account.brandSubtitle')}</small></span>
        </Link>
        <span className="landing-nav-actions">
          <Link
            className="landing-badge-link"
            to="/project-evolution"
            title={tr("Consulter l'audit d'avancement du projet", 'View the project progress audit')}
          >
            <span className="landing-badge-dot"></span>
            <span>{tr('Bilan du projet', 'Project review')}</span>
            <span className="landing-badge-pill">78%</span>
          </Link>
          <LanguageSwitch />
          <ThemeToggle />
          <Link className="secondary-button" to="/login">{t('landing.signIn')}</Link>
        </span>
      </nav>

      <section className="landing-hero">
        <div className="landing-copy">
          <p className="landing-eyebrow">
            <span>{tr('CNPS CAMEROUN', 'CNPS CAMEROON')}</span> • <span>{tr('DIRECTION TECHNIQUE', 'TECHNICAL DIRECTORATE')}</span>
          </p>
          <h1 className="landing-title">
            <span className="landing-title-accent">{t('landing.title')}</span>
          </h1>
          <p className="landing-introduction">{t('landing.intro')}</p>
          <div className="landing-actions">
            <Link className="primary-button" to="/sign-up">{t('landing.createAccount')}</Link>
            <Link className="landing-pill-btn" to="/project-evolution">
              <span>{tr("📊 Bilan d'évolution", '📊 Project evolution')}</span>
              <span className="landing-pill-stat">78%</span>
            </Link>
            <Link className="landing-text-link" to="/login">{t('landing.signIn')}</Link>
          </div>
          <p className="landing-access-note">{t('landing.accessNote')}</p>
        </div>

        <aside className="landing-summary" aria-label={tr('Circuit de traitement', 'Processing workflow')}>
          <p className="landing-summary-label">
            <span>{t('landing.summaryLabel')}</span>
            <span className="landing-summary-year">CNPS 2026</span>
          </p>
          <ol>
            <li><span>01</span><strong>{t('landing.step1')}</strong></li>
            <li><span>02</span><strong>{t('landing.step2')}</strong></li>
            <li><span>03</span><strong>{t('landing.step3')}</strong></li>
          </ol>
        </aside>
      </section>

      <section className="landing-features" id="how-it-works" aria-label={tr('Fonctionnalités clés', 'Key features')}>
        <article>
          <span>{tr('PILIER 01', 'PILLAR 01')}</span>
          <h2>{t('landing.feature1Title')}</h2>
          <p>{t('landing.feature1Text')}</p>
        </article>
        <article>
          <span>{tr('PILIER 02', 'PILLAR 02')}</span>
          <h2>{t('landing.feature2Title')}</h2>
          <p>{t('landing.feature2Text')}</p>
        </article>
        <article>
          <span>{tr('PILIER 03', 'PILLAR 03')}</span>
          <h2>{t('landing.feature3Title')}</h2>
          <p>{t('landing.feature3Text')}</p>
        </article>
      </section>
    </main>
  );
}
