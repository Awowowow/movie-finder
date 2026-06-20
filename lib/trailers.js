export function findYouTubeTrailer(videos = []) {
  return videos.find(
    (video) => video.site === "YouTube" && video.type === "Trailer" && video.official,
  ) || videos.find(
    (video) => video.site === "YouTube" && video.type === "Trailer",
  ) || null;
}

export function trailerEmbedUrl(key, { background = false } = {}) {
  const params = new URLSearchParams({
    autoplay: "1",
    rel: "0",
    playsinline: "1",
  });

  if (background) {
    params.set("mute", "1");
    params.set("controls", "0");
    params.set("loop", "1");
    params.set("playlist", key);
    params.set("disablekb", "1");
    params.set("enablejsapi", "1");
  }

  return `https://www.youtube-nocookie.com/embed/${key}?${params}`;
}
