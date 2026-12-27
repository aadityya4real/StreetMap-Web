import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { CallToAction, ExtensionLink, Eyebrow, Photo, Reveal, ScrollLines, ScrollParagraph } from './streetmap-ui';

const StreetMapDemo=React.lazy(()=>import('./streetmap-demo').then(module=>({default:module.StreetMapDemo})));
const communityExamples = [
  ['beach','Hidden Sea Beach','A quieter stretch of shoreline tucked away from the main road.'],
  ['bridge','Shortcut Bridge','A crossing over the inlet that connects two sides of the town.'],
  ['road','Best Road','A scenic road running along the coast.'],
  ['market','Local Market','A cluster of stalls in the town centre.'],
  ['riverside','Riverside Walk','A walking path following the inlet.'],
  ['forest','Forest Trail','A trail winding along the wooded foothills.'],
  ['hilltop','Hilltop View','A lookout above the coastal town.'],
  ['path','Coastal Path','A narrow path beside the shoreline.'],
  ['cove','Quiet Cove','A sheltered spot along the coast.']
] as const;

function CoastalHero() {
  const [unavailable, setUnavailable] = React.useState(false);
  const [listOpen,setListOpen]=React.useState(false);
  const [mapExpanded,setMapExpanded]=React.useState(false);
  const mapButtonRef=React.useRef<HTMLButtonElement>(null);
  const closeMapRef=React.useRef<HTMLButtonElement>(null);
  const heroRef=React.useRef<HTMLElement>(null);
  const sceneRef = React.useRef<{setView: (zoom: number, x: number, y: number) => void; focusAnchor: (key: string | null) => void; dispose: () => void} | null>(null);
  const zoomRef = React.useRef(1);
  React.useEffect(() => {
    if (!mapExpanded && !listOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if(event.key==='Tab'&&mapExpanded&&heroRef.current){
        const items=[...heroRef.current.querySelectorAll<HTMLElement>('button:not(:disabled):not([hidden]),a[href]')];
        if(!items.length)return;
        if(event.shiftKey&&document.activeElement===items[0]){event.preventDefault();items[items.length-1].focus();}
        else if(!event.shiftKey&&document.activeElement===items[items.length-1]){event.preventDefault();items[0].focus();}
      }
      if (event.key === 'Escape') {
        if (listOpen) setListOpen(false);
        else {setMapExpanded(false);requestAnimationFrame(()=>mapButtonRef.current?.focus());}
      }
    };
    window.addEventListener('keydown',onKeyDown);
    return () => window.removeEventListener('keydown',onKeyDown);
  }, [listOpen,mapExpanded]);
  React.useEffect(() => {
    if(!mapExpanded)return;
    const previous=document.body.style.overflow;
    document.body.style.overflow='hidden';
    closeMapRef.current?.focus();
    return ()=>{document.body.style.overflow=previous;};
  },[mapExpanded]);
  const closeMap=()=>{
    setListOpen(false);setMapExpanded(false);
    requestAnimationFrame(()=>mapButtonRef.current?.focus());
  };
  const changeZoom = (step: number) => {
    zoomRef.current = Math.max(1, Math.min(2.5, zoomRef.current + step));
    sceneRef.current?.setView(zoomRef.current, 0, 0);
  };
  React.useEffect(() => {
    let active = true;
    let cleanup: (() => void) | undefined;
    import('./streetmap-scene.js').then(({mountStreetmapScene}) => {
      if (!active) return;
      try {
        const scene = mountStreetmapScene();
        sceneRef.current = scene;
        cleanup = () => { sceneRef.current = null; scene.dispose(); };
      } catch { setUnavailable(true); }
    }).catch(() => { if (active) setUnavailable(true); });
    return () => { active = false; cleanup?.(); };
  }, []);
  return <>
    {mapExpanded && <div className="map-expanded-placeholder" aria-hidden="true"/>}
    <section ref={heroRef} className={`streetmap-hero ${mapExpanded ? 'map-expanded' : ''}`} id="home"
      role={mapExpanded ? 'dialog' : undefined} aria-modal={mapExpanded ? true : undefined}
      aria-label={mapExpanded ? 'Expanded StreetMap landscape' : undefined}>
    {mapExpanded && <div className="expanded-map-header">
      <strong>StreetMap <span>· 3D landscape</span></strong>
      <button type="button" ref={closeMapRef} onClick={closeMap} aria-label="Close expanded map">×</button>
    </div>}
    <div className={`map-stage ${unavailable ? 'scene-fallback' : ''}`} aria-label="Illustrated coastal landscape">
      <div className="map-art" id="map-art" /><div className="map-fade" />
    </div>
    <div className={`community-tags ${unavailable ? 'tags-fallback' : ''}`} aria-label="Illustrative community knowledge examples">
      {communityExamples.map(([key,label]) => <span key={key} className={`community-tag tag-${key}`} data-streetmap-anchor={key}>
        <span className="tag-label">{label}</span><i className="tag-pin" aria-hidden="true" />
      </span>)}
    </div>
    <div className="hero-content">
      <div className="eyebrow"><i /> Your city, mapped</div>
      <h1>Explore the city,<br />street by street.</h1>
      <p>Discover the local knowledge behind every place.<br className="desktop-break" /> StreetMap brings community insights closer to your everyday map experience.</p>
      <div className="hero-actions search-bar"><ExtensionLink /><Link className="pill light" to="/#features">Explore features <span aria-hidden="true">→</span></Link></div>
    </div>
    <div className="map-bottom">
      <div className="map-info"><strong>StreetMap · Coastal landscape</strong><span>Illustrated 3D scene</span></div>
      <div className="map-controls">
        <button id="rotation-toggle" aria-label="Pause map rotation" title="Pause map rotation" hidden>Ⅱ</button>
        <button type="button" ref={mapButtonRef} className={`hud-pill ${!listOpen ? 'hud-active' : ''}`}
          aria-expanded={mapExpanded} title={mapExpanded ? 'Return to homepage' : 'Expand 3D map'}
          onClick={() => {
            setListOpen(false);zoomRef.current=1;sceneRef.current?.focusAnchor(null);
            if(listOpen)return;
            if(mapExpanded)closeMap();else setMapExpanded(true);
          }}>Map</button>
        <button type="button" className={`hud-pill ${listOpen ? 'hud-active' : ''}`} aria-pressed={listOpen}
          aria-controls="streetmap-example-list" aria-expanded={listOpen} onClick={() => setListOpen(!listOpen)}>List</button>
        <div className="hud-zoom">
          <button type="button" aria-label="Zoom in on landscape" disabled={unavailable} onClick={() => changeZoom(.25)}>+</button>
          <button type="button" aria-label="Zoom out of landscape" disabled={unavailable} onClick={() => changeZoom(-.25)}>−</button>
        </div>
      </div>
    </div>
    {listOpen && <section className="example-list" id="streetmap-example-list" aria-label="Community knowledge examples">
      <div className="example-list-heading"><div><small>StreetMap landscape</small><h2>Local knowledge</h2></div>
        <button type="button" aria-label="Close list" onClick={() => setListOpen(false)}>×</button></div>
      <p>Illustrative examples. Select one to find its pin.</p>
      <ul>{communityExamples.map(([key,label,description]) => <li key={key}>
        <button type="button" disabled={unavailable} onClick={() => {if(!sceneRef.current)return;zoomRef.current=1;sceneRef.current.focusAnchor(key);setListOpen(false);}}>
          <strong>{label}</strong><span>{description}</span>
        </button>
      </li>)}</ul>
    </section>}
  </section></>;
}

export function ExplorePage() {
  return <>
    <CoastalHero />
    <section className="editorial-section wrap problem-section">
      <Eyebrow>The local knowledge gap</Eyebrow>
      <div className="split-heading"><ScrollLines lines={['A map shows you where.','Local knowledge tells you more.']} />
      <ScrollParagraph text="A pin can tell you where a street begins. The details people share can help you understand what it’s like to explore it." /></div>
    </section>
  </>;
}

export function TryMePage() {
  return <>
    <section className="editorial-section showcase-section">
      <div className="wrap"><Eyebrow>Introducing StreetMap</Eyebrow><ScrollParagraph as="h2" text="Local context, right where you explore." />
      <ScrollParagraph className="section-lead" text="StreetMap brings community knowledge alongside the map you already use." />
      <React.Suspense fallback={<div className="demo-loading" role="status">Loading the StreetMap preview…</div>}>
        <StreetMapDemo />
      </React.Suspense></div>
    </section>
  </>;
}

export function FeaturesPage() {
  return <>
    <section className="page-intro wrap"><Eyebrow>Features</Eyebrow>
      <h2>Your map, with more local knowledge.</h2>
      <p>Discover useful community insights and information while exploring places on Google Maps.</p>
    </section>
    <Reveal><section className="editorial-section wrap">
      <Eyebrow>How it works</Eyebrow><h2>From place to perspective.</h2>
      <div className="steps">
        {[
          ['Explore a location', 'Open a place or street in Google Maps.'],
          ['Open StreetMap', 'Bring the extension into your map browsing experience.'],
          ['Read local knowledge', 'Discover information shared by the community.']
        ].map(([title, text], i) => <article key={title}><span>0{i+1}</span><h3>{title}</h3><p>{text}</p></article>)}
      </div>
    </section></Reveal>
    <Reveal><section className="editorial-section wrap highlight-row">
      <div className="editorial-photo extension-screenshot">
        <a href="/streetmap-assets/streetmap-extension-delhi.png" target="_blank" rel="noreferrer" aria-label="View the StreetMap screenshot at full size (opens in a new tab)">
          <img src="/streetmap-assets/streetmap-extension-delhi.png" alt="StreetMap Community Notes open alongside Google Maps showing Delhi" loading="lazy" />
        </a>
      </div>
      <div><Eyebrow>Discover more</Eyebrow><h2>See what the map doesn't tell you.</h2><p>Google Maps helps you find your destination. StreetMap adds the local knowledge that makes getting there better. Discover community-shared shortcuts, hidden places, road tips and useful insights right alongside your map.</p><Link className="pill light" to="/#try-me">See how it works →</Link></div>
    </section></Reveal>
    <CallToAction title="Every place has more to tell." text="Bring community knowledge into your everyday map experience." />
  </>;
}

export function AboutPage() {
  return <section className="about-composition wrap">
    <div className="about-introduction">
      <Eyebrow>About StreetMap</Eyebrow>
      <h2>Maps show you the way. People help you understand the place.</h2>
      <p>StreetMap is an open-source project bringing community knowledge alongside the maps people already use.</p>
      <img src="/streetmap-assets/streetmap-street.jpg" alt="People and traffic along a city street" />
    </div>
    <div className="about-panel">
      <div>
        <h3>Why StreetMap?</h3>
        <p>A map can show you a road, but it might not tell you that there's a useful shortcut nearby, a hidden local spot, or something worth knowing before you arrive.</p>
        <p>We started StreetMap with a simple thought: the people who know a place best should be able to share what they know with everyone else.</p>
      </div>
      <div>
        <h3>Our vision</h3>
        <p>Make local knowledge easier to discover, easier to share, and more useful for everyone.</p>
      </div>
      <div className="about-signoff">
        <strong>Built in the open. Better together.</strong>
        <span className="about-source-indicator"><i aria-hidden="true" />Open Source</span>
      </div>
    </div>
  </section>;
}

export function OpenSourcePage() {
  const repository = 'https://github.com/aadityya4real/StreetMap';
  const values = [
    ['Build transparently', 'Make our development process and decisions visible.'],
    ['Learn together', 'Give developers an opportunity to explore, experiment and improve the project.'],
    ['Welcome different perspectives', 'Encourage ideas from people who understand their local communities.'],
    ['Create something useful', 'Make local knowledge more accessible, one contribution at a time.'],
  ];
  const contributions = [
    ['Code', 'Help improve the extension, website, or backend.'],
    ['Design', 'Suggest improvements to the user experience and interface.'],
    ['Ideas', 'Share features, suggestions, and improvements.'],
    ['Feedback', 'Report bugs and tell us what could work better.'],
    ['Documentation', 'Help make StreetMap easier to understand and use.'],
  ];
  return <section className="open-source-content">
    <div className="page-intro wrap">
      <Eyebrow>Open source</Eyebrow><h2>Built in the open. Better <span style={{whiteSpace: 'nowrap'}}>together.<img src="/streetmap-assets/github-open-source.png" alt="GitHub" style={{display: 'inline-block', width: '0.85em', height: '0.85em', verticalAlign: 'middle', marginLeft: '0.18em'}} /></span></h2>
      <p>StreetMap is an open-source project built around a simple idea: local knowledge should be shared, accessible, and useful to everyone.</p>
      <p>We're building a community-powered layer of information that brings useful local insights alongside the maps people already use. And we believe the best way to build something for the community is to build it with the community.</p>
      <a className="pill light" href={repository}>Explore the GitHub Repository →</a>
    </div>
    <section className="editorial-section wrap open-source-block">
      <h3>Why open source?</h3>
      <p>The places we explore belong to everyone. The knowledge people share about those places should be easier for everyone to access, too.</p>
      <p>By building StreetMap in the open, we want to:</p>
      <div className="open-source-grid">{values.map(([title, description]) => <article key={title}><h4>{title}</h4><p>{description}</p></article>)}</div>
    </section>
    <section className="editorial-section wrap open-source-block">
      <h3>Have an idea? Make it happen.</h3>
      <p>You don't need to be an expert to contribute. Whether you're a developer, designer, student, or someone with a useful idea, there's room to get involved.</p>
      <h4>Ways to contribute</h4>
      <ul className="open-source-list">{contributions.map(([title, description]) => <li key={title}><strong>{title}</strong><span>{description}</span></li>)}</ul>
    </section>
    <section className="editorial-section wrap open-source-block">
      <h3>Start exploring the code</h3>
      <p>Curious about how StreetMap works? Explore the source code, understand the project, and see what we're building.</p>
      <p><strong>GitHub Repository</strong><br/><a href={repository}>{repository}</a></p>
      <p>Found something that could be better? Have an idea worth exploring?</p>
      <div className="open-source-actions"><a className="pill light" href={`${repository}/issues`}>View Issues on GitHub →</a><a className="pill light" href={repository}>Explore the Source Code →</a></div>
    </section>
  </section>;
}

export function PrivacyPolicyPage() {
  return <article className="privacy-policy wrap">
    <header className="privacy-policy-header">
      <Eyebrow>StreetMap</Eyebrow>
      <h1>Privacy Policy</h1>
      <p>Last updated: December 28, 2026</p>
      <p>At StreetMap, we respect your privacy and are committed to handling your information responsibly.</p>
      <p>This Privacy Policy explains what information may be collected when you use the StreetMap website and Chrome extension, how that information is used, and the choices available to you.</p>
    </header>
    <section>
      <h2>1. Information We Collect</h2>
      <p>Depending on how you use StreetMap, the following information may be processed:</p>
      <h3>Account Information</h3>
      <ul><li>Email address and authentication details when you create an account or sign in.</li><li>Basic account identifiers associated with your account.</li></ul>
      <h3>Community Contributions</h3>
      <ul><li>Notes, tips and other information you voluntarily submit.</li><li>Location information associated with your contributions.</li><li>Information related to interactions with community content, where applicable.</li></ul>
      <h3>Location Context</h3>
      <ul><li>The extension may read the URL of an active Google Maps tab to identify the location you are viewing.</li><li>This information is used to retrieve relevant community notes.</li><li>StreetMap is not designed to track your continuous location history.</li></ul>
      <h3>Technical Information</h3>
      <ul><li>Basic technical information necessary to operate, maintain and troubleshoot the service.</li></ul>
    </section>
    <section>
      <h2>2. How We Use Information</h2>
      <p>Information processed by StreetMap may be used to:</p>
      <ul><li>Display relevant community notes and location-based information.</li><li>Enable users to submit and manage contributions.</li><li>Provide account authentication where available.</li><li>Maintain and improve the functionality of StreetMap.</li><li>Identify technical issues and maintain service reliability.</li></ul>
      <p>StreetMap does not sell personal information.</p>
    </section>
    <section>
      <h2>3. Browser Permissions and Google Maps</h2>
      <p>The StreetMap Chrome extension works alongside Google Maps to provide location-related community information.</p>
      <p>The extension may access the active Google Maps page URL for the purpose of identifying the location being viewed.</p>
      <p>StreetMap is not designed to access unrelated browsing activity, private Google account information or unrelated website content.</p>
      <p>Extension permissions are used to support the functionality described above.</p>
    </section>
    <section>
      <h2>4. Community Contributions</h2>
      <p>Information submitted as a community contribution may be visible to other StreetMap users, depending on the feature and its publication settings.</p>
      <p>Users are encouraged not to include:</p>
      <ul><li>Personal phone numbers or email addresses.</li><li>Private home addresses or sensitive personal information.</li><li>Confidential information about other individuals.</li><li>Information they do not have permission to publish.</li></ul>
      <p>Please consider carefully what you share publicly through StreetMap.</p>
    </section>
    <section>
      <h2>5. Demo Mode and Local Storage</h2>
      <p>StreetMap may offer an interactive demonstration on its website.</p>
      <p>When using demo mode:</p>
      <ul><li>Example notes may be displayed to demonstrate the product.</li><li>Notes created during the demo may be stored locally in your browser.</li><li>Demo contributions are not automatically published to the public StreetMap community.</li><li>Locally stored demo information may be removed by clearing the relevant browser site data.</li></ul>
      <p>Demo content is illustrative and should not be treated as verified community information.</p>
    </section>
    <section>
      <h2>6. Data Retention and Security</h2>
      <p>Information is retained only for as long as reasonably necessary to operate and maintain StreetMap, fulfil relevant purposes, and meet applicable legal obligations.</p>
      <p>We take reasonable measures to protect information against unauthorized access, alteration, disclosure or destruction.</p>
      <p>However, no method of electronic storage or transmission over the internet can guarantee absolute security.</p>
    </section>
    <section>
      <h2>7. Your Privacy Choices</h2>
      <p>Depending on the functionality available and applicable law, you may:</p>
      <ul><li>Stop using the StreetMap website or extension at any time.</li><li>Remove locally stored demo information through your browser settings.</li><li>Request access to, correction of or deletion of personal information associated with your account.</li><li>Choose not to submit community contributions.</li></ul>
    </section>
    <section>
      <h2>8. Children's Privacy</h2>
      <p>StreetMap does not knowingly seek to collect personal information from children in violation of applicable laws.</p>
      <p>If you believe that a child has provided personal information improperly, appropriate steps may be taken to address the request.</p>
    </section>
    <section>
      <h2>9. Updates to This Policy</h2>
      <p>This Privacy Policy may be revised as StreetMap evolves or its features and data practices change.</p>
      <p>Any updated version will be published on this page with a revised update date.</p>
    </section>
  </article>;
}

export function InformationPage() {
  const {information} = useParams();
  if (information === 'contact') {
    return <section className="page-intro wrap information-page contact-page">
      <Eyebrow>StreetMap</Eyebrow>
      <h1>Contact the developer</h1>
      <div className="contact-actions">
        <a className="contact-button contact-mail" href="https://mail.google.com/mail/?view=cm&fs=1&to=aadit.yya4real%40gmail.com" target="_blank" rel="noreferrer">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19V6l9 7 9-7v13" fill="none" stroke="#4285F4" strokeWidth="3" strokeLinejoin="round"/><path d="M3 7l9 7 9-7" fill="none" stroke="#EA4335" strokeWidth="3" strokeLinejoin="round"/><path d="M3 7v4" stroke="#C5221F" strokeWidth="3"/><path d="M21 7v4" stroke="#FBBC04" strokeWidth="3"/></svg>
          Mail
        </a>
        <a className="contact-button contact-linkedin" href="https://www.linkedin.com/in/aadityya/">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 8h3v12H5zM6.5 3.5a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM11 8h3v1.7c.7-1.2 1.9-2 3.6-2 3 0 4.4 1.9 4.4 5.3v7h-3v-6.5c0-1.8-.5-3-2.2-3s-2.8 1.2-2.8 3V20h-3z"/></svg>
          Connect
        </a>
        <button className="contact-button contact-x" type="button" disabled title="X profile coming soon">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 3h4.6l5.1 7 6-7H22l-7.2 8.6L22 21h-4.6l-5.5-7.5L5.5 21H3l7.7-9.2L4 3zm3.2 1.6 11 14.8h1.6L8.8 4.6H7.2z"/></svg>
          Message me
        </button>
      </div>
      <Link to="/" className="pill light">Back to Explore →</Link>
    </section>;
  }
  if (information === 'project') {
    return <section className="page-intro wrap information-page">
      <Eyebrow>StreetMap</Eyebrow>
      <h1>StreetMap on GitHub</h1>
      <div className="project-github-actions">
        <p style={{margin: 0}}>StreetMap is open source, you can contribute !!!</p>
        <a className="pill dark" href="https://github.com/aadityya4real/StreetMap">Visit GitHub →</a>
      </div>
      <Link to="/" className="pill light">Back to Explore →</Link>
    </section>;
  }
  const pages: Record<string, [string,string]> = {
    install: ['Get the Extension', 'The Chrome Web Store listing is coming soon. Installation will be available here when the official listing URL is provided.'],
  };
  const page = pages[information || ''];
  return <section className="page-intro wrap information-page"><Eyebrow>StreetMap</Eyebrow>
    <h1>{page?.[0] || 'Page not found.'}</h1><p>{page?.[1] || 'This page is unavailable.'}</p>
    <Link to="/" className="pill light">Back to Explore →</Link>
  </section>;
}
