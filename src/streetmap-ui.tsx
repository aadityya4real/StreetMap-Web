import React from 'react';
import { Link } from 'react-router-dom';

export function StreetMapMark({className=''}:{className?:string}) {
  return <svg className={`streetmap-mark ${className}`} viewBox="0 0 32 42" aria-hidden="true">
    <path className="mark-pin" d="M16 1C7.7 1 1.5 7.5 1.5 16c0 9.8 14.5 25 14.5 25S30.5 25.8 30.5 16C30.5 7.5 24.3 1 16 1Z"/>
    <circle className="mark-hole" cx="16" cy="15.5" r="5.5"/>
  </svg>;
}

export function Brand() {
  return <Link to="/" className="streetmap-brand" aria-label="StreetMap home">
    <StreetMapMark />
    StreetMap
  </Link>;
}

export function ExtensionLink({className = 'pill dark', label = 'Get the Extension'}: {className?: string; label?: string}) {
  const url = import.meta.env.VITE_STREETMAP_EXTENSION_URL;
  const content = <>{label} <span aria-hidden="true">↗</span></>;
  return url ? <a className={className} href={url}>{content}</a> :
    <Link className={className} to="/#get-extension">{content}</Link>;
}

export function Reveal({children}: {children: React.ReactNode}) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const node = ref.current;
    if (!node || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { node.classList.add('revealed'); observer.disconnect(); }
    }, {threshold: .08});
    node.classList.add('reveal-ready'); observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} className="reveal">{children}</div>;
}

export function ScrollLines({lines,initialReveal=false}: {lines: string[]; initialReveal?:boolean}) {
  const ref=React.useRef<HTMLHeadingElement>(null);
  React.useEffect(() => {
    const node=ref.current;
    if(!node || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rows=Array.from(node.querySelectorAll<HTMLElement>('.scroll-line'));
    let frame=0,introTimer=0;
    const update=() => {
      frame=0;
      const height=window.innerHeight;
      const top=node.getBoundingClientRect().top;
      const progress=Math.max(0,Math.min(1,(height*.90-top)/(height*.42)));
      rows.forEach((row,index) => {
        const part=Math.max(0,Math.min(1,progress*rows.length-index));
        const eased=part*part*(3-2*part);
        row.style.setProperty('--line-progress',String(eased));
      });
    };
    const schedule=() => {if(!frame) frame=requestAnimationFrame(update);};
    node.classList.add('lines-ready');
    update();
    if(initialReveal && node.getBoundingClientRect().top<window.innerHeight*.5 && window.scrollY<10){
      node.classList.add('lines-intro');
      introTimer=window.setTimeout(()=>node.classList.remove('lines-intro'),1200);
    }
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule);
    return () => {
      window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);
      if(frame)cancelAnimationFrame(frame);
      if(introTimer)window.clearTimeout(introTimer);
      node.classList.remove('lines-ready','lines-intro');
      rows.forEach(row=>row.style.removeProperty('--line-progress'));
    };
  }, [initialReveal]);
  return <h2 ref={ref} className="scroll-lines" aria-label={lines.join(' ')}>
    {lines.map((line,index) => <span className="scroll-line" aria-hidden="true" key={index}>{line}</span>)}
  </h2>;
}

export function ScrollParagraph({text,as:Tag='p',className=''}: {text: string; as?:'p'|'h2'; className?:string}) {
  const ref=React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    const node=ref.current;
    if(!node || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const words=Array.from(node.querySelectorAll<HTMLElement>('.scroll-paragraph-word'));
    if(!('IntersectionObserver' in window)) return;
    const measure=()=>{
      const tops=Array.from(new Set(words.map(word=>word.offsetTop))).sort((a,b)=>a-b);
      words.forEach(word=>{
        word.style.setProperty('--line-delay',`${200+tops.indexOf(word.offsetTop)*180}ms`);
      });
    };
    node.classList.add('lines-ready');measure();
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting && entry.intersectionRatio>=.65) node.classList.add('lines-playing');
      else if(!entry.isIntersecting) node.classList.remove('lines-playing');
    },{threshold:[0,.65],rootMargin:'0px 0px -15% 0px'});
    observer.observe(node);
    const resize=new ResizeObserver(measure);resize.observe(node);
    return ()=>{
      observer.disconnect();resize.disconnect();
      node.classList.remove('lines-ready','lines-playing');words.forEach(word=>word.style.removeProperty('--line-delay'));
    };
  },[text]);
  return <Tag ref={node=>{ref.current=node;}} className={`scroll-paragraph ${className}`}><span className="sr-only">{text}</span>
    <span aria-hidden="true">{text.split(/\s+/).map((word,index)=><React.Fragment key={index}>
      {index>0?' ':null}<span className="scroll-paragraph-word">{word}</span>
    </React.Fragment>)}</span>
  </Tag>;
}

export function StaggerSteps({children}: {children:React.ReactNode}) {
  const ref=React.useRef<HTMLDivElement>(null);
  React.useEffect(()=>{
    const group=ref.current;
    if(!group || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let nextStart=0;
    const observer=new IntersectionObserver(entries=>{
      entries.sort((a,b)=>a.boundingClientRect.left-b.boundingClientRect.left || a.boundingClientRect.top-b.boundingClientRect.top);
      entries.forEach(entry=>{
        const step=entry.target as HTMLElement;
        if(entry.isIntersecting){
          const now=performance.now(),start=Math.max(now,nextStart);
          step.style.setProperty('--step-delay',`${start-now}ms`);
          step.classList.add('step-playing');nextStart=start+650;
        }else step.classList.remove('step-playing');
      });
    },{threshold:.3,rootMargin:'0px 0px -8% 0px'});
    group.classList.add('steps-ready');
    Array.from(group.children).forEach(step=>observer.observe(step));
    return ()=>{observer.disconnect();group.classList.remove('steps-ready');
      Array.from(group.children).forEach(step=>{step.classList.remove('step-playing');(step as HTMLElement).style.removeProperty('--step-delay');});};
  },[]);
  return <div className="steps" ref={ref}>{children}</div>;
}

export function TypeParagraph({text}: {text:string}) {
  const ref=React.useRef<HTMLParagraphElement>(null);
  React.useEffect(()=>{
    const node=ref.current;
    if(!node || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const output=node.querySelector<HTMLElement>('.typing-output');
    if(!output)return;
    let frame=0;
    const stop=()=>{if(frame)cancelAnimationFrame(frame);frame=0;};
    const observer=new IntersectionObserver(([entry])=>{
      stop();
      if(!entry.isIntersecting){output.textContent='';return;}
      if(entry.intersectionRatio<.6)return;
      const start=performance.now()+180;
      const tick=(time:number)=>{
        const count=Math.max(0,Math.min(text.length,Math.floor((time-start)/18)));
        output.textContent=text.slice(0,count);
        if(count<text.length)frame=requestAnimationFrame(tick);else frame=0;
      };
      frame=requestAnimationFrame(tick);
    },{threshold:[0,.6],rootMargin:'0px 0px -8% 0px'});
    node.classList.add('typing-ready');observer.observe(node);
    return ()=>{stop();observer.disconnect();node.classList.remove('typing-ready');output.textContent='';};
  },[text]);
  return <p ref={ref} className="typing-paragraph"><span className="sr-only">{text}</span>
    <span className="typing-reserve" aria-hidden="true">{text}</span>
    <span className="typing-output" aria-hidden="true" />
  </p>;
}

export function ScrollWrappedHeading({text,suffix,as:Tag='h2'}: {text:string;suffix?:React.ReactNode;as?:'h2'|'h3'}) {
  const ref=React.useRef<HTMLHeadingElement>(null);
  React.useEffect(()=>{
    const node=ref.current;
    if(!node || matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const words=Array.from(node.querySelectorAll<HTMLElement>('.wrapped-heading-word'));
    let rows:HTMLElement[][]=[],frame=0;
    const update=()=>{
      frame=0;
      const top=node.getBoundingClientRect().top,height=window.innerHeight;
      rows.forEach((row,index)=>{
        const part=Math.max(0,Math.min(1,((height*.90-top)/height-index*.13)/.17));
        const value=String(part*part*(3-2*part));
        row.forEach(word=>word.style.setProperty('--line-progress',value));
      });
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};
    const measure=()=>{
      const groups=new Map<number,HTMLElement[]>();
      words.forEach(word=>{const row=groups.get(word.offsetTop)??[];row.push(word);groups.set(word.offsetTop,row);});
      rows=Array.from(groups.values());schedule();
    };
    node.classList.add('wrapped-ready');measure();
    const observer=new ResizeObserver(measure);observer.observe(node);
    window.addEventListener('scroll',schedule,{passive:true});
    return ()=>{observer.disconnect();window.removeEventListener('scroll',schedule);if(frame)cancelAnimationFrame(frame);
      node.classList.remove('wrapped-ready');words.forEach(word=>word.style.removeProperty('--line-progress'));};
  },[text]);
  return <Tag ref={ref} className="wrapped-heading"><span className="sr-only">{text}</span>
    <span aria-hidden="true">{text.split(/\s+/).map((word,index)=><React.Fragment key={index}>
      {index>0?' ':null}<span className="wrapped-heading-word">{word}{index===text.split(/\s+/).length-1?suffix:null}</span>
    </React.Fragment>)}</span>
  </Tag>;
}

export function PanelText({text}: {text:string}) {
  return <span className="panel-type-text" data-panel-text={text}>
    <span className="sr-only">{text}</span><span className="panel-type-reserve" aria-hidden="true">{text}</span>
    <span className="panel-type-output" aria-hidden="true" />
  </span>;
}

export function TypingPanel({children}: {children:React.ReactNode}) {
  const ref=React.useRef<HTMLDivElement>(null);
  React.useEffect(()=>{
    const panel=ref.current;
    if(!panel || matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const fields=Array.from(panel.querySelectorAll<HTMLElement>('[data-panel-text]'));
    const outputs=fields.map(field=>field.querySelector<HTMLElement>('.panel-type-output')!);
    const texts=fields.map(field=>field.dataset.panelText??'');
    let frame=0,scrollFrame=0,playing=false,start=0;
    const stop=()=>{if(frame)cancelAnimationFrame(frame);frame=0;playing=false;};
    const tick=(time:number)=>{
      let remaining=Math.max(0,Math.floor((time-start)/10));
      let complete=true;
      texts.forEach((text,index)=>{
        const count=Math.min(text.length,remaining);
        const next=text.slice(0,count);
        if(outputs[index].textContent!==next)outputs[index].textContent=next;
        remaining=Math.max(0,remaining-text.length-12);
        if(count<text.length)complete=false;
      });
      if(!complete)frame=requestAnimationFrame(tick);
      else {frame=0;panel.classList.add('panel-typing-done');}
    };
    const update=()=>{
      scrollFrame=0;
      const top=panel.getBoundingClientRect().top;
      const progress=Math.max(0,Math.min(1,(window.innerHeight*.95-top)/(window.innerHeight*.45)));
      panel.style.setProperty('--panel-progress',String(progress));
      if(progress>=1 && !playing){
        playing=true;panel.classList.add('panel-visible');start=performance.now()+250;
        frame=requestAnimationFrame(tick);
      }else if(progress<1 && playing){
        stop();panel.classList.remove('panel-visible','panel-typing-done');outputs.forEach(output=>output.textContent='');
      }
    };
    const schedule=()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(update);};
    panel.classList.add('panel-typing-ready');update();
    window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
    return ()=>{stop();if(scrollFrame)cancelAnimationFrame(scrollFrame);
      window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);
      panel.style.removeProperty('--panel-progress');panel.classList.remove('panel-typing-ready','panel-visible','panel-typing-done');
      outputs.forEach(output=>output.textContent='');};
  },[]);
  return <div ref={ref} className="about-panel">{children}</div>;
}

export function Eyebrow({children}: {children: React.ReactNode}) {
  return <div className="editorial-kicker"><i aria-hidden="true"/>{children}</div>;
}

export function CallToAction({title, text}: {title: string; text: string}) {
  return <section className="final-cta"><div className="wrap">
    <Eyebrow>StreetMap for Chrome</Eyebrow><ScrollWrappedHeading text={title} /><ScrollParagraph text={text} />
    <ExtensionLink label="Get StreetMap" />
  </div></section>;
}

const mapRoads = [
  'M-30 112 Q180 145 340 111 T790 87', 'M-10 238 Q155 201 320 226 T800 194',
  'M-20 350 Q140 313 320 340 T800 295', 'M-20 460 Q150 420 340 435 T800 405',
  'M93 -20 Q114 120 90 245 T112 500', 'M218 -20 Q200 100 225 230 T204 500',
  'M354 -20 Q315 120 359 235 T340 500', 'M489 -20 Q465 140 497 270 T485 500',
  'M628 -20 Q590 110 635 235 T625 500', 'M750 -20 Q725 110 750 240 T735 500',
  'M-10 410 L280 163 L515 -20', 'M385 500 L535 355 L800 255'
];

// A labelled concept composition. It is intentionally distinct from a product screenshot.
export function ProductComposition({mode = 'overview'}: {mode?: 'overview'|'context'|'notes'|'contribute'|'search'|'expand'|'signin'}) {
  const content = {
    overview: ['Community notes', 'A useful local tip', 'A note shared about this area.'],
    context: ['Location context', 'Current map area', 'Context follows the place open in Google Maps.'],
    notes: ['Nearby notes', 'A local observation', 'Community information for the area you are exploring.'],
    contribute: ['Contribution', 'Share a local detail', 'Add useful information for other explorers.'],
    search: ['Note search', 'Search community notes', 'Find a relevant note by its content.'],
    expand: ['Note details', 'A useful local tip', 'Open a note to read the full information.'],
    signin: ['Google sign-in', 'Account access', 'Sign-in and contribution flow, subject to source verification.']
  }[mode];
  return <figure className="product-composition">
    <div className="concept-window">
      <div className="concept-chrome"><span><i/><i/><i/></span><div>Google Maps · location context</div><b>↗</b></div>
      <div className="concept-map">
        <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="800" height="500" fill="#e2dfd3"/>
          <path d="M0 55L126 72 145 162 40 179 0 152Z M482 293L594 265 626 379 523 410Z M250 10L325 0 307 89 242 101Z" fill="#b9c4a7"/>
          <path d="M-40 435 Q200 350 290 500 L-40 530Z" fill="#aac1c1"/>
          {mapRoads.map((d,i)=><path key={i} d={d} fill="none" stroke="#d1c9b6" strokeWidth={i>9?19:13} strokeLinejoin="round"/>)}
          {mapRoads.map((d,i)=><path key={i} d={d} fill="none" stroke={i>9?'#f5e6c7':'#f7f4eb'} strokeWidth={i>9?15:9} strokeLinejoin="round"/>)}
          <g fill="#65695d" fontSize="12" fontFamily="Arial"><text x="54" y="111">Park</text><text x="245" y="255">Neighbourhood</text><text x="510" y="350">Green space</text></g>
          <g transform="translate(292 160)"><path d="M0 0C-20 0-24 16-18 29L0 51 18 29C24 16 20 0 0 0" fill="#efc658"/><circle cx="0" cy="19" r="7" fill="#252925"/></g>
        </svg>
        <div className="concept-panel">
          <div className="concept-panel-head"><StreetMapMark /><strong>StreetMap</strong><span>•••</span></div>
          <div className="concept-panel-body"><small>{content[0]}</small>
            {mode==='search' && <div className="concept-field">⌕ &nbsp; Search notes</div>}
            {mode==='contribute' && <div className="concept-field concept-field-tall">Local detail</div>}
            <h3>{content[1]}</h3><p>{content[2]}</p>
            {mode==='expand' && <div className="concept-detail">Note details &nbsp; ↓</div>}
            {mode==='notes' && <div className="concept-detail">Another community note</div>}
          </div>
        </div>
      </div>
    </div>
    <figcaption>Illustrative product composition · not an extension screenshot</figcaption>
  </figure>;
}

export function Photo({name, alt, className = ''}: {name: string; alt: string; className?: string}) {
  return <div className={`editorial-photo ${className}`}><img src={`/streetmap-assets/streetmap-${name}.jpg`} alt={alt} loading="lazy" /></div>;
}
