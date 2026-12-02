import { useEffect, useRef, useState } from 'react';
import { cdn, videoPoster, DEFAULT_VIDEO } from '../lib/media.js';
import { useLang } from '../lib/i18n.jsx';
import Icon from './Icon.jsx';

function useMedia(query) {
  const get = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false);
  const [match, setMatch] = useState(get);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, [query]);
  return match;
}

/**
 * Vidéo d'arrière-plan adaptée à chaque écran :
 * - écran vertical (téléphone) : la vidéo verticale couvre tout l'écran ;
 * - écran horizontal : version paysage si elle existe, sinon la vidéo verticale
 *   entière au centre sur un fond flouté généré à partir de la même vidéo.
 * Pas de lecture automatique si l'utilisateur a demandé moins d'animations
 * ou le mode économie de données.
 */
export default function HeroVideo({ hero = {} }) {
  const { lang } = useLang();
  const landscape = useMedia('(min-aspect-ratio: 1/1)');
  const reduce = useMedia('(prefers-reduced-motion: reduce)');
  const saveData = typeof navigator !== 'undefined' && navigator.connection?.saveData;
  const [paused, setPaused] = useState(reduce || saveData);
  const main = useRef(null);
  const blur = useRef(null);

  const portraitSrc = hero.videoPortrait?.url || DEFAULT_VIDEO.portrait;
  const isDefault = portraitSrc === DEFAULT_VIDEO.portrait;
  const landscapeSrc = hero.videoLandscape?.url || (isDefault ? DEFAULT_VIDEO.landscape : '');

  const mode = !landscape ? 'portrait' : landscapeSrc ? 'landscape' : 'framed';
  const src = mode === 'landscape' ? landscapeSrc : portraitSrc;
  const poster =
    mode === 'landscape'
      ? landscapeSrc === DEFAULT_VIDEO.landscape
        ? DEFAULT_VIDEO.posterLandscape
        : videoPoster(landscapeSrc) || hero.poster?.url
      : hero.poster?.url || videoPoster(portraitSrc) || DEFAULT_VIDEO.posterPortrait;

  useEffect(() => {
    setPaused(reduce || saveData);
  }, [reduce, saveData]);

  useEffect(() => {
    const vids = [main.current, blur.current].filter(Boolean);
    vids.forEach((v) => {
      v.muted = true;
      if (paused) v.pause();
      else v.play().catch(() => setPaused(true));
    });
  }, [paused, src, mode]);

  // Garde les deux couches synchronisées en mode « cadré »
  useEffect(() => {
    if (mode !== 'framed') return undefined;
    const m = main.current;
    const b = blur.current;
    if (!m || !b) return undefined;
    const sync = () => {
      if (Math.abs(b.currentTime - m.currentTime) > 0.3) b.currentTime = m.currentTime;
    };
    m.addEventListener('timeupdate', sync);
    return () => m.removeEventListener('timeupdate', sync);
  }, [mode]);

  const opacity = typeof hero.overlayOpacity === 'number' ? hero.overlayOpacity : 0.55;
  const common = { muted: true, playsInline: true, loop: true, preload: 'metadata', 'aria-hidden': true, tabIndex: -1 };

  return (
    <div className={`hero-media hero-media--${mode}`}>
      {mode === 'framed' && (
        <video ref={blur} className="hero-media__blur" src={cdn(src, { video: true })} poster={poster} autoPlay={!paused} {...common} />
      )}
      <video
        key={`${mode}-${src}`}
        ref={main}
        className="hero-media__video"
        src={cdn(src, { video: true })}
        poster={poster}
        autoPlay={!paused}
        {...common}
      />
      <div className="hero-media__shade" style={{ '--shade': opacity }} />
      <div className="hero-media__grain" />
      <button
        type="button"
        className="hero-media__toggle"
        onClick={() => setPaused((p) => !p)}
        aria-label={paused ? (lang === 'en' ? 'Play the video' : 'Lire la vidéo') : lang === 'en' ? 'Pause the video' : 'Mettre la vidéo en pause'}
      >
        <Icon name={paused ? 'play' : 'pause'} size={16} />
      </button>
    </div>
  );
}
