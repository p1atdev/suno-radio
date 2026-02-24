import { Pause, Play, SkipForward, Volume2, VolumeX } from "lucide-react";
import type { Song } from "../schema/song";

type RadioPlayerProps = {
  isPlaying: boolean;
  isMuted: boolean;
  currentSong: Song | undefined;
  onTogglePlay: () => void;
  onNext: () => void;
  onToggleMute: () => void;
};

export function RadioPlayer({
  isPlaying,
  isMuted,
  currentSong,
  onTogglePlay,
  onNext,
  onToggleMute,
}: RadioPlayerProps) {
  return (
    <section className="player-minimal">
      <div className={`visualizer ${isPlaying ? "active" : ""}`}>
        <div className="bar" />
        <div className="bar" />
        <div className="bar" />
        <div className="bar" />
        <div className="bar" />
        <div className="bar" />
        <div className="bar" />
        <div className="bar" />
      </div>

      <div className="controls-center">
        <button
          onClick={onTogglePlay}
          className="play-btn"
          aria-label={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? (
            <Pause size={32} fill="currentColor" />
          ) : (
            <Play size={32} fill="currentColor" className="play-icon-offset" />
          )}
        </button>

        <button onClick={onNext} className="skip-btn" aria-label="Next Song">
          <SkipForward size={24} />
        </button>
      </div>

      <div className="track-info">
        {currentSong?.category && (
          <span className="category-badge">{currentSong.category}</span>
        )}
      </div>

      <div className="volume-minimal">
        <button onClick={onToggleMute} className="volume-btn-minimal">
          {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
      </div>
    </section>
  );
}
