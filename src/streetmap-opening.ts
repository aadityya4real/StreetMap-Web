import React from 'react';
import './streetmap-opening.css';

// Animate the real heading so its final position is exactly the layout position.
export function useStreetMapOpening(heroRef: React.RefObject<HTMLElement | null>) {
  React.useLayoutEffect(() => {
    const hero = heroRef.current;
    const heading = hero?.querySelector<HTMLElement>('.hero-content h1');
    const content = heading?.parentElement;
    const header = document.querySelector<HTMLElement>('.streetmap-header');
    if (!hero || !heading || !content || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.location.hash && !['#explore', '#home'].includes(window.location.hash)) return;

    const box = heading.getBoundingClientRect();
    const heroBox = hero.getBoundingClientRect();
    const dx = window.innerWidth / 2 - (box.left + box.width / 2);
    const dy = window.innerHeight / 2 - (box.top - heroBox.top + box.height / 2);
    const backdrop = document.createElement('div');
    backdrop.className = 'streetmap-opening-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');
    hero.appendChild(backdrop);
    content.classList.add('streetmap-opening-content');
    header?.classList.add('streetmap-opening-header');

    const duration = 2200;
    const animations: Animation[] = [];
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      animations.forEach(animation => animation.cancel());
      backdrop.remove();
      content.classList.remove('streetmap-opening-content');
      header?.classList.remove('streetmap-opening-header');
      window.removeEventListener('pointerdown', finish, true);
      window.removeEventListener('keydown', finish, true);
      window.removeEventListener('wheel', finish, true);
    };
    const move = heading.animate([
      {transformOrigin: 'center center', transform: `translate(${dx}px, ${dy}px) scale(100)`},
      {transformOrigin: 'center center', transform: 'none'}
    ], {duration, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'both'});
    animations.push(move);
    animations.push(backdrop.animate(
      [{opacity: 1, offset: 0}, {opacity: 1, offset: .55}, {opacity: 0, offset: 1}],
      {duration, easing: 'ease-in-out', fill: 'both'}
    ));
    for (const element of [...content.children, header]) {
      if (!element || element === heading) continue;
      animations.push(element.animate(
        [{opacity: 0, offset: 0}, {opacity: 0, offset: .65}, {opacity: 1, offset: 1}],
        {duration, easing: 'ease-in-out', fill: 'both'}
      ));
    }
    window.addEventListener('pointerdown', finish, true);
    window.addEventListener('keydown', finish, true);
    window.addEventListener('wheel', finish, {capture: true, passive: true});
    move.finished.then(finish, () => {});
    return finish;
  }, [heroRef]);
}

