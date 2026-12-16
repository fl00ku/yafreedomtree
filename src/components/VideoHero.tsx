import { useState } from 'react';
import type { PublicStorefrontData } from '../types/store.ts';

interface VideoHeroProps {
  hero: PublicStorefrontData['hero'];
}

export function VideoHero({ hero }: VideoHeroProps) {
  const [videoFailed, setVideoFailed] = useState(false);

  if (!hero.enabled) {
    return null;
  }

  return (
    <section
      aria-label="Editorial archive film"
      className="relative w-full h-[200px] sm:h-[260px] md:h-[310px] lg:h-[360px] overflow-hidden bg-[#0a0a0a]"
    >
      {hero.videoUrl && !videoFailed ? (
        <video
          key={hero.videoUrl}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          onError={() => setVideoFailed(true)}
          className="w-full h-full object-cover object-center block"
        >
          <source src={hero.videoUrl} />
        </video>
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-[#0d0d0d] text-white/80">
          <span className="font-script text-4xl sm:text-5xl tracking-wide">
            {hero.fallbackLabel}
          </span>
        </div>
      )}
    </section>
  );
}
