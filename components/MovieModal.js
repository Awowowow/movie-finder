"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { CloseIcon, HeartIcon } from "./icons";
import { findYouTubeTrailer, trailerEmbedUrl } from "@/lib/trailers";

const BACKDROP_BASE = "https://image.tmdb.org/t/p/original";

export default function MovieModal({ movie, isFavorite, onFavorite, onClose }) {
  const [details, setDetails] = useState(null);
  const [error, setError] = useState("");
  const [showTrailer, setShowTrailer] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDetails() {
      setDetails(null);
      setError("");
      setShowTrailer(false);
      try {
        const response = await fetch(`/api/movies/${movie.id}`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);
        setDetails(data);
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message || "Movie details could not be loaded.");
        }
      }
    }

    loadDetails();
    return () => controller.abort();
  }, [movie.id]);

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === "Escape") onClose();
    }
    document.body.classList.add("modal-open");
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.classList.remove("modal-open");
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [onClose]);

  const data = details || movie;
  const runtime = details?.runtime ? `${details.runtime} min` : null;
  const genres = details?.genres?.map((genre) => genre.name).join(", ");
  const director = details?.credits?.crew?.find((person) => person.job === "Director")?.name;
  const trailer = findYouTubeTrailer(details?.videos?.results);

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="movie-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="close-button" type="button" onClick={onClose} aria-label="Close movie details">
          <CloseIcon />
        </button>

        <div className="detail-art">
          {showTrailer && trailer ? (
            <iframe
              src={trailerEmbedUrl(trailer.key)}
              title={`${data.title} trailer`}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          ) : data.backdrop_path ? (
            <Image
              src={`${BACKDROP_BASE}${data.backdrop_path}`}
              alt=""
              fill
              priority
              sizes="(max-width: 720px) 100vw, 760px"
            />
          ) : null}
          <div className="detail-art-fade" />
        </div>

        <div className="detail-content">
          <div className="detail-heading">
            <div>
              <h2 id="detail-title">{data.title}</h2>
              <p className="detail-meta">
                {data.release_date?.slice(0, 4) || "Release TBA"}
                {runtime ? ` · ${runtime}` : ""}
                {data.vote_average ? ` · ★ ${Number(data.vote_average).toFixed(1)}` : ""}
              </p>
            </div>
            <div className="detail-actions">
              {trailer && (
                <button className="trailer-button" type="button" onClick={() => setShowTrailer((value) => !value)}>
                  <span aria-hidden="true">{showTrailer ? "■" : "▶"}</span>
                  {showTrailer ? "Stop trailer" : "Watch trailer"}
                </button>
              )}
              <button className="save-button" type="button" onClick={() => onFavorite(movie)}>
                <HeartIcon filled={isFavorite} />
                {isFavorite ? "Saved" : "Save"}
              </button>
            </div>
          </div>

          {details ? (
            <>
              <p className="overview">{details.overview || "No overview is available for this movie."}</p>
              {(genres || director) && (
                <dl className="detail-list">
                  {genres && (
                    <div><dt>Genres</dt><dd>{genres}</dd></div>
                  )}
                  {director && (
                    <div><dt>Director</dt><dd>{director}</dd></div>
                  )}
                </dl>
              )}
            </>
          ) : error ? (
            <p className="inline-error">{error}</p>
          ) : (
            <div className="detail-loading" role="status">Loading details…</div>
          )}
        </div>
      </section>
    </div>
  );
}
