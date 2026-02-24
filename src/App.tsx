import "./App.css";
import { ErrorState } from "./components/ErrorState";
import { LoadingState } from "./components/LoadingState";
import { RadioPlayer } from "./components/RadioPlayer";
import { useRadioPlayer } from "./hooks/useRadioPlayer";

function App() {
  const {
    currentSong,
    isPlaying,
    loading,
    error,
    isMuted,
    togglePlay,
    playNext,
    retry,
    toggleMute,
  } = useRadioPlayer();

  return (
    <div className="app-container">
      <main className="main-content">
        {loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState error={error} onRetry={retry} />
        ) : (
          <RadioPlayer
            isPlaying={isPlaying}
            isMuted={isMuted}
            currentSong={currentSong}
            onTogglePlay={togglePlay}
            onNext={playNext}
            onToggleMute={toggleMute}
          />
        )}
      </main>
    </div>
  );
}

export default App;
