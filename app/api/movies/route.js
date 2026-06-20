import { NextResponse } from "next/server";
import { fetchTwelveMovies } from "@/lib/tmdb";

const CATEGORIES = new Set(["popular", "top_rated", "upcoming"]);

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("query")?.trim() || "";
  const category = searchParams.get("category") || "popular";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  if (!query && !CATEGORIES.has(category)) {
    return NextResponse.json({ message: "Unknown movie category." }, { status: 400 });
  }

  try {
    const data = await fetchTwelveMovies({ page, query, category });
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { message: error.message || "Movies could not be loaded." },
      { status: 500 },
    );
  }
}
