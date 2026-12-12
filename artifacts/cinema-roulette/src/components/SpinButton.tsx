import { useEffect, useRef, useState } from 'react';
import { Film, Shuffle } from 'lucide-react';
import type { CinemaMovie } from '@/lib/types';

interface SpinButtonProps {
  onClick: () => void;
  isSpinning: boolean;
  disabled?: boolean;
  hasResult: boolean;
  movies: CinemaMovie[];
}

interface PosterRingProps {
  movies: CinemaMovie[];
  index: number;
  ringCount: number;
}

function PosterRing({ movies, index, ringCount }: PosterRingProps) {
  const radius = ringCount === 1 ? 31 : 29 + (12 * index) / (ringCount - 1);

  return (
    <ul
      className={`movie-poster-ring pointer-events-none absolute left-1/2 top-1/2 m-0 list-none p-0 ${
        index % 2 === 1 ? 'movie-poster-ring-reverse' : ''
      }`}
      style={{
        width: `${radius * 2}%`,
        aspectRatio: '1',
        animationDuration: `${52 + index * 9}s`,
      }}
      aria-label={`Eligible movie posters, ring ${index + 1}`}
    >
      {movies.map((movie, movieIndex) => {
        const angle = -90 + (360 * movieIndex) / movies.length;
        const radians = (angle * Math.PI) / 180;

        return (
          <Poster
            key={movie.id}
            movie={movie}
            style={{
              left: `${50 + Math.cos(radians) * 50}%`,
              top: `${50 + Math.sin(radians) * 50}%`,
              transform: `translate(-50%, -50%) rotate(${angle + 90}deg)`,
            }}
          />
        );
      })}
    </ul>
  );
}

function Poster({
  movie,
  style,
}: {
  movie: CinemaMovie;
  style: React.CSSProperties;
}) {
  const [imageError, setImageError] = useState(false);

  return (
    <li
      className="absolute w-[clamp(28px,9vw,48px)] aspect-[2/3] overflow-hidden rounded-md"
      style={{
        ...style,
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
          <Film size={18} style={{ color: '#FFEA00' }} />
          <span className="line-clamp-3 text-[8px] leading-tight" style={{ color: '#ddd' }}>
            {movie.title}
          </span>
        </div>
      )}
    </li>
  );
}

function groupMoviesIntoRings(movies: CinemaMovie[]) {
  if (movies.length === 0) return [];

  const ringCount = Math.ceil(movies.length / 12);
  const baseCount = Math.floor(movies.length / ringCount);
  const extraMovies = movies.length % ringCount;
  let startIndex = 0;

  return Array.from({ length: ringCount }, (_, index) => {
    const ringSize = baseCount + (index < extraMovies ? 1 : 0);
    const ringMovies = movies.slice(startIndex, startIndex + ringSize);
    startIndex += ringSize;
    return ringMovies;
  });
}

export function SpinButton({ onClick, isSpinning, disabled, hasResult, movies }: SpinButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const movieRings = groupMoviesIntoRings(movies);

  useEffect(() => {
    if (isSpinning && btnRef.current) {
      btnRef.current.blur();
    }
  }, [isSpinning]);

  return (
    <div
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
      {movieRings.map((ringMovies, index) => (
        <PosterRing
          key={ringMovies[0]?.id ?? index}
          movies={ringMovies}
          index={index}
          ringCount={movieRings.length}
        />
      ))}

      <button
        ref={btnRef}
        onClick={onClick}
        disabled={disabled || isSpinning}
        data-testid="button-spin"
        aria-label={isSpinning ? 'Choosing a movie' : hasResult ? 'Spin again' : 'Spin the reel'}
        className="group absolute left-1/2 top-1/2 flex aspect-square w-[34%] max-w-[160px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-2 rounded-full transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFEA00]"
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
          size={24}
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
