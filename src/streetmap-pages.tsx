import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { CallToAction, ExtensionLink, Eyebrow, Photo, ProductComposition, Reveal } from './streetmap-ui';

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
    <Reveal><section className="editorial-section showcase-section">
      <div className="wrap"><Eyebrow>Introducing StreetMap</Eyebrow><h2>Local context, right where you explore.</h2>
      <p className="section-lead">StreetMap brings community knowledge alongside the map you already use.</p>
      <React.Suspense fallback={<div className="demo-loading" role="status">Loading the StreetMap preview…</div>}>
        <StreetMapDemo />
      </React.Suspense></div>
    </section></Reveal>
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
      <Photo name="street" alt="A city street framed by buildings" />
      <div><Eyebrow>Discover more</Eyebrow><h2>See the details behind a place.</h2><p>Explore the kinds of local context StreetMap is designed to bring to Google Maps.</p><Link className="pill light" to="/#features">See the features →</Link></div>
    </section></Reveal>
    <CallToAction title="Every place has more to tell." text="Bring community knowledge into your everyday map experience." />
  </>;
}

const placeStories = [
  {name:'Streets and roads', image:'street', alt:'An urban street lined with buildings', text:'A familiar route can hold useful details about access, turns and the way through.', note:'A useful shortcut might connect two streets through a quieter side road.'},
  {name:'Neighbourhoods', image:'neighbourhood', alt:'An expansive city neighbourhood', text:'Get a sense of an area through the knowledge of people who know it.', note:'A note could explain which part of an unfamiliar neighbourhood is easiest to explore on foot.'},
  {name:'Landmarks', image:'landmark', alt:'A landmark in the city of Paris', text:'Look beyond a landmark’s pin to the surrounding streets and local context.', note:'A visitor might share which entrance is easiest to find.'},
  {name:'Local destinations', image:'destination', alt:'An inviting local dining space', text:'Discover practical context around the places people visit every day.', note:'A local tip might point out the best time to find a quieter entrance.'},
  {name:'Lesser-known places', image:'hidden', alt:'A city view beneath a twilight sky', text:'Notice the quieter corners that are easy to miss on a first visit.', note:'A note could describe a tucked-away public path worth exploring.'}
];

export function PlacesPage() {
  return <>
    <section className="page-intro wrap"><Eyebrow>Places</Eyebrow><h2>Every neighbourhood has its own story.</h2>
      <p>Explore the places and everyday details that make local knowledge worth sharing.</p></section>
    <div className="wrap place-stories">
      {placeStories.map((story, i) => <Reveal key={story.name}><section className={`place-story ${i%2 ? 'reverse' : ''}`}>
        <Photo name={story.image} alt={story.alt} />
        <div className="story-copy"><Eyebrow>Place journal · 0{i+1}</Eyebrow><h2>{story.name}</h2><p>{story.text}</p>
          <blockquote><small>Illustrative community note</small>“{story.note}”</blockquote>
        </div>
      </section></Reveal>)}
    </div>
    <CallToAction title="Explore with local context." text="Discover StreetMap alongside Google Maps." />
  </>;
}

const featureStories = [
  {title:'Smart Location Context', mode:'context', text:'StreetMap is designed to read the current Google Maps page URL to establish the location being explored.'},
  {title:'Nearby Community Notes', mode:'notes', text:'Discover community information relevant to the area you are viewing.'},
  {title:'Community Contributions', mode:'contribute', text:'Share a useful local detail so other explorers can learn from it.'},
  {title:'Search Community Notes', mode:'search', text:'Find relevant community notes through the extension’s note search.'},
  {title:'Rich Note Exploration', mode:'expand', text:'Open a note to read its full information and understand the local observation.'}
] as const;

export function FeaturesPage() {
  return <>
    <section className="page-intro wrap"><Eyebrow>Features</Eyebrow><h2>Your map, with more local knowledge.</h2>
      <p>Discover useful community insights and information while exploring places on Google Maps.</p>
      <p className="preview-disclaimer">Illustrative feature walkthrough · pending extension source verification</p></section>
    <div className="wrap feature-stories">
      {featureStories.map((feature,i) => <Reveal key={feature.title}><section className={`feature-story ${i%2 ? 'reverse' : ''}`}>
        <div className="story-copy"><Eyebrow>Feature · 0{i+1}</Eyebrow><h2>{feature.title}</h2><p>{feature.text}</p></div>
        <ProductComposition mode={feature.mode} />
      </section></Reveal>)}
      <p className="verification-note">Product flows are illustrative pending verification against the extension source. Authentication details will be added after verification.</p>
    </div>
    <CallToAction title="Bring StreetMap to your map." text="Explore the extension’s local knowledge experience." />
  </>;
}

export function AboutPage() {
  return <>
    <section className="page-intro wrap"><Eyebrow>About StreetMap</Eyebrow><h2>Built around a simple idea: local knowledge should be easier to find.</h2>
      <p>An independent project exploring how community knowledge can make maps more useful.</p></section>
    <div className="wrap"><Photo name="city" alt="A city skyline and its surrounding streets" className="about-photo" /></div>
    <Reveal><section className="editorial-section wrap"><Eyebrow>The problem</Eyebrow>
      <div className="split-heading"><h2>Maps give us the coordinates. People add the context.</h2><p>Traditional maps provide a starting point. Small observations from people who know an area can help fill in the picture.</p></div>
    </section></Reveal>
    <Reveal><section className="editorial-section wrap"><Eyebrow>Our vision</Eyebrow><h2>Making every unfamiliar place feel a little more familiar.</h2>
      <div className="steps">{[
        ['Community-driven knowledge', 'Local perspectives give the map a human layer.'],
        ['Simplicity over complexity', 'Keep useful information close to the map experience.'],
        ['Everyday usefulness', 'Focus on details that help people explore with context.']
      ].map(([title,text],i)=><article key={title}><span>0{i+1}</span><h3>{title}</h3><p>{text}</p></article>)}</div>
    </section></Reveal>
    <section className="editorial-section wrap highlight-row"><Photo name="street" alt="A street through the city" />
      <div><Eyebrow>Behind StreetMap</Eyebrow><h2>An independent project.</h2><p>StreetMap is built around community knowledge and everyday exploration.</p><Link className="pill light" to="/project">Project on GitHub ↗</Link></div>
    </section>
    <CallToAction title="Explore beyond the map." text="Discover the local knowledge layer for Google Maps." />
  </>;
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
