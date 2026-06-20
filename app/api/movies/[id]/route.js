import { NextResponse } from "next/server";
import { fetchTmdb } from "@/lib/tmdb";

export async function GET(_request, { params }) {
  const { id } = await params;

  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ message: "Invalid movie id." }, { status: 400 });
  }

  try {
    const movie = await fetchTmdb(`/movie/${id}`, {
      language: "en-US",
      append_to_response: "credits,videos",
    });

    return NextResponse.json(movie);
  } catch (error) {
    return NextResponse.json(
      { message: error.message || "Movie details could not be loaded." },
      { status: 500 },
    );
  }
}
