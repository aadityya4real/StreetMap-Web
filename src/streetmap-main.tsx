import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ExplorePage, TryMePage, FeaturesPage, OpenSourcePage, AboutPage, PrivacyPolicyPage, InformationPage } from './streetmap-pages';
import { Brand, ExtensionLink, Reveal, ScrollWrappedHeading, ScrollParagraph } from './streetmap-ui';
import './streetmap.css';
import './streetmap-brand.css';

const navigation = [
  ['Explore', 'explore'], ['Try me', 'try-me'], ['Features', 'features'], ['Open source', 'open-source'], ['About', 'about']
];

const navigationPath = (id: string) => '/#' + id;

function RouteScroll() {
  const { pathname, hash, key } = useLocation();
  React.useEffect(() => {
    document.title = 'StreetMap';
    if (pathname !== '/') {
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    const target = hash ? document.getElementById(hash === '#places' ? 'try-me' : hash.slice(1)) : null;
    if (target) {
      if (hash === '#about') {
        const frame = requestAnimationFrame(() => target.scrollIntoView({
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
        }));
        return () => cancelAnimationFrame(frame);
      }
      target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [pathname, hash, key]);
  return null;
}

function Header() {
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState('explore');
  const { pathname, hash } = useLocation();
  React.useEffect(() => {
    setOpen(false);
    const target = hash.slice(1);
    if (pathname === '/' && navigation.some(([, id]) => id === target)) setActive(target);
  }, [pathname, hash]);
  React.useEffect(() => {
    if (pathname !== '/') return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = Math.min(window.innerHeight * .35, 200);
      let current = 'explore';
      for (const [, id] of navigation) {
        const section = document.getElementById(id);
        if (section && section.getBoundingClientRect().top <= line) current = id;
      }
      setActive(current);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('scrollend', update);
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('scrollend', update);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, [pathname]);
  return <header className="streetmap-header">
    <Brand />
    <nav aria-label="Main navigation" className={open ? 'navigation open' : 'navigation'}>
      {navigation.map(([label, id]) => <Link key={id} to={navigationPath(id)}
        className={pathname === '/' && active === id ? 'active' : undefined}
        aria-current={pathname === '/' && active === id ? 'location' : undefined}
        onClick={() => {
          setOpen(false);
          if (pathname === '/' && hash === (id === 'explore' ? '#explore' : '#' + id)) {
            document.getElementById(id)?.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
          }
        }}>{label}</Link>)}
      <ExtensionLink className="mobile-install" />
    </nav>
    <ExtensionLink className="header-action" />
    <button className="menu-toggle" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '×' : '☰'}</button>
  </header>;
}

function StreetMapHome() {
  return <>
    <div id="explore"><ExplorePage /></div>
    <div id="try-me" className="home-content-section"><TryMePage /></div>
    <div id="features" className="home-content-section"><FeaturesPage /></div>
    <div id="open-source" className="home-content-section"><OpenSourcePage /></div>
    <div id="about" className="home-content-section"><AboutPage /></div>
    <section id="get-extension" className="page-intro wrap information-page">
      <ScrollWrappedHeading text="Get the Extension" />
      {import.meta.env.VITE_STREETMAP_EXTENSION_URL
        ? <ExtensionLink label="Install StreetMap for Chrome" />
        : <ScrollParagraph text="The Chrome Web Store listing is coming soon. Installation will be available when the official listing is published." />}
    </section>
  </>;
}

function Footer() {
  return <footer className="site-footer">
    <div className="footer-top">
      <div><Brand /><p>A community knowledge layer for Google Maps. Discover the local context behind a place.</p></div>
      <div className="footer-links"><h3>Explore StreetMap</h3>{navigation.map(([label, id]) => <Link key={id} to={navigationPath(id)}>{label}</Link>)}</div>
      <div className="footer-links"><h3>Project</h3><Link to="/privacy">Privacy Policy</Link><Link to="/contact">Contact</Link><Link to="/project">GitHub</Link><Link to="/install">Install extension</Link></div>
    </div>
    <div className="footer-bottom"><span>© {new Date().getFullYear()} StreetMap</span><span>Built for local knowledge.</span></div>
  </footer>;
}

function App() {
  return <BrowserRouter><RouteScroll /><Header />
    <main><Routes>
      <Route path="/" element={<StreetMapHome />} />
      <Route path="/places" element={<Navigate to="/#try-me" replace />} />
      <Route path="/features" element={<Navigate to="/#features" replace />} />
      <Route path="/open-source" element={<Navigate to="/#open-source" replace />} />
      <Route path="/about" element={<Navigate to="/#about" replace />} />
      <Route path="/privacy" element={<PrivacyPolicyPage />} />
      <Route path="/install" element={<Navigate to="/#get-extension" replace />} />
      <Route path="/:information" element={<InformationPage />} />
      <Route path="*" element={<Reveal><section className="page-intro wrap"><h1>Page not found.</h1><Link to="/" className="pill">Return to Explore ↗</Link></section></Reveal>} />
    </Routes></main>
    <Footer />
  </BrowserRouter>;
}

createRoot(document.getElementById('root')!).render(<App />);
