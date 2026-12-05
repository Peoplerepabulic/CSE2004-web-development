import { useEffect, useState } from "react";
import { useThree } from "@react-three/fiber";

/** Pause decorative frames when this Canvas is outside the viewport or hidden. */
export function useSceneActive() {
  const element = useThree((state) => state.gl.domElement);
  const invalidate = useThree((state) => state.invalidate);
  const [active, setActive] = useState(() => !document.hidden);

  useEffect(() => {
    let inView = true;
    const update = () => {
      const visible = inView && !document.hidden;
      setActive(visible);
      if (visible) invalidate();
    };
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting && entry.intersectionRatio > 0;
            update();
          });
    observer?.observe(element);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [element, invalidate]);

  return active;
}
