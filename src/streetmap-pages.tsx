import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { CallToAction, ExtensionLink, Eyebrow, Photo, Reveal } from './streetmap-ui';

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
    <Reveal><section className="editorial-section wrap problem-section">
      <Eyebrow>The local knowledge gap</Eyebrow>
      <div className="split-heading"><h2>A map shows you where. Local knowledge tells you more.</h2>
      <p>A pin can tell you where a street begins. The details people share can help you understand what it’s like to explore it.</p></div>
    </section></Reveal>
  </>;
}

export function TryMePage() {
  return <>
    <Reveal><section className="editorial-section showcase-section">
      <div className="wrap"><Eyebrow>Introducing StreetMap</Eyebrow><h2>Local context, right where you explore.</h2>
      <p className="section-lead">StreetMap brings community knowledge alongside the map you already use.</p>
      <React.Suspense fallback={<div className="demo-loading" role="status">Loading the StreetMap preview…</div>}>
        <StreetMapDemo />
      </React.Suspense></div>
    </section></Reveal>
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

export function InformationPage() {
  const {information} = useParams();
  const pages: Record<string, [string,string]> = {
    install: ['Get the Extension', 'The Chrome Web Store listing is coming soon. Installation will be available here when the official listing URL is provided.'],
    privacy: ['Privacy Policy', 'This marketing website does not provide accounts or collect submissions. The extension’s privacy policy will be linked here when the official policy is available.'],
    contact: ['Contact', 'The project contact details will be added here when the StreetMap contact channel is available.'],
    project: ['StreetMap on GitHub', 'The official repository link will be added here when the project URL is available.']
  };
  const page = pages[information || ''];
  return <section className="page-intro wrap information-page"><Eyebrow>StreetMap</Eyebrow>
    <h1>{page?.[0] || 'Page not found.'}</h1><p>{page?.[1] || 'This page is unavailable.'}</p>
    <Link to="/" className="pill light">Back to Explore →</Link>
  </section>;
}
