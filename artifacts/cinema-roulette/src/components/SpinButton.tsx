import { useEffect, useMemo, useRef, useState } from 'react';
import { Film, Shuffle } from 'lucide-react';
import type { CinemaMovie } from '@/lib/types';

interface SpinButtonProps {
  onClick: () => void;
  isSpinning: boolean;
  disabled?: boolean;
  hasResult: boolean;
  movies: CinemaMovie[];
}

interface PosterRing {
  movies: CinemaMovie[];
  radius: number;
  posterSize: number;
}

interface PosterRingProps {
  ring: PosterRing;
  index: number;
  isSpinning: boolean;
}

function getRingCapacity(radius: number, posterSize: number, gap: number, movieCount: number) {
  const posterCornerRadius = Math.hypot(posterSize * 0.75, posterSize * 0.5);
  const requiredSpacing = posterCornerRadius * 2 + gap;
  let capacity = 1;

  for (let count = 2; count <= movieCount; count += 1) {
    const chord = 2 * radius * Math.sin(Math.PI / count);
    if (chord < requiredSpacing) break;
    capacity = count;
  }

  return capacity;
}

function buildPosterRings(movies: CinemaMovie[], containerWidth: number): PosterRing[] {
  if (movies.length === 0 || containerWidth <= 0) return [];

  const gap = Math.max(7, containerWidth * 0.016);
  const buttonRadius = containerWidth * 0.13;
  const maxPosterSize = Math.min(96, containerWidth * 0.2);

  for (let posterSize = maxPosterSize; posterSize >= 14; posterSize -= 1) {
    const posterCornerRadius = Math.hypot(posterSize * 0.75, posterSize * 0.5);
    const minRadius = buttonRadius + posterCornerRadius + gap;
    const maxRadius = containerWidth / 2 - posterCornerRadius - gap;
    if (minRadius > maxRadius) continue;

    const minRingSpacing = posterCornerRadius * 2 + gap;
    const maxRings = Math.min(
      movies.length,
      Math.floor((maxRadius - minRadius) / minRingSpacing) + 1,
    );

    for (let ringCount = 1; ringCount <= maxRings; ringCount += 1) {
      let radii: number[];
      if (ringCount === 1) {
        const packedRadius =
          movies.length === 1
            ? minRadius
            : (posterCornerRadius * 2 + gap) / (2 * Math.sin(Math.PI / movies.length));
        const radius = Math.max(minRadius, packedRadius);
        if (radius > maxRadius) continue;
        radii = [radius];
      } else {
        radii = Array.from(
          { length: ringCount },
          (_, index) => minRadius + ((maxRadius - minRadius) * index) / (ringCount - 1),
        );
      }
      const capacities = radii.map((radius) =>
        getRingCapacity(radius, posterSize, gap, movies.length),
      );
      if (capacities.reduce((total, capacity) => total + capacity, 0) < movies.length) continue;

      const ringMovies = radii.map(() => [] as CinemaMovie[]);
      let movieIndex = 0;
      while (movieIndex < movies.length) {
        for (let ringIndex = 0; ringIndex < ringMovies.length; ringIndex += 1) {
          if (ringMovies[ringIndex].length >= capacities[ringIndex]) continue;
          ringMovies[ringIndex].push(movies[movieIndex]);
          movieIndex += 1;
          if (movieIndex >= movies.length) break;
        }
      }

      return radii.map((radius, index) => ({
        movies: ringMovies[index],
        radius,
        posterSize,
      }));
    }
  }

  return [];
}

function Poster({
  movie,
  posterSize,
  style,
}: {
  movie: CinemaMovie;
  posterSize: number;
  style: React.CSSProperties;
}) {
  const [imageError, setImageError] = useState(false);

  return (
    <li
      className="absolute aspect-[2/3] overflow-hidden rounded-md"
      style={{
        ...style,
        width: posterSize,
        border: '1px solid rgba(255,234,0,0.35)',
        background: '#171717',
        boxShadow: '0 5px 18px rgba(0,0,0,0.65)',
      }}
      title={movie.title}
      data-testid={`orbit-poster-${movie.id}`}
    >
      {movie.posterUrl && !imageError ? (
        <img
          src={movie.posterUrl}
          alt={`${movie.title} poster`}
          className="h-full w-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <div
          className="flex h-full flex-col items-center justify-center gap-1 px-1 text-center"
          role="img"
          aria-label={`${movie.title} poster`}
        >
          <Film size={Math.max(12, posterSize * 0.3)} style={{ color: '#FFEA00' }} />
          <span className="line-clamp-3 text-[8px] leading-tight" style={{ color: '#ddd' }}>
            {movie.title}
          </span>
        </div>
      )}
    </li>
  );
}

function PosterRing({ ring, index, isSpinning }: PosterRingProps) {
  const ringRef = useRef<HTMLDivElement>(null);
  const ringWidth = ring.radius * 2;
  const regularDuration = 52 + index * 9;
  const spinDuration = 1.2 + index * 0.18;

  useEffect(() => {
    const animation = ringRef.current?.getAnimations()[0];
    animation?.updatePlaybackRate(isSpinning ? regularDuration / spinDuration : 1);
  }, [isSpinning, regularDuration, spinDuration]);

  return (
    <div
      ref={ringRef}
      className={`movie-poster-ring pointer-events-none absolute left-1/2 top-1/2 ${
        index % 2 === 1 ? 'movie-poster-ring-reverse' : ''
      }`}
      style={{
        width: ringWidth,
        aspectRatio: '1',
        animationDuration: `${regularDuration}s`,
      }}
    >
      <ul
        className={`movie-poster-ring-cards ${isSpinning ? 'is-pulled' : ''}`}
        aria-label={`Eligible movie posters, ring ${index + 1}`}
      >
        {ring.movies.map((movie, movieIndex) => {
          const angle = -90 + (360 * movieIndex) / ring.movies.length;
          const radians = (angle * Math.PI) / 180;

          return (
            <Poster
              key={movie.id}
              movie={movie}
              posterSize={ring.posterSize}
              style={{
                left: `${50 + Math.cos(radians) * 50}%`,
                top: `${50 + Math.sin(radians) * 50}%`,
                transform: `translate(-50%, -50%) rotate(${angle + 90}deg)`,
              }}
            />
          );
        })}
      </ul>
    </div>
  );
}

export function SpinButton({ onClick, isSpinning, disabled, hasResult, movies }: SpinButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const orbitRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(500);
  const movieRings = useMemo(
    () => buildPosterRings(movies, containerWidth),
    [movies, containerWidth],
  );

  useEffect(() => {
    const element = orbitRef.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      const width = Math.round(entry.contentRect.width);
      setContainerWidth((currentWidth) => (currentWidth === width ? currentWidth : width));
    });
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (isSpinning && btnRef.current) {
      btnRef.current.blur();
    }
  }, [isSpinning]);

  return (
    <div
      ref={orbitRef}
      className="relative mx-auto aspect-square w-full max-w-[500px]"
      data-testid="movie-randomizer"
    >
      <div
        aria-hidden="true"
        className="absolute inset-[8%] rounded-full"
        style={{
          border: '1px solid rgba(255,234,0,0.08)',
          background: 'radial-gradient(circle, rgba(255,234,0,0.035), transparent 68%)',
        }}
      />
      {movieRings.map((ring, index) => (
        <PosterRing
          key={ring.movies[0]?.id ?? index}
          ring={ring}
          index={index}
          isSpinning={isSpinning}
        />
      ))}

      <button
        ref={btnRef}
        onClick={onClick}
        disabled={disabled || isSpinning}
        data-testid="button-spin"
        aria-label={isSpinning ? 'Choosing a movie' : hasResult ? 'Spin again' : 'Spin the reel'}
        className="group absolute left-1/2 top-1/2 z-10 flex aspect-square w-[26%] max-w-[136px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-1.5 rounded-full transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFEA00]"
        style={{
          background: disabled ? '#171717' : '#FFEA00',
          border: disabled ? '1px solid #2a2a2a' : '1px solid #fff36a',
          color: disabled ? '#555' : '#000',
          cursor: disabled || isSpinning ? 'not-allowed' : 'pointer',
          boxShadow: disabled ? 'none' : '0 0 42px -8px rgba(255,234,0,0.65), 0 12px 30px rgba(0,0,0,0.75)',
          opacity: isSpinning ? 0.85 : 1,
        }}
      >
        <Shuffle
          size={22}
          className={`${isSpinning ? 'animate-spin movie-spin-icon' : 'transition-transform group-hover:rotate-12'}`}
          style={{ transition: 'transform 0.3s ease' }}
        />
        <span className="max-w-[85%] text-center text-xs font-bold leading-tight tracking-wide sm:text-sm">
          {isSpinning ? 'Choosing…' : hasResult ? 'Spin Again' : 'Spin the Reel'}
        </span>
      </button>
    </div>
  );
}
