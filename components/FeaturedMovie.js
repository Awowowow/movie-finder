"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { findYouTubeTrailer, trailerEmbedUrl } from "@/lib/trailers";
import { VolumeIcon } from "./icons";

const BACKDROP_BASE = "https://image.tmdb.org/t/p/original";

export default function FeaturedMovie({ movie, onOpen }) {
  const [details, setDetails] = useState(null);
  const [videoReady, setVideoReady] = useState(false);
  const [canAnimate, setCanAnimate] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [soundWasChosen, setSoundWasChosen] = useState(false);
  const videoRef = useRef(null);

  const sendPlayerCommand = useCallback((func, args = []) => {
    videoRef.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func, args }),
      "https://www.youtube-nocookie.com",
    );
  }, []);

  const enableSound = useCallback(() => {
    setSoundOn(true);
    sendPlayerCommand("unMute");
    sendPlayerCommand("setVolume", [70]);
    sendPlayerCommand("playVideo");
  }, [sendPlayerCommand]);

  const toggleSound = useCallback(() => {
    setSoundWasChosen(true);
    if (soundOn) {
      setSoundOn(false);
      sendPlayerCommand("mute");
    } else {
      enableSound();
    }
  }, [enableSound, sendPlayerCommand, soundOn]);

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const desktopQuery = window.matchMedia("(min-width: 761px)");
    const update = () => setCanAnimate(motionQuery.matches && desktopQuery.matches);
    update();
    motionQuery.addEventListener("change", update);
    desktopQuery.addEventListener("change", update);
    return () => {
      motionQuery.removeEventListener("change", update);
      desktopQuery.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    if (!movie?.id) return;
    const controller = new AbortController();
    setDetails(null);
    setVideoReady(false);

    async function loadFeature() {
      try {
        const response = await fetch(`/api/movies/${movie.id}`, { signal: controller.signal });
        if (!response.ok) return;
        setDetails(await response.json());
      } catch (error) {
        if (error.name !== "AbortError") setDetails(null);
      }
    }

    loadFeature();
    return () => controller.abort();
  }, [movie?.id]);

  useEffect(() => {
    if (!videoReady || soundOn || soundWasChosen) return;

    const activateSound = (event) => {
      if (event.target.closest?.("[data-featured-sound]")) return;
      enableSound();
    };
    document.addEventListener("pointerdown", activateSound, { once: true, capture: true });
    document.addEventListener("keydown", activateSound, { once: true, capture: true });
    return () => {
      document.removeEventListener("pointerdown", activateSound, { capture: true });
      document.removeEventListener("keydown", activateSound, { capture: true });
    };
  }, [enableSound, soundOn, soundWasChosen, videoReady]);

  const trailer = useMemo(
    () => findYouTubeTrailer(details?.videos?.results),
    [details?.videos?.results],
  );
  const data = details || movie;

  if (!movie) return null;

  return (
    <section className="featured-movie" aria-label={`Featured movie: ${data.title}`}>
      <div className="featured-media">
        {data.backdrop_path && (
          <Image
            src={`${BACKDROP_BASE}${data.backdrop_path}`}
            alt=""
            fill
            priority
            sizes="100vw"
          />
        )}
        {canAnimate && trailer && (
          <iframe
            ref={videoRef}
            className={videoReady ? "ready" : ""}
            src={trailerEmbedUrl(trailer.key, { background: true })}
            title={`${data.title} trailer background`}
            allow="autoplay; encrypted-media; picture-in-picture"
            tabIndex="-1"
            onLoad={() => setVideoReady(true)}
          />
        )}
      </div>
      <div className="featured-shade" />
      <div className="featured-inner">
        <div className="featured-copy">
          <h1>{data.title}</h1>
          <p className="featured-meta">
            {data.release_date?.slice(0, 4) || "Release TBA"}
            {data.vote_average ? ` · ★ ${Number(data.vote_average).toFixed(1)}` : ""}
          </p>
          {data.overview && <p className="featured-overview">{data.overview}</p>}
          <button type="button" onClick={() => onOpen(movie)}>More info</button>
        </div>
        {canAnimate && trailer && (
          <button
            type="button"
            data-featured-sound
            className="absolute bottom-[72px] right-7 z-[3] flex h-10 items-center gap-2 rounded-lg border border-white/30 bg-black/60 px-3 text-xs text-white transition-colors hover:bg-black/80 max-[760px]:hidden [&_svg]:h-[18px] [&_svg]:w-[18px] [&_svg]:fill-none [&_svg]:stroke-current [&_svg]:stroke-[1.8]"
            onClick={toggleSound}
            aria-label={soundOn ? "Mute featured trailer" : "Turn on featured trailer sound"}
            aria-pressed={soundOn}
          >
            <VolumeIcon muted={!soundOn} />
            {soundOn ? "Sound on" : "Sound off"}
          </button>
        )}
      </div>
    </section>
  );
}
