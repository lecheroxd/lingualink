/**
 * Public homepage (landing page) shown to visitors who are not logged in.
 * The counters and the popular languages come from GET /api/public/stats,
 * so they always show the real content of the database.
 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Collapse, Skeleton } from 'antd';
import {
  ArrowRightOutlined, CheckCircleFilled, GlobalOutlined, LockOutlined, MessageOutlined,
  MobileOutlined, SafetyCertificateOutlined, TeamOutlined, ThunderboltOutlined, TrophyOutlined,
} from '@ant-design/icons';
import { publicApi } from '../api/services';
import { GREETINGS } from '../utils/greetings';
import useReveal from '../hooks/useReveal';
import useCountUp from '../hooks/useCountUp';

const STEPS = [
  { image: '/images/step-profile.svg', title: 'Create your profile', text: 'Add the languages you speak natively and the ones you are learning, with your level from A1 to C2.' },
  { image: '/images/step-match.svg', title: 'Meet your match', text: 'LinguaLink suggests learners who speak what you learn and learn what you speak. Send them a request with a short introduction.' },
  { image: '/images/step-chat.svg', title: 'Chat and practise', text: 'Once a request is accepted, you get a private chat. Help each other: you teach your language, they teach theirs.' },
];

const FEATURES = [
  { icon: <ThunderboltOutlined />, title: 'Two-way matching', text: 'Partners are ranked by how well your native and target languages fit together.' },
  { icon: <TeamOutlined />, title: 'Requests you control', text: 'Accept, decline or cancel requests. Nobody can message you without your approval.' },
  { icon: <MessageOutlined />, title: 'Private chat', text: 'Chat with accepted partners, edit or delete your own messages, see unread counts.' },
  { icon: <TrophyOutlined />, title: 'CEFR levels', text: 'Show your level for each language you learn (A1 to C2) so partners know what to expect.' },
  { icon: <SafetyCertificateOutlined />, title: 'Safe community', text: 'Report a user in one click. Administrators review reports and can block accounts.' },
  { icon: <MobileOutlined />, title: 'Works on any screen', text: 'The interface adapts to phones, tablets and computers.' },
];

const FAQ = [
  { key: 'free', label: 'Is LinguaLink free?', children: 'Yes. LinguaLink is a university project (Software Project Training, topic T-04) and accounts cost nothing.' },
  {
    key: 'matching',
    label: 'How are partners matched?',
    children: 'Each partner gets a score out of 100. A partner whose native language is one you are learning gets 50 points. '
      + 'A partner who is learning your native language gets 40 points. When both are true, you can help each other, '
      + 'so the exchange gets 10 bonus points and reaches 100. Partners with the highest score are shown first.',
  },
  { key: 'who', label: 'Who can see my messages?', children: 'Only you and your accepted partner. You can edit or delete any message you sent.' },
  { key: 'languages', label: 'Which languages can I practise?', children: 'Every language in the catalogue below. Administrators can add new languages to the catalogue.' },
  { key: 'safety', label: 'What if someone behaves badly?', children: 'Use "Report" on their profile. An administrator reviews the report and can block the account.' },
  { key: 'delete', label: 'Can I delete my account?', children: 'Yes, from My profile. Your account, languages, connections and messages are removed.' },
];

function RotatingGreeting() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setIndex((current) => (current + 1) % GREETINGS.length), 2200);
    return () => clearInterval(timer);
  }, []);
  const greeting = GREETINGS[index];
  return (
    <span className="rotating-word" key={greeting.text} dir={greeting.dir} title={greeting.language}>
      {greeting.text}
    </span>
  );
}

function Counter({ value, label }) {
  const shown = useCountUp(value);
  return (
    <div className="home-stat">
      <strong>{typeof value === 'number' ? shown.toLocaleString() : '–'}</strong>
      <span>{label}</span>
    </div>
  );
}

function PopularLanguages({ languages }) {
  if (!languages) return <Skeleton active paragraph={{ rows: 4 }} />;
  if (languages.length === 0) return <p className="muted">No learner has added a language yet.</p>;
  const max = Math.max(...languages.map((language) => language.nativeSpeakers + language.learners), 1);
  return (
    <div className="lang-bars">
      {languages.map((language) => {
        const total = language.nativeSpeakers + language.learners;
        return (
          <div className="lang-bar reveal" key={language.id}>
            <div className="lang-bar-head">
              <span className="lang-code">{language.code.toUpperCase()}</span>
              <strong>{language.name}</strong>
              <span className="muted">{language.nativeSpeakers} native · {language.learners} learning</span>
            </div>
            <div className="lang-bar-track">
              <i className="native" style={{ width: `${(language.nativeSpeakers / max) * 100}%` }} />
              <i className="learning" style={{ width: `${(language.learners / max) * 100}%` }} />
            </div>
            <span className="sr-only">{total} learners in total</span>
          </div>
        );
      })}
      <div className="chart-legend" style={{ marginTop: 8 }}>
        <span><i style={{ background: '#22c55e' }} />Native speakers</span>
        <span><i style={{ background: '#0ea5e9' }} />Learning</span>
      </div>
    </div>
  );
}

export default function HomePage() {
  const pageRef = useRef(null);
  const [stats, setStats] = useState(null);
  const [statsFailed, setStatsFailed] = useState(false);

  useEffect(() => {
    publicApi.stats().then(setStats).catch(() => setStatsFailed(true));
  }, []);
  useReveal(pageRef, [stats]);

  const totals = stats?.totals;

  return (
    <div className="home" ref={pageRef}>
      <header className="home-nav">
        <Link to="/" className="logo" style={{ padding: 0 }}>
          <img src="/logo.svg" alt="" width={34} height={34} />
          <span>LinguaLink</span>
        </Link>
        <nav className="home-links">
          <a href="#how">How it works</a>
          <a href="#features">Features</a>
          <a href="#languages">Languages</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="home-nav-actions">
          <Link to="/login"><Button type="text">Log in</Button></Link>
          <Link to="/register"><Button type="primary">Sign up free</Button></Link>
        </div>
      </header>

      <section className="home-hero">
        <div className="home-hero-text">
          <span className="home-pill"><GlobalOutlined /> Language exchange for students</span>
          <h1>
            Say <RotatingGreeting /><br />to a new language partner.
          </h1>
          <p>
            Teach the language you know, learn the one you love. LinguaLink matches you with
            learners whose native language is the one you are learning, and who want to learn yours.
          </p>
          <div className="home-cta">
            <Link to="/register"><Button type="primary" size="large">Find my partner <ArrowRightOutlined /></Button></Link>
            <Link to="/login"><Button size="large">I already have an account</Button></Link>
          </div>
          <ul className="home-checks">
            <li><CheckCircleFilled /> Free account</li>
            <li><CheckCircleFilled /> Partners you choose</li>
            <li><LockOutlined /> Private chat</li>
          </ul>
        </div>
        <div className="home-hero-art">
          <img src="/images/hero.svg" alt="Two learners on opposite sides of the globe greeting each other in different languages" className="float" />
        </div>
      </section>

      <section className="home-stats reveal" aria-label="Community in numbers">
        <Counter value={totals?.learners} label="active learners" />
        <Counter value={totals?.countries} label="countries" />
        <Counter value={totals?.languages} label="languages" />
        <Counter value={totals?.partnerships} label="exchange partnerships" />
        <Counter value={totals?.messages} label="messages sent" />
        <small className="home-stats-note">
          {statsFailed ? 'Live numbers are unavailable right now (the server could not be reached).' : 'Live numbers, read from the LinguaLink database.'}
        </small>
      </section>

      <section className="greeting-wall" aria-label="Hello in many languages">
        <div className="greeting-track">
          {[...GREETINGS, ...GREETINGS].map((greeting, index) => (
            <span key={`${greeting.text}-${index}`} dir={greeting.dir} aria-hidden={index >= GREETINGS.length}>
              {greeting.text} <small>{greeting.language}</small>
            </span>
          ))}
        </div>
      </section>

      <section className="home-section" id="how">
        <h2 className="reveal">How it works</h2>
        <p className="home-section-sub reveal">Three steps from sign-up to your first conversation.</p>
        <div className="home-steps">
          {STEPS.map((step, index) => (
            <article className="home-step reveal" key={step.title} style={{ transitionDelay: `${index * 120}ms` }}>
              <img src={step.image} alt="" />
              <span className="home-step-number">{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-section home-section-tinted" id="features">
        <h2 className="reveal">Everything you need to practise</h2>
        <p className="home-section-sub reveal">The features that are available in LinguaLink today.</p>
        <div className="home-features">
          {FEATURES.map((feature, index) => (
            <article className="home-feature reveal" key={feature.title} style={{ transitionDelay: `${(index % 3) * 100}ms` }}>
              <span className="home-feature-icon">{feature.icon}</span>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-section" id="languages">
        <div className="home-two-col">
          <div className="reveal">
            <h2 style={{ textAlign: 'left' }}>Most practised languages</h2>
            <p className="home-section-sub" style={{ textAlign: 'left', marginLeft: 0 }}>
              Ranked by the number of active learners who speak or learn each language on LinguaLink.
            </p>
            <img src="/images/safe.svg" alt="" className="home-side-image" />
          </div>
          <div>
            {statsFailed ? <p className="muted">The language ranking cannot be loaded right now.</p> : <PopularLanguages languages={stats?.popularLanguages} />}
          </div>
        </div>
      </section>

      <section className="home-section home-section-tinted" id="faq">
        <h2 className="reveal">Frequently asked questions</h2>
        <div className="home-faq reveal">
          <Collapse items={FAQ} bordered={false} defaultActiveKey={['free']} />
        </div>
      </section>

      <section className="home-final reveal">
        <h2>Ready to say your first “{GREETINGS[1].text}”?</h2>
        <p>Create your free profile in less than a minute.</p>
        <Link to="/register"><Button size="large" className="home-final-button">Create my account <ArrowRightOutlined /></Button></Link>
      </section>

      <footer className="home-footer">
        <span>© {new Date().getFullYear()} LinguaLink · Software Project Training · Topic T-04</span>
        <span>
          <Link to="/login">Log in</Link> · <Link to="/register">Sign up</Link> · <a href="/api/docs" target="_blank" rel="noreferrer">API documentation</a>
        </span>
      </footer>
    </div>
  );
}
