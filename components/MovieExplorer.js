"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import MovieCard from "./MovieCard";
import MovieModal from "./MovieModal";
import FeaturedMovie from "./FeaturedMovie";
import AiRecommendations from "./AiRecommendations";
import { HeartIcon, SearchIcon, SparkleIcon } from "./icons";

const FAVORITES_KEY = "movie-finder-favorites";
const PAGE_SIZE = 12;
const CATEGORIES = [
  { id: "popular", label: "Popular" },
  { id: "top_rated", label: "Top rated" },
  { id: "upcoming", label: "Upcoming" },
];

export default function MovieExplorer() {
  const [movies, setMovies] = useState([]);
  const [featuredMovie, setFeaturedMovie] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [favoritesReady, setFavoritesReady] = useState(false);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [category, setCategory] = useState("popular");
  const [view, setView] = useState("browse");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
      setFavorites(Array.isArray(saved) ? saved : []);
    } catch {
      setFavorites([]);
    } finally {
      setFavoritesReady(true);
    }
  }, []);

  useEffect(() => {
    if (favoritesReady) {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    }
  }, [favorites, favoritesReady]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
      if (query.trim()) setView("browse");
    }, 350);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (view === "favorites" || view === "ai") {
      setLoading(false);
      setError("");
      return;
    }

    const controller = new AbortController();

    async function loadMovies() {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ page: String(page), category });
        if (debouncedQuery) params.set("query", debouncedQuery);
        const response = await fetch(`/api/movies?${params}`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);
        setMovies(data.results);
        if (!featuredMovie && !debouncedQuery && category === "popular" && page === 1 && data.results.length) {
          setFeaturedMovie(data.results[Math.floor(Math.random() * data.results.length)]);
        }
        setTotalPages(Math.max(1, data.totalPages));
        setTotalResults(data.totalResults);
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setMovies([]);
          setError(requestError.message || "Movies could not be loaded.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadMovies();
    return () => controller.abort();
  }, [category, debouncedQuery, featuredMovie, page, requestVersion, view]);

  const favoriteIds = useMemo(() => new Set(favorites.map((movie) => movie.id)), [favorites]);
  const favoriteTotalPages = Math.max(1, Math.ceil(favorites.length / PAGE_SIZE));
  const visibleFavorites = favorites.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const visibleMovies = view === "favorites" ? visibleFavorites : movies;
  const activeTotalPages = view === "favorites" ? favoriteTotalPages : totalPages;

  useEffect(() => {
    if (view === "favorites" && page > favoriteTotalPages) {
      setPage(favoriteTotalPages);
    }
  }, [favoriteTotalPages, page, view]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [category, debouncedQuery, page, view]);

  const toggleFavorite = useCallback((movie) => {
    setFavorites((current) => {
      const exists = current.some((item) => item.id === movie.id);
      return exists ? current.filter((item) => item.id !== movie.id) : [movie, ...current];
    });
  }, []);

  function changeView(nextView) {
    setView(nextView);
    setPage(1);
    if (nextView === "favorites") setQuery("");
    if (nextView === "ai") setQuery("");
  }

  function changeCategory(nextCategory) {
    setCategory(nextCategory);
    setPage(1);
  }

  const sectionTitle = view === "favorites"
    ? "My favorites"
    : debouncedQuery
      ? `Results for “${debouncedQuery}”`
      : CATEGORIES.find((item) => item.id === category)?.label;

  const resultCount = view === "favorites" ? favorites.length : totalResults;
  const noResults = !loading && !error && visibleMovies.length === 0;

  return (
    <div className="site-shell flex min-h-screen flex-col">
      <header className="site-header">
        <div className="header-inner">
          <button className="brand" type="button" onClick={() => changeView("browse")}>
            Frame<span>finder</span>
          </button>

          <nav aria-label="Primary navigation">
            <button className={view === "browse" ? "active" : ""} onClick={() => changeView("browse")}>
              Browse
            </button>
            <button className={view === "favorites" ? "active" : ""} onClick={() => changeView("favorites")}>
              <HeartIcon filled={view === "favorites"} />
              Favorites
              {favorites.length > 0 && <span className="favorite-count">{favorites.length}</span>}
            </button>
            <button className={view === "ai" ? "active" : ""} onClick={() => changeView("ai")}>
              <SparkleIcon />
              AI picks
            </button>
          </nav>

          <label className="search-box">
            <span className="sr-only">Search movies by title</span>
            <SearchIcon />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search movies"
            />
          </label>
        </div>
      </header>

      {view === "browse" && !debouncedQuery && featuredMovie && (
        <FeaturedMovie movie={featuredMovie} onOpen={setSelectedMovie} />
      )}

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-7 pb-14 pt-[38px] max-[760px]:px-[18px] max-[760px]:pb-[46px] max-[760px]:pt-[30px]">
        {view === "ai" ? (
          <AiRecommendations
            favoriteIds={favoriteIds}
            onFavorite={toggleFavorite}
            onOpen={setSelectedMovie}
          />
        ) : (
          <>
        <div className="content-heading mb-[26px] flex min-h-12 items-end justify-between gap-6 max-[760px]:flex-col max-[760px]:items-start">
          <div>
            <h1>{sectionTitle}</h1>
            {!loading && !error && <p>{resultCount.toLocaleString()} {resultCount === 1 ? "movie" : "movies"}</p>}
          </div>

          {view === "browse" && !debouncedQuery && (
            <div className="category-tabs" role="tablist" aria-label="Movie categories">
              {CATEGORIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={category === item.id}
                  className={category === item.id ? "active" : ""}
                  onClick={() => changeCategory(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {error ? (
          <div className="message-state" role="alert">
            <strong>We couldn’t load the movies.</strong>
            <p>{error}</p>
            <button type="button" onClick={() => setRequestVersion((value) => value + 1)}>Try again</button>
          </div>
        ) : noResults ? (
          <div className="message-state">
            <strong>{view === "favorites" ? "No favorites yet." : "No movies found."}</strong>
            <p>
              {view === "favorites"
                ? "Save a movie and it will stay here after you reload the page."
                : "Try a different title or check the spelling."}
            </p>
            {view === "favorites" && (
              <button type="button" onClick={() => changeView("browse")}>Browse movies</button>
            )}
          </div>
        ) : (
          <div className="movie-grid grid grid-cols-6 gap-x-[18px] gap-y-7 max-[1100px]:grid-cols-4 max-[760px]:grid-cols-3 max-[760px]:gap-x-3.5 max-[760px]:gap-y-6 max-[520px]:grid-cols-2" aria-busy={loading}>
            {loading
              ? Array.from({ length: PAGE_SIZE }, (_, index) => <div className="movie-skeleton" key={index} />)
              : visibleMovies.map((movie, index) => (
                  <MovieCard
                    key={movie.id}
                    movie={movie}
                    isFavorite={favoriteIds.has(movie.id)}
                    onFavorite={toggleFavorite}
                    onOpen={setSelectedMovie}
                    priority={index < 6}
                  />
                ))}
          </div>
        )}

        {!loading && !error && !noResults && activeTotalPages > 1 && (
          <nav className="pagination" aria-label="Movie pages">
            <button type="button" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>
              Previous
            </button>
            <span>Page {page} of {activeTotalPages.toLocaleString()}</span>
            <button type="button" disabled={page >= activeTotalPages} onClick={() => setPage((value) => value + 1)}>
              Next
            </button>
          </nav>
        )}
          </>
        )}
      </main>

      <footer>
        Built for{" "}
        <a href="https://www.flowlaunch.in" target="_blank" rel="noreferrer">
          FlowLaunch
        </a>{" "}
        — Aarav Chandel
      </footer>

      {selectedMovie && (
        <MovieModal
          movie={selectedMovie}
          isFavorite={favoriteIds.has(selectedMovie.id)}
          onFavorite={toggleFavorite}
          onClose={() => setSelectedMovie(null)}
        />
      )}
    </div>
  );
}
