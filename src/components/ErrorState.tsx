import { AlertCircle } from "lucide-react";

type ErrorStateProps = {
  error: string;
  onRetry: () => void;
};

export function ErrorState({ error, onRetry }: ErrorStateProps) {
  return (
    <div className="error-banner">
      <AlertCircle size={20} />
      <p>{error}</p>
      <button onClick={onRetry} className="retry-btn">
        Retry
      </button>
    </div>
  );
}
