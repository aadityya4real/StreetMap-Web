import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { ExplorePage, PlacesPage, FeaturesPage, AboutPage, InformationPage } from './streetmap-pages';
import { Brand, ExtensionLink, Reveal } from './streetmap-ui';
import './streetmap.css';
import './streetmap-brand.css';

const navigation = [
  ['Explore', '/'], ['Places', '/places'], ['Features', '/features'], ['About', '/about']
];

function RouteScroll() {
  const { pathname } = useLocation();
  React.useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    const name = navigation.find(([, path]) => path === pathname)?.[0] || 'StreetMap';
    document.title = `${name} — StreetMap`;
  }, [pathname]);
  return null;
}

function Header() {
  const [open, setOpen] = React.useState(false);
  const { pathname } = useLocation();
  React.useEffect(() => setOpen(false), [pathname]);
  return <header className="streetmap-header">
    <Brand />
    <nav aria-label="Main navigation" className={open ? 'navigation open' : 'navigation'}>
      {navigation.map(([label, path]) => <NavLink key={path} to={path} end={path === '/'}>{label}</NavLink>)}
      <ExtensionLink className="mobile-install" />
    </nav>
    <ExtensionLink className="header-action" />
    <button className="menu-toggle" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '×' : '☰'}</button>
  </header>;
}

function Footer() {
  return <footer className="site-footer">
    <div className="footer-top">
      <div><Brand /><p>A community knowledge layer for Google Maps. Discover the local context behind a place.</p></div>
      <div className="footer-links"><h3>Explore StreetMap</h3>{navigation.map(([label, path]) => <Link key={path} to={path}>{label}</Link>)}</div>
      <div className="footer-links"><h3>Project</h3><Link to="/privacy">Privacy Policy</Link><Link to="/contact">Contact</Link><Link to="/project">GitHub</Link><Link to="/install">Install extension</Link></div>
    </div>
    <div className="footer-bottom"><span>© {new Date().getFullYear()} StreetMap</span><span>Built for local knowledge.</span></div>
  </footer>;
}

function App() {
  return <BrowserRouter><RouteScroll /><Header />
    <main><Routes>
      <Route path="/" element={<ExplorePage />} />
      <Route path="/places" element={<PlacesPage />} />
      <Route path="/features" element={<FeaturesPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/:information" element={<InformationPage />} />
      <Route path="*" element={<Reveal><section className="page-intro wrap"><h1>Page not found.</h1><Link to="/" className="pill">Return to Explore ↗</Link></section></Reveal>} />
    </Routes></main>
    <Footer />
  </BrowserRouter>;
}

createRoot(document.getElementById('root')!).render(<App />);
