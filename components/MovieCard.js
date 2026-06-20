"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { HeartIcon } from "./icons";
import { findYouTubeTrailer, trailerEmbedUrl } from "@/lib/trailers";

const POSTER_BASE = "https://image.tmdb.org/t/p/w500";
const BACKDROP_BASE = "https://image.tmdb.org/t/p/w780";

const detailCache = new Map();

export default function MovieCard({
  movie,
  isFavorite,
  onFavorite,
  onOpen,
  priority = false,
  showReason = false,
}) {
  const [previewDetails, setPreviewDetails] = useState(null);
  const hoverTimer = useRef(null);
  const hovering = useRef(false);
  const year = movie.release_date?.slice(0, 4) || "TBA";
  const rating = Number(movie.vote_average || 0).toFixed(1);

  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);

  function startPreview() {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    hovering.current = true;
    hoverTimer.current = window.setTimeout(async () => {
      if (detailCache.has(movie.id)) {
        if (hovering.current) setPreviewDetails(detailCache.get(movie.id));
        return;
      }

      try {
        const response = await fetch(`/api/movies/${movie.id}`);
        if (!response.ok) return;
        const details = await response.json();
        detailCache.set(movie.id, details);
        if (hovering.current) setPreviewDetails(details);
      } catch {
        detailCache.set(movie.id, null);
      }
    }, 850);
  }

  function stopPreview() {
    hovering.current = false;
    window.clearTimeout(hoverTimer.current);
    setPreviewDetails(null);
  }

  const previewTrailer = findYouTubeTrailer(previewDetails?.videos?.results);

  return (
    <article className={`movie-card relative min-w-0${showReason ? " with-reason" : ""}`} onMouseEnter={startPreview} onMouseLeave={stopPreview}>
      <button className="poster-button w-full cursor-pointer border-0 bg-transparent p-0 text-left" type="button" onClick={() => onOpen(movie)}>
        <div className="poster relative aspect-[2/3] overflow-hidden rounded-lg bg-[#171717]">
          {movie.poster_path ? (
            <Image
              src={`${POSTER_BASE}${movie.poster_path}`}
              alt={`Poster for ${movie.title}`}
              fill
              priority={priority}
              sizes="(max-width: 560px) 45vw, (max-width: 900px) 23vw, 16vw"
            />
          ) : (
            <div className="poster-missing">No poster available</div>
          )}
          <span className="rating" aria-label={`Rating ${rating} out of 10`}>
            <span aria-hidden="true">★</span> {rating}
          </span>
        </div>
        <span className="movie-title">{movie.title}</span>
        <span className="movie-year">{year}</span>
        {showReason && movie.aiReason && <span className="ai-reason">{movie.aiReason}</span>}
      </button>
      <button
        type="button"
        className="favorite-button"
        onClick={() => onFavorite(movie)}
        aria-label={isFavorite ? `Remove ${movie.title} from favorites` : `Add ${movie.title} to favorites`}
        aria-pressed={isFavorite}
      >
        <HeartIcon filled={isFavorite} />
      </button>

      {previewDetails && (
        <aside className="hover-preview" aria-label={`${movie.title} preview`}>
          <div className="hover-preview-media">
            {previewTrailer ? (
              <iframe
                src={trailerEmbedUrl(previewTrailer.key, { background: true })}
                title={`${movie.title} trailer preview`}
                allow="autoplay; encrypted-media; picture-in-picture"
                tabIndex="-1"
              />
            ) : previewDetails.backdrop_path ? (
              <Image
                src={`${BACKDROP_BASE}${previewDetails.backdrop_path}`}
                alt=""
                fill
                sizes="360px"
              />
            ) : null}
            <div className="hover-preview-fade" />
          </div>
          <div className="hover-preview-body">
            <strong>{movie.title}</strong>
            <span className="hover-preview-meta">
              {year}{previewDetails.runtime ? ` · ${previewDetails.runtime} min` : ""} · ★ {rating}
            </span>
            {previewDetails.overview && <p>{previewDetails.overview}</p>}
            <div className="hover-preview-actions">
              <button type="button" onClick={() => onOpen(movie)}>More info</button>
              <button
                type="button"
                className="hover-save"
                onClick={() => onFavorite(movie)}
                aria-label={isFavorite ? `Remove ${movie.title} from favorites` : `Add ${movie.title} to favorites`}
              >
                <HeartIcon filled={isFavorite} />
                {isFavorite ? "Saved" : "Save"}
              </button>
            </div>
          </div>
        </aside>
      )}
    </article>
  );
}
