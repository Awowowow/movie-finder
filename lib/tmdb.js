const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const RESULTS_PER_PAGE = 12;
const TMDB_RESULTS_PER_PAGE = 20;
const TMDB_MAX_PAGE = 500;
const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getAuth() {
  const token = process.env.TMDB_API_READ_TOKEN;
  const apiKey = process.env.TMDB_API_KEY;

  if (token) {
    return {
      headers: {
        Authorization: `Bearer ${token}`,
        accept: "application/json",
      },
    };
  }

  if (apiKey) {
    return { apiKey };
  }

  throw new Error(
    "TMDB credentials are missing. Add TMDB_API_READ_TOKEN or TMDB_API_KEY to .env.local.",
  );
}

export async function fetchTmdb(path, params = {}) {
  const auth = getAuth();
  const url = new URL(`${TMDB_BASE_URL}${path}`);

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  });

  if (auth.apiKey) {
    url.searchParams.set("api_key", auth.apiKey);
  }

  let response;
  let lastError;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      response = await fetch(url, {
        headers: auth.headers,
        next: { revalidate: 300 },
      });

      if (!RETRYABLE_STATUS.has(response.status)) break;
      lastError = new Error(`TMDB request failed (${response.status}).`);
    } catch (error) {
      lastError = error;
    }

    if (attempt < 2) await wait(350 * (attempt + 1));
  }

  if (!response) {
    throw new Error(lastError?.message || "TMDB request failed.");
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.status_message || `TMDB request failed (${response.status}).`);
  }

  return response.json();
}

export async function fetchTwelveMovies({ page, query, category }) {
  const requestedPage = Math.max(1, Number(page) || 1);
  const startIndex = (requestedPage - 1) * RESULTS_PER_PAGE;
  const tmdbPage = Math.floor(startIndex / TMDB_RESULTS_PER_PAGE) + 1;
  const offset = startIndex % TMDB_RESULTS_PER_PAGE;
  const isSearch = Boolean(query);
  const path = isSearch ? "/search/movie" : `/movie/${category}`;
  const baseParams = isSearch
    ? { query, include_adult: false, language: "en-US" }
    : { language: "en-US" };

  const first = await fetchTmdb(path, { ...baseParams, page: tmdbPage });
  let combined = first.results || [];

  const reachableTmdbPages = Math.min(first.total_pages || 0, TMDB_MAX_PAGE);

  if (offset + RESULTS_PER_PAGE > TMDB_RESULTS_PER_PAGE && tmdbPage < reachableTmdbPages) {
    const second = await fetchTmdb(path, { ...baseParams, page: tmdbPage + 1 });
    combined = combined.concat(second.results || []);
  }

  const reportedResults = first.total_results || 0;
  const reachableResults = reachableTmdbPages * TMDB_RESULTS_PER_PAGE;
  const totalResults = Math.min(reportedResults, reachableResults);
  const remaining = Math.max(0, totalResults - startIndex);
  const count = Math.min(RESULTS_PER_PAGE, remaining);

  return {
    page: requestedPage,
    results: combined.slice(offset, offset + count),
    totalResults,
    totalPages: Math.ceil(totalResults / RESULTS_PER_PAGE),
  };
}
