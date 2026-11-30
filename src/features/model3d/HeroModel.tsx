import { lazy, Suspense, useCallback, useState } from "react";
import { heroImage } from "../articles/covers";

// O código do 3D (three.js) só é baixado quando a landing é aberta.
const UltrasoundModel3D = lazy(() => import("./UltrasoundModel3D"));

/** Foto usada enquanto o 3D carrega ou quando o navegador não suporta WebGL. */
function StaticFallback() {
  return (
    <div className="overflow-hidden rounded-[2rem] border-8 border-white bg-white shadow-card-hover">
      <img
        src={heroImage.src}
        alt={heroImage.alt}
        className="aspect-[4/3.4] w-full object-cover object-[60%_center]"
      />
    </div>
  );
}

export default function HeroModel() {
  const [unavailable, setUnavailable] = useState(false);
  const handleUnavailable = useCallback(() => setUnavailable(true), []);

  if (unavailable) return <StaticFallback />;

  return (
    <Suspense fallback={<StaticFallback />}>
      <UltrasoundModel3D onUnavailable={handleUnavailable} />
    </Suspense>
  );
}
