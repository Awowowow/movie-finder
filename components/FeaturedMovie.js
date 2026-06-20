"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { findYouTubeTrailer, trailerEmbedUrl } from "@/lib/trailers";

const BACKDROP_BASE = "https://image.tmdb.org/t/p/original";

export default function FeaturedMovie({ movie, onOpen }) {
  const [details, setDetails] = useState(null);
  const [videoReady, setVideoReady] = useState(false);
  const [canAnimate, setCanAnimate] = useState(false);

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
      </div>
    </section>
  );
}
