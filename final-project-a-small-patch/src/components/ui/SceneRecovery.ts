import { createContext, useContext } from "react";

/** Recovery only remounts the renderer. The editor and its store stay alive. */
export const SceneRecoveryContext = createContext<(() => void) | null>(null);
export const useSceneRecovery = () => useContext(SceneRecoveryContext);
