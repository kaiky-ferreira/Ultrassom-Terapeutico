import { useEffect, useRef } from "react";

/** Barra fina no topo da tela que mostra quanto do artigo já foi lido. */
export default function ReadingProgress({ targetId }: { targetId: string }) {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame: number | undefined;

    const update = () => {
      frame = undefined;
      const target = document.getElementById(targetId);
      const bar = barRef.current;
      if (!target || !bar) return;

      const rect = target.getBoundingClientRect();
      const scrollable = rect.height - window.innerHeight * 0.5;
      const progress =
        scrollable > 0 ? Math.min(1, Math.max(0, -rect.top / scrollable)) : 0;

      bar.style.transform = `scaleX(${progress})`;
    };

    const schedule = () => {
      if (frame === undefined) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    return () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [targetId]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-[65] h-1 bg-transparent"
    >
      <div
        ref={barRef}
        className="h-full origin-left scale-x-0 bg-brand-500"
      />
    </div>
  );
}
