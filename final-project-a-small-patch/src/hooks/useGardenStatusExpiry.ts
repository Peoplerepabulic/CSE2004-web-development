import { useEffect } from "react";
import { useGardenStore } from "../store/useGardenStore";
import { scheduleStatusExpiry } from "../data/gardenStatus";

/** One live region; no stacking or exit animation. Does not enter undo history. */
export function useGardenStatusExpiry() {
  const message = useGardenStore((s) => s.statusMessage);
  const revision = useGardenStore((s) => s.statusRevision);
  useEffect(() => {
    if (!message) return;
    return scheduleStatusExpiry(() => {
      const state = useGardenStore.getState();
      if (state.statusMessage === message && state.statusRevision === revision)
        useGardenStore.setState({ statusMessage: "" });
    });
  }, [message, revision]);
}
