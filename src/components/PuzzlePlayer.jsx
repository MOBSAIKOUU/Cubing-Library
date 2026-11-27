import { useEffect, useRef, useState } from "react";

export default function PuzzlePlayer({ setup, alg }) {
  const host = useRef(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    let player;
    setError("");
    import("cubing/twisty")
      .then(({ TwistyPlayer }) => {
        if (cancelled) return;
        player = new TwistyPlayer({
          puzzle: "3x3x3",
          alg,
          experimentalSetupAlg: setup,
          background: "none",
          controlPanel: "bottom-row",
          hintFacelets: "none",
        });
        player.style.width = "100%";
        player.style.height = "340px";
        host.current.replaceChildren(player);
      })
      .catch(() =>
        setError(
          "The 3D player could not load. The move sequence remains available below.",
        ),
      );
    return () => {
      cancelled = true;
      player?.remove();
    };
  }, [setup, alg]);
  return (
    <div className="player" aria-label="Interactive puzzle preview">
      <div ref={host} />
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
