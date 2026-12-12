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

interface OrbitPosterProps {
  movie: CinemaMovie;
  angle: number;
  index: number;
  isSpinning: boolean;
  posterSize: number;
}

function OrbitPoster({ movie, angle, index, isSpinning, posterSize }: OrbitPosterProps) {
  const [imageError, setImageError] = useState(false);
  const radians = (angle * Math.PI) / 180;

  return (
    <li
      className="absolute overflow-hidden rounded-md"
      style={{
        width: posterSize,
        aspectRatio: '2 / 3',
        left: `${50 + Math.cos(radians) * 36}%`,
        top: `${50 + Math.sin(radians) * 36}%`,
        transform: `translate(-50%, -50%) rotate(${Math.sin(radians) * 10}deg)`,
        border: '1px solid rgba(255,234,0,0.28)',
        background: '#171717',
        boxShadow: '0 5px 18px rgba(0,0,0,0.65)',
        animation: isSpinning ? 'card-shuffle 0.7s ease-in-out infinite' : undefined,
        animationDelay: `${index * 24}ms`,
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
          <Film size={posterSize * 0.32} style={{ color: '#FFEA00' }} />
          <span className="line-clamp-3 text-[8px] leading-tight" style={{ color: '#ddd' }}>
            {movie.title}
          </span>
        </div>
      )}
    </li>
  );
}

export function SpinButton({ onClick, isSpinning, disabled, hasResult, movies }: SpinButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const posterSize = Math.min(50, Math.max(16, 700 / Math.max(movies.length, 1)));

  useEffect(() => {
    if (isSpinning && btnRef.current) {
      btnRef.current.blur();
    }
  }, [isSpinning]);

  return (
    <div
      className="relative mx-auto aspect-square w-full max-w-[430px]"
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
      <ul className="pointer-events-none absolute inset-0 m-0 list-none p-0" aria-label="Eligible movie posters">
        {movies.map((movie, index) => (
          <OrbitPoster
            key={movie.id}
            movie={movie}
            angle={-90 + (360 * index) / movies.length}
            index={index}
            isSpinning={isSpinning}
            posterSize={posterSize}
          />
        ))}
      </ul>

      <button
        ref={btnRef}
        onClick={onClick}
        disabled={disabled || isSpinning}
        data-testid="button-spin"
        aria-label={isSpinning ? 'Choosing a movie' : hasResult ? 'Spin again' : 'Spin the reel'}
        className="group absolute left-1/2 top-1/2 flex aspect-square w-[42%] max-w-[180px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-2 rounded-full transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFEA00]"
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
          size={26}
          className={isSpinning ? 'animate-spin' : 'transition-transform group-hover:rotate-12'}
          style={{ transition: 'transform 0.3s ease' }}
        />
        <span className="max-w-[85%] text-center text-sm font-bold leading-tight tracking-wide sm:text-base">
          {isSpinning ? 'Choosing…' : hasResult ? 'Spin Again' : 'Spin the Reel'}
        </span>
      </button>
    </div>
  );
}
