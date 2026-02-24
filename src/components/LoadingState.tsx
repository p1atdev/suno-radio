import { Loader2 } from "lucide-react";

export function LoadingState() {
  return (
    <div className="loading-state">
      <Loader2 className="spin" size={32} />
    </div>
  );
}
