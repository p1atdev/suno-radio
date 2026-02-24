import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchSongs } from "../services/songService";
import type { Song } from "../schema/song";

const UPDATE_INTERVAL_MS = 1000 * 30; // 30 seconds
const SONGS_QUERY_KEY = ["living-radio-songs"] as const;

type UseRadioPlayerResult = {
  currentSong: Song | undefined;
  isPlaying: boolean;
  loading: boolean;
  error: string | null;
  isMuted: boolean;
  togglePlay: () => void;
  playNext: () => void;
  retry: () => void;
  toggleMute: () => void;
};

// ── Helpers ────────────────────────────────────────────────────

/** Find the song that should be playing right now based on schedule. */
function findCurrentSong(songs: Song[], now: number): { song: Song; seekTo: number } | null {
  for (const song of songs) {
    const start = song.startTime.getTime();
    const end = start + song.duration * 1000;
    if (now >= start && now < end) {
      return { song, seekTo: (now - start) / 1000 };
    }
  }
  return null;
}

/** Return the next song in the list after the given id, wrapping around. */
function findNextSong(songs: Song[], currentId: string): Song | undefined {
  const idx = songs.findIndex((s) => s.id === currentId);
  if (idx === -1) return songs[0];
  return songs[(idx + 1) % songs.length];
}

// ── Hook ───────────────────────────────────────────────────────

export function useRadioPlayer(): UseRadioPlayerResult {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentSongId, setCurrentSongId] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const queryClient = useQueryClient();
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Data fetching ──────────────────────────────────────────────

  const {
    data: songs = [],
    error: songsError,
    isPending: songsLoading,
  } = useQuery({
    queryKey: SONGS_QUERY_KEY,
    queryFn: fetchSongs,
    refetchInterval: UPDATE_INTERVAL_MS,
    refetchIntervalInBackground: true,
  });

  const currentSong = useMemo(
    () => songs.find((s) => s.id === currentSongId),
    [songs, currentSongId],
  );

  // ── Audio element lifecycle ────────────────────────────────────

  const getAudio = useCallback(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.preload = "auto";
    }
    return audioRef.current;
  }, []);

  /** Clear any pending auto-advance timer. */
  const clearAdvanceTimer = useCallback(() => {
    if (advanceTimerRef.current != null) {
      clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  /** Schedule an auto-advance to the next song when the current one ends. */
  const scheduleAdvance = useCallback(
    (song: Song) => {
      clearAdvanceTimer();
      const now = Date.now();
      const end = song.startTime.getTime() + song.duration * 1000;
      const remaining = end - now;
      if (remaining <= 0) return;

      advanceTimerRef.current = setTimeout(() => {
        // When the current song's window expires, move to the next scheduled song.
        const hit = findCurrentSong(songs, Date.now());
        if (hit) {
          playSong(hit.song, hit.seekTo);
        } else {
          // No song scheduled – try next in list
          const next = findNextSong(songs, song.id);
          if (next) playSong(next, 0);
        }
      }, remaining);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [songs, clearAdvanceTimer],
  );

  /** Start playing a specific song at the given seek position (seconds). */
  const playSong = useCallback(
    (song: Song, seekTo: number) => {
      const audio = getAudio();
      clearAdvanceTimer();

      const isSameSrc = audio.src === song.audioUrl;

      if (!isSameSrc) {
        audio.src = song.audioUrl;
        audio.load();
      }

      const doPlay = () => {
        audio.currentTime = seekTo;
        audio.play().catch(() => {});
        setCurrentSongId(song.id);
        setIsPlaying(true);
        scheduleAdvance(song);
      };

      if (!isSameSrc) {
        // Wait for enough data before seeking
        audio.addEventListener("canplay", doPlay, { once: true });
      } else {
        doPlay();
      }
    },
    [getAudio, clearAdvanceTimer, scheduleAdvance],
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearAdvanceTimer();
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.src = "";
      }
    };
  }, [clearAdvanceTimer]);

  // ── Controls ───────────────────────────────────────────────────

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;

    if (isPlaying && audio) {
      audio.pause();
      clearAdvanceTimer();
      setIsPlaying(false);
      return;
    }

    // Starting playback – find the right song & position from the schedule
    if (songs.length === 0) return;

    const hit = findCurrentSong(songs, Date.now());
    if (hit) {
      playSong(hit.song, hit.seekTo);
    } else {
      // Fallback: just play the first song from the beginning
      playSong(songs[0], 0);
    }
  }, [isPlaying, songs, playSong, clearAdvanceTimer]);

  const playNext = useCallback(() => {
    if (songs.length === 0) return;

    // Try the next scheduled song first
    const hit = findCurrentSong(songs, Date.now());
    const nextFromSchedule = hit
      ? findNextSong(songs, hit.song.id)
      : findNextSong(songs, currentSongId ?? "");

    if (nextFromSchedule) {
      const now = Date.now();
      const start = nextFromSchedule.startTime.getTime();
      const seek = now >= start ? (now - start) / 1000 : 0;
      playSong(nextFromSchedule, seek);
    }
  }, [songs, currentSongId, playSong]);

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    setIsMuted((prev) => {
      const newState = !prev;
      audio.muted = newState;
      return newState;
    });
  }, []);

  const retry = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: SONGS_QUERY_KEY });
  }, [queryClient]);

  // ── Public API ─────────────────────────────────────────────────

  return {
    currentSong,
    isPlaying,
    loading: songsLoading && songs.length === 0,
    error: songs.length === 0 && songsError ? songsError.message : null,
    isMuted,
    togglePlay,
    playNext,
    retry,
    toggleMute,
  };
}
