"use client";

import { useState } from "react";
import MovieCard from "./MovieCard";

const PAGE_SIZE = 12;

export default function AiRecommendations({ favoriteIds, onFavorite, onOpen }) {
  const [prompt, setPrompt] = useState("");
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  async function recommend(event) {
    event.preventDefault();
    const request = prompt.trim();
    if (request.length < 3) {
      setError("Describe the mood, genre, or kind of story you want.");
      return;
    }

    setLoading(true);
    setError("");
    setSearched(true);
    try {
      const response = await fetch("/api/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: request }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setMovies(data.results || []);
    } catch (requestError) {
      setMovies([]);
      setError(requestError.message || "Recommendations could not be generated.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ai-view min-h-[560px]">
      <form className="ai-form" onSubmit={recommend}>
        <label htmlFor="ai-prompt">Describe what you want to watch</label>
        <div className="ai-input-row">
          <input
            id="ai-prompt"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="A clever mystery with dry humor, not too dark"
            maxLength="300"
          />
          <button type="submit" disabled={loading}>{loading ? "Thinking…" : "Recommend"}</button>
        </div>
        <p>Gemini chooses the titles; TMDB supplies verified movie data and trailers.</p>
      </form>

      {error ? (
        <div className="message-state compact" role="alert">
          <strong>AI picks are unavailable.</strong>
          <p>{error}</p>
        </div>
      ) : loading ? (
        <div className="movie-grid grid grid-cols-6 gap-x-[18px] gap-y-7 max-[1100px]:grid-cols-4 max-[760px]:grid-cols-3 max-[760px]:gap-x-3.5 max-[760px]:gap-y-6 max-[520px]:grid-cols-2" aria-busy="true">
          {Array.from({ length: PAGE_SIZE }, (_, index) => <div className="movie-skeleton" key={index} />)}
        </div>
      ) : searched && movies.length === 0 ? (
        <div className="message-state compact">
          <strong>No matching movies were found.</strong>
          <p>Try a broader mood or remove a restriction.</p>
        </div>
      ) : searched ? (
        <>
          <div className="content-heading ai-results-heading mb-[26px] flex min-h-12 items-end justify-between gap-6 max-[760px]:flex-col max-[760px]:items-start">
            <div>
              <h1>AI picks</h1>
              <p>{movies.length} {movies.length === 1 ? "movie" : "movies"}</p>
            </div>
          </div>
          <div className="movie-grid grid grid-cols-6 gap-x-[18px] gap-y-7 max-[1100px]:grid-cols-4 max-[760px]:grid-cols-3 max-[760px]:gap-x-3.5 max-[760px]:gap-y-6 max-[520px]:grid-cols-2">
            {movies.map((movie, index) => (
              <MovieCard
                key={movie.id}
                movie={movie}
                isFavorite={favoriteIds.has(movie.id)}
                onFavorite={onFavorite}
                onOpen={onOpen}
                priority={index < 6}
                showReason
              />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
