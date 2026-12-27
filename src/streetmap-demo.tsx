import React from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './streetmap-demo.css';
import { demoCategories, demoCities, demoLocations, type DemoCategory, type DemoCity, type DemoLocation } from './streetmap-demo-data';
import { ExtensionLink, StreetMapMark } from './streetmap-ui';

type Location = Pick<DemoLocation, 'id'|'city'|'name'|'lat'|'lng'>;
type PrivateNote = {id: string; title: string; description: string; category: DemoCategory; location: Location};
const storageKey = 'streetmap-private-demo-notes-v1';
const privacyMessage = "Your demo notes are saved privately on this device. They won't be published or shared with anyone.";
const cityCentres: Record<DemoCity, [number,number,number]> = {
  Goa:[15.54,73.78,13], Delhi:[28.62,77.23,14], Mumbai:[18.965,72.827,14],
  Jaipur:[26.92,75.82,14], Bengaluru:[12.97,77.605,14]
};
function loadPrivateNotes(): PrivateNote[] {
  try {
    const value: unknown=JSON.parse(localStorage.getItem(storageKey)||'[]');
    if(!Array.isArray(value))return [];
    return value.filter((n): n is PrivateNote =>
      n && typeof n.id==='string' && typeof n.title==='string' && typeof n.description==='string' &&
      demoCategories.includes(n.category) && n.location && demoCities.includes(n.location.city) &&
      typeof n.location.id==='string' && typeof n.location.name==='string' &&
      Number.isFinite(n.location.lat) && Math.abs(n.location.lat)<=90 &&
      Number.isFinite(n.location.lng) && Math.abs(n.location.lng)<=180);
  } catch {return [];}
}
const pointLocation = (city: DemoCity,lat: number,lng: number): Location => {
  lat=Number(lat.toFixed(5));lng=Number(lng.toFixed(5));
  return {id:`${city}-point-${lat}-${lng}`,city,lat,lng,name:'Selected map point'};
};

// A schematic underlay keeps the map usable when tile requests fail.
class SchematicLayer extends L.GridLayer {
  createTile(coords: L.Coords) {
    const tile=document.createElement('canvas');
    const size=this.getTileSize();tile.width=size.x;tile.height=size.y;
    const ctx=tile.getContext('2d');
    if(!ctx)return tile;
    ctx.fillStyle='#dedbd0';ctx.fillRect(0,0,size.x,size.y);
    const seed=(coords.x*31+coords.y*17+coords.z*11)>>>0;
    ctx.fillStyle='#bdc9ad';
    ctx.fillRect(20+seed%80,25+seed%60,55,39);
    for(const [stroke,width] of [['#c9c1ad',12],['#f8f5eb',8]] as const){
      ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineJoin='round';
      ctx.beginPath();
      for(let i=0;i<=4;i++){
        const p=i*64;
        ctx.moveTo(p,0);ctx.quadraticCurveTo(p+Math.sin(i+seed)*12,128,p,256);
        ctx.moveTo(0,p);ctx.quadraticCurveTo(128,p+Math.cos(i+seed)*12,256,p);
      }
      ctx.stroke();
    }
    return tile;
  }
}

function pinIcon(selected: boolean, privateOnly: boolean) {
  return L.divIcon({
    className:'demo-map-pin',
    html:`<svg viewBox="0 0 32 42" aria-hidden="true"><path d="M16 1C7.7 1 1 7.5 1 16c0 10.3 15 25 15 25s15-14.7 15-25C31 7.5 24.3 1 16 1Z" fill="${privateOnly?'#67866b':selected?'#efc658':'#e3b749'}" stroke="#fffaf0" stroke-width="2"/><circle cx="16" cy="15" r="5" fill="#252925"/></svg>`,
    iconSize:[30,40],iconAnchor:[15,40]
  });
}

export function StreetMapDemo() {
  const [city,setCity]=React.useState<DemoCity>('Goa');
  const cityRef=React.useRef(city);cityRef.current=city;
  const [category,setCategory]=React.useState<DemoCategory|'All categories'>('All categories');
  const [selected,setSelected]=React.useState<Location|null>(demoLocations[0]);
  const [privateNotes,setPrivateNotes]=React.useState<PrivateNote[]>(loadPrivateNotes);
  const [formOpen,setFormOpen]=React.useState(false);
  const [title,setTitle]=React.useState('');
  const [description,setDescription]=React.useState('');
  const [noteCategory,setNoteCategory]=React.useState<DemoCategory>('Local Knowledge');
  const [deleteId,setDeleteId]=React.useState<string|null>(null);
  const [message,setMessage]=React.useState('');
  const [error,setError]=React.useState('');
  const [tileStatus,setTileStatus]=React.useState<'loading'|'ready'|'unavailable'>('loading');
  const mapElement=React.useRef<HTMLDivElement>(null);
  const mapRef=React.useRef<L.Map|null>(null);
  const markersRef=React.useRef<L.LayerGroup|null>(null);
  const tilesRef=React.useRef<L.TileLayer|null>(null);
  const formTitleRef=React.useRef<HTMLInputElement>(null);

  React.useEffect(()=>{
    if(!mapElement.current)return;
    const map=L.map(mapElement.current,{scrollWheelZoom:false,zoomControl:true,zoomSnap:.25,zoomDelta:.5})
      .setView(cityCentres.Goa.slice(0,2) as [number,number],cityCentres.Goa[2]);
    mapRef.current=map;
    new SchematicLayer({maxZoom:19}).addTo(map);
    const tiles=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{
      maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    });
    let loaded=0,failed=0;
    tiles.on('loading',()=>{loaded=0;failed=0;setTileStatus('loading');});
    tiles.on('tileload',()=>{loaded++;setTileStatus('ready');});
    tiles.on('tileerror',()=>{failed++;});
    tiles.on('load',()=>setTileStatus(loaded?'ready':failed?'unavailable':'loading'));
    tiles.addTo(map);tilesRef.current=tiles;
    markersRef.current=L.layerGroup().addTo(map);
    map.on('click',(event:L.LeafletMouseEvent)=>{
      setSelected(pointLocation(cityRef.current,event.latlng.lat,event.latlng.lng));
      setFormOpen(false);setDeleteId(null);setError('');setMessage('');
    });
    const resize=new ResizeObserver(()=>map.invalidateSize());resize.observe(mapElement.current);
    return ()=>{resize.disconnect();map.remove();mapRef.current=null;markersRef.current=null;tilesRef.current=null;};
  },[]);

  React.useEffect(()=>{
    const [lat,lng,zoom]=cityCentres[city];
    const map=mapRef.current;if(!map)return;
    const points=demoLocations.filter(location=>location.city===city).map(location=>[location.lat,location.lng] as [number,number]);
    if(points.length>1)map.fitBounds(L.latLngBounds(points),{padding:[38,52],maxZoom:zoom,animate:false});
    else map.setView([lat,lng],zoom);
  },[city]);
  React.useEffect(()=>{if(formOpen)formTitleRef.current?.focus();},[formOpen]);

  const locations=React.useMemo(()=>{
    const found=new Map<string,Location>();
    demoLocations.filter(l=>l.city===city).forEach(l=>found.set(l.id,l));
    privateNotes.filter(n=>n.location.city===city).forEach(n=>found.set(n.location.id,n.location));
    return [...found.values()];
  },[city,privateNotes]);
  const visibleLocations=React.useMemo(()=>locations.filter(location=>{
    if(category==='All categories')return true;
    return demoLocations.find(l=>l.id===location.id)?.notes.some(n=>n.category===category) ||
      privateNotes.some(n=>n.location.id===location.id&&n.category===category);
  }),[locations,category,privateNotes]);

  React.useEffect(()=>{
    const group=markersRef.current;if(!group)return;
    group.clearLayers();
    const points=[...visibleLocations];
    if(selected&&!locations.some(l=>l.id===selected.id))points.push(selected);
    points.forEach(location=>{
      const isPrivate=!demoLocations.some(l=>l.id===location.id);
      L.marker([location.lat,location.lng],{
        icon:pinIcon(selected?.id===location.id,isPrivate),title:location.name,
        alt:location.name,keyboard:true
      }).on('click',()=>{
        setSelected(location);setFormOpen(false);setDeleteId(null);setMessage('');setError('');
      }).addTo(group);
    });
  },[visibleLocations,locations,selected]);

  const changeCity=(next:DemoCity)=>{
    setCity(next);setCategory('All categories');setSelected(demoLocations.find(l=>l.city===next)||null);
    setFormOpen(false);setDeleteId(null);setMessage('');setError('');
  };
  const changeCategory=(next:DemoCategory|'All categories')=>{
    setCategory(next);setFormOpen(false);setDeleteId(null);setMessage('');setError('');
    const match=locations.find(l=>next==='All categories' ||
      demoLocations.find(d=>d.id===l.id)?.notes.some(n=>n.category===next) ||
      privateNotes.some(n=>n.location.id===l.id&&n.category===next));
    setSelected(match||null);
  };
  const persist=(next:PrivateNote[])=>{
    try {localStorage.setItem(storageKey,JSON.stringify(next));setPrivateNotes(next);return true;}
    catch {setError('Browser storage is unavailable or full. Your changes could not be saved.');return false;}
  };
  const saveNote=(event:React.FormEvent)=>{
    event.preventDefault();setError('');setMessage('');
    if(!selected||!title.trim()||!description.trim()){setError('Add a title and description before saving.');return;}
    const id=globalThis.crypto?.randomUUID?.()||`note-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const note:PrivateNote={id,title:title.trim(),description:description.trim(),category:noteCategory,location:selected};
    if(!persist([...privateNotes,note]))return;
    setTitle('');setDescription('');setFormOpen(false);setCategory('All categories');
    setMessage('Private note saved on this device.');
  };
  const deleteNote=(id:string)=>{
    setError('');setMessage('');
    if(persist(privateNotes.filter(n=>n.id!==id))){setDeleteId(null);setMessage('Private note deleted from this device.');}
  };
  const selectedDemo=demoLocations.find(l=>l.id===selected?.id);
  const publicNotes=(selectedDemo?.notes||[]).filter(n=>category==='All categories'||n.category===category);
  const guestNotes=privateNotes.filter(n=>n.location.id===selected?.id&&(category==='All categories'||n.category===category));
  const cityPrivateNotes=privateNotes.filter(note=>note.location.city===city);
  const resetForm=()=>{setFormOpen(false);setError('');setTitle('');setDescription('');};

  return <>
    <figure className="product-composition streetmap-demo">
      <div className="concept-window demo-window">
        <div className="concept-chrome"><span><i/><i/><i/></span><div>StreetMap · interactive preview</div><b aria-hidden="true">↗</b></div>
        <div className="demo-toolbar">
          <label>Area <select value={city} onChange={e=>changeCity(e.target.value as DemoCity)}>{demoCities.map(c=><option key={c}>{c}</option>)}</select></label>
          <label>Category <select value={category} onChange={e=>changeCategory(e.target.value as DemoCategory|'All categories')}>
            <option>All categories</option>{demoCategories.map(c=><option key={c}>{c}</option>)}
          </select></label>
        </div>
        <div className="demo-layout">
          <div className="demo-map-wrap">
            <div className="demo-map" ref={mapElement} aria-label={`Interactive OpenStreetMap of ${city}`} />
            {tileStatus!=='ready'&&<div className="demo-tile-status" role="status">
              {tileStatus==='loading'?'Loading map tiles…':'Map tiles unavailable · schematic view'}
              {tileStatus==='unavailable'&&<button type="button" onClick={()=>tilesRef.current?.redraw()}>Retry</button>}
            </div>}
            <div className="demo-map-hint">
              <span>Select a pin or click the map.</span>
              <button type="button" onClick={()=>{
                const center=mapRef.current?.getCenter();if(!center)return;
                setSelected(pointLocation(city,center.lat,center.lng));setFormOpen(false);setDeleteId(null);setError('');setMessage('');
              }}>Use map centre</button>
            </div>
          </div>
          <aside className="demo-panel" aria-label="Location notes">
            <div className="demo-panel-brand"><StreetMapMark /><strong>StreetMap</strong><small>Preview</small></div>
            <div className="demo-panel-content">
              <div className="demo-panel-kicker">Selected location</div>
              <h3>{selected?.name||'Choose a location'}</h3>
              {selected&&<p className="demo-coords">{selected.city} · {selected.lat.toFixed(4)}, {selected.lng.toFixed(4)}</p>}
              {message&&<div className="demo-success" role="status">{message}</div>}
              {error&&<div className="demo-error" role="alert">{error}</div>}
              {formOpen&&selected ? <form className="demo-form" onSubmit={saveNote}>
                <h4>Add a private note</h4><p>{privacyMessage}</p>
                <label>Note title<input ref={formTitleRef} required maxLength={90} value={title} onChange={e=>setTitle(e.target.value)}/></label>
                <label>Description<textarea required maxLength={600} rows={3} value={description} onChange={e=>setDescription(e.target.value)}/></label>
                <label>Category<select value={noteCategory} onChange={e=>setNoteCategory(e.target.value as DemoCategory)}>
                  {demoCategories.map(c=><option key={c}>{c}</option>)}</select></label>
                <div className="demo-form-actions"><button type="submit" className="demo-primary">Save privately</button>
                  <button type="button" onClick={resetForm}>Cancel</button></div>
              </form> : <>
                {publicNotes.map((note,i)=><details className="demo-note" key={`${selected?.id}-demo-${i}`} open={i===0}>
                  <summary><span className="note-badge">DEMO NOTE</span><strong>{note.title}</strong></summary>
                  <p>{note.description}</p><small>{note.category} · Read-only example</small>
                </details>)}
                {guestNotes.map(note=><details className="demo-note private-note" key={note.id}>
                  <summary><span className="note-badge">PRIVATE NOTE</span><strong>{note.title}</strong></summary>
                  <p>{note.description}</p><small>{note.category} · This device only</small>
                  {deleteId===note.id ? <div className="delete-confirm">
                    <span>Delete this private note?</span><button type="button" onClick={()=>deleteNote(note.id)}>Confirm delete</button>
                    <button type="button" onClick={()=>setDeleteId(null)}>Cancel</button>
                  </div> : <button type="button" className="delete-button" onClick={()=>setDeleteId(note.id)}>Delete private note</button>}
                </details>)}
                {selected&&!publicNotes.length&&!guestNotes.length&&<p className="demo-empty">No notes at this point for the current category.</p>}
                {!selected&&<p className="demo-empty">Choose a marker or a point on the map to see local examples.</p>}
                {selected&&<button className="demo-primary add-note" type="button" onClick={()=>{setFormOpen(true);setMessage('');setError('');}}>+ Add private note</button>}
                <p className="demo-privacy">{privacyMessage}</p>
                {cityPrivateNotes.length>0&&<details className="private-note-index">
                  <summary>My private notes in {city} ({cityPrivateNotes.length})</summary>
                  {cityPrivateNotes.map(note=><button type="button" key={note.id} onClick={()=>{
                    setSelected(note.location);setCategory('All categories');setFormOpen(false);
                    setDeleteId(null);setMessage('');setError('');
                    mapRef.current?.setView([note.location.lat,note.location.lng],14);
                  }}>{note.title} <span>· View pin</span></button>)}
                </details>}
              </>}
            </div>
          </aside>
        </div>
      </div>
      <figcaption>Interactive preview · Demo notes are fictional and read-only. Private notes stay in this browser.</figcaption>
    </figure>
    <div className="demo-install">
      <div><h3>Ready to explore with the real StreetMap extension?</h3>
        <p>Bring community knowledge alongside the map you already use. The real extension works directly on Google Maps.</p></div>
      <ExtensionLink label="Get StreetMap for Chrome" />
    </div>
  </>;
}
