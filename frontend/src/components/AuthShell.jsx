/**
 * Two-column frame used by the login and registration pages.
 */
import { Link } from 'react-router-dom';
import { Typography } from 'antd';

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <section className="auth-hero">
        <Link to="/" className="logo logo-light" aria-label="LinguaLink homepage">
          <img src="/logo.svg" alt="" width={36} height={36} />
          <span>LinguaLink</span>
        </Link>
        <div>
          <img src="/images/hero.svg" alt="" className="auth-hero-image float" />
          <h1>Learn a language by teaching yours.</h1>
          <p>
            Meet students who speak the language you are learning and who want to learn yours.
            Arabic for English, French for Spanish, Chinese for Korean: find your exchange partner.
          </p>
          <ul className="hero-points">
            <li>Matching based on native and target languages</li>
            <li>Partner requests you control</li>
            <li>Private chat with accepted partners</li>
          </ul>
        </div>
        <small>Software Project Training · Topic T-04</small>
      </section>
      <section className="auth-form-panel">
        <div className="auth-form">
          <Typography.Title level={2} style={{ marginBottom: 4 }}>{title}</Typography.Title>
          <Typography.Paragraph type="secondary">{subtitle}</Typography.Paragraph>
          {children}
        </div>
      </section>
    </div>
  );
}
