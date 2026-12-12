import { useState, useMemo, useCallback, useEffect } from 'react';
import { AlertCircle, Film, Ban } from 'lucide-react';
import type { CinemaMovie } from '@/lib/types';
import { getLisburnDate } from '@/lib/utils';
import { useShowtimes } from '@/hooks/use-showtimes';
import { useVetoes } from '@/hooks/use-vetoes';
import { useTimeFilter } from '@/hooks/use-time-filter';
import { DayPicker } from '@/components/DayPicker';
import { TimeRangeSlider } from '@/components/TimeRangeSlider';
import { SpinButton } from '@/components/SpinButton';
import { MovieResult } from '@/components/MovieResult';
import { VetoModal } from '@/components/VetoModal';

export default function HomePage() {
  const [selectedDate, setSelectedDate] = useState(getLisburnDate);
  const [startTime, setStartTime] = useState('17:20');
  const [endTime, setEndTime] = useState('22:10');
  const [pickedMovie, setPickedMovie] = useState<CinemaMovie | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinCount, setSpinCount] = useState(0);
  const [vetoModalOpen, setVetoModalOpen] = useState(false);

  const { vetoes, isVetoed, addVeto, toggleVeto, clearVetoes } = useVetoes();
  const { isShowtimeInWindow } = useTimeFilter();

  const { data, isLoading, error } = useShowtimes(selectedDate);

  const eligibleMovies = useMemo(() => {
    if (!data?.movies) return [];
    return data.movies.filter((movie) => {
      if (isVetoed(movie.id)) return false;
      return movie.showtimes.some((st) => isShowtimeInWindow(st, startTime, endTime));
    });
  }, [data?.movies, vetoes, startTime, endTime, isVetoed, isShowtimeInWindow]);

  useEffect(() => {
    if (!pickedMovie) return;
    const currentMovie = eligibleMovies.find((movie) => movie.id === pickedMovie.id);
    if (!currentMovie) {
      setPickedMovie(null);
    } else if (currentMovie !== pickedMovie) {
      setPickedMovie(currentMovie);
    }
  }, [eligibleMovies, pickedMovie]);

  const pickRandom = useCallback(
    (exclude?: string) => {
      const preferredPool = exclude
        ? eligibleMovies.filter((m) => m.id !== exclude)
        : eligibleMovies;
      const pool = preferredPool.length > 0 ? preferredPool : eligibleMovies;
      if (pool.length === 0) return null;
      return pool[Math.floor(Math.random() * pool.length)];
    },
    [eligibleMovies]
  );

  const handleSpin = useCallback(() => {
    if (isSpinning || eligibleMovies.length === 0) return;
    setIsSpinning(true);
    setSpinCount((c) => c + 1);
    const picked = pickRandom(pickedMovie?.id);
    setTimeout(() => {
      setPickedMovie(picked);
      setIsSpinning(false);
    }, 700);
  }, [isSpinning, eligibleMovies, pickRandom, pickedMovie]);

  const handleVeto = useCallback(
    (id: string) => {
      addVeto(id);
      if (pickedMovie?.id === id) {
        const pool = eligibleMovies.filter((m) => m.id !== id);
        if (pool.length > 0) {
          setIsSpinning(true);
          setTimeout(() => {
            setPickedMovie(pool[Math.floor(Math.random() * pool.length)]);
            setIsSpinning(false);
          }, 500);
        } else {
          setPickedMovie(null);
        }
      }
    },
    [addVeto, pickedMovie, eligibleMovies]
  );

  const totalMovies = data?.movies?.length ?? 0;
  const eligibleCount = eligibleMovies.length;
  const vetoedCount = (data?.movies ?? []).filter(m => isVetoed(m.id)).length;

  return (
    <div className="min-h-[100dvh] flex flex-col" style={{ background: '#0a0a0a' }}>
      {/* Subtle radial glow */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse 60% 40% at 50% 100%, rgba(255,234,0,0.04), transparent)',
        }}
      />

      {/* Hero */}
      <div className="relative pt-16 pb-10 px-6 text-center">
        <h1
          className="text-5xl md:text-6xl font-bold leading-tight mb-3 tracking-tight"
          style={{ color: '#fff' }}
        >
          Get a random movie
        </h1>
        <p className="text-sm max-w-sm mx-auto" style={{ color: '#555' }}>
          Pick a time window.
        </p>
      </div>

      {/* Randomizer and result */}
      <div className="flex-1 max-w-6xl mx-auto w-full px-4 md:px-6 pb-20">
        <div className={`randomizer-result-layout grid gap-8 ${pickedMovie ? 'has-result' : ''}`}>
          <section className="min-w-0" aria-label="Movie randomizer">
            {isLoading ? (
              <div
                className="mx-auto flex aspect-square w-full max-w-[500px] items-center justify-center rounded-full"
                style={{ border: '1px solid #1e1e1e', color: '#666' }}
              >
                <span className="font-mono text-sm" style={{ animation: 'amber-pulse 1.5s ease-in-out infinite' }}>
                  Loading showtimes...
                </span>
              </div>
            ) : error ? (
              <div
                className="mx-auto flex aspect-square w-full max-w-[500px] flex-col items-center justify-center gap-3 rounded-full px-8 text-center"
                style={{ border: '1px solid #2a0000', background: '#110000', color: '#ff6666' }}
              >
                <AlertCircle size={20} />
                <span className="text-sm">Failed to load showtimes. Try another day.</span>
              </div>
            ) : (
              <SpinButton
                onClick={handleSpin}
                isSpinning={isSpinning}
                disabled={eligibleCount === 0}
                hasResult={pickedMovie !== null}
                movies={eligibleMovies}
              />
            )}

            <div className="mx-auto mt-4 flex min-h-8 w-full max-w-[500px] items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                {!isLoading && !error && eligibleCount > 0 && (
                  <>
                    <div
                      className="h-1.5 w-1.5 flex-shrink-0 rounded-full"
                      style={{ background: '#FFEA00', boxShadow: '0 0 6px rgba(255,234,0,0.6)' }}
                    />
                    <span className="text-xs font-mono" style={{ color: '#888' }}>
                      {eligibleCount} film{eligibleCount !== 1 ? 's' : ''} available
                      {totalMovies > eligibleCount && ` of ${totalMovies}`}
                    </span>
                  </>
                )}
                {!isLoading && !error && eligibleCount === 0 && totalMovies > 0 && (
                  <>
                    <div className="h-1.5 w-1.5 flex-shrink-0 rounded-full" style={{ background: '#ff4444' }} />
                    <span className="text-xs font-mono" style={{ color: '#ff4444' }}>
                      No films match this window
                    </span>
                  </>
                )}
              </div>

              {!isLoading && totalMovies > 0 && (
                <button
                  onClick={() => setVetoModalOpen(true)}
                  className="flex flex-shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-all hover:opacity-80"
                  style={{
                    background: vetoedCount > 0 ? 'rgba(255,234,0,0.08)' : '#111',
                    border: `1px solid ${vetoedCount > 0 ? 'rgba(255,234,0,0.2)' : '#222'}`,
                    color: vetoedCount > 0 ? '#FFEA00' : '#555',
                  }}
                >
                  <Ban size={12} />
                  <span>Veto movies{vetoedCount > 0 ? ` (${vetoedCount})` : ''}</span>
                </button>
              )}
            </div>
          </section>

          <div className="min-w-0">
            {pickedMovie && !isLoading && (
              <div key={`${pickedMovie.id}-${spinCount}`}>
                <div
                  className="mb-4 text-center text-xs font-medium uppercase tracking-widest"
                  style={{ color: 'rgba(255,234,0,0.5)' }}
                >
                  Your film
                </div>
                <div style={{ animation: 'reveal-up 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards' }}>
                  <MovieResult
                    movie={pickedMovie}
                    onVeto={handleVeto}
                    isSpinning={isSpinning}
                    startTime={startTime}
                    endTime={endTime}
                  />
                </div>
              </div>
            )}

            {!isLoading && !error && eligibleCount === 0 && !pickedMovie && (
              <div
                className="text-center rounded-xl py-16"
                style={{ background: '#0d0d0d', border: '1px solid #1a1a1a' }}
              >
                <Film size={40} className="mx-auto mb-4" style={{ color: '#2a2a2a' }} />
                <p className="mb-1 text-lg font-medium" style={{ color: '#444' }}>
                  Nothing showing in that window.
                </p>
                <p className="text-sm" style={{ color: '#333' }}>
                  Try widening your time range or choosing a different day.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 grid items-stretch gap-6 md:grid-cols-2">
          {/* Day picker */}
          <div
            className="rounded-xl p-5"
            style={{ background: '#111', border: '1px solid #1e1e1e' }}
          >
            <div className="mb-5 text-xs font-medium uppercase tracking-widest" style={{ color: '#777' }}>
              Select a day
            </div>
            <DayPicker selectedDate={selectedDate} onDateChange={setSelectedDate} />
          </div>

          {/* Time range */}
          <div
            className="rounded-xl p-5"
            style={{ background: '#111', border: '1px solid #1e1e1e' }}
          >
            <div className="mb-5 text-xs font-medium uppercase tracking-widest" style={{ color: '#777' }}>
              Time window
            </div>
            <TimeRangeSlider
              startTime={startTime}
              endTime={endTime}
              onStartChange={setStartTime}
              onEndChange={setEndTime}
            />
          </div>
        </div>
      </div>

      {/* Veto modal */}
      <VetoModal
        isOpen={vetoModalOpen}
        onClose={() => setVetoModalOpen(false)}
        movies={data?.movies ?? []}
        isLoading={isLoading}
        startTime={startTime}
        endTime={endTime}
        isVetoed={isVetoed}
        onToggleVeto={toggleVeto}
        onClearVetoes={(ids) => clearVetoes(ids)}
      />
    </div>
  );
}
