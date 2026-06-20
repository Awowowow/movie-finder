import { NextResponse } from "next/server";
import fs from "node:fs";
import https from "node:https";
import path from "node:path";
import { fetchTmdb } from "@/lib/tmdb";

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);

const responseSchema = {
  type: "object",
  properties: {
    recommendations: {
      type: "array",
      minItems: 12,
      maxItems: 16,
      items: {
        type: "object",
        properties: {
          title: { type: "string", description: "Exact English release title of a real movie." },
          year: { type: "integer", description: "Four digit theatrical release year." },
          reason: { type: "string", description: "One concise sentence explaining the match." },
        },
        required: ["title", "year", "reason"],
      },
    },
  },
  required: ["recommendations"],
};

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readLocalEnvValue(name) {
  try {
    const envPath = path.join(process.cwd(), ".env.local");
    const contents = fs.readFileSync(envPath, "utf8");
    const match = contents.match(new RegExp(`^${name}=(.*)$`, "m"));
    return match?.[1]?.trim();
  } catch {
    return "";
  }
}

function getGeminiApiKey() {
  return readLocalEnvValue("GEMINI_API_KEY")
    || readLocalEnvValue("GOOGLE_API_KEY")
    || readLocalEnvValue("GOOGLE_GEMINI_API_KEY")
    || readLocalEnvValue("NEXT_PUBLIC_GEMINI_API_KEY")
    || readLocalEnvValue("VITE_GEMINI_API_KEY")
    || process.env.GEMINI_API_KEY
    || process.env.GOOGLE_API_KEY
    || process.env.GOOGLE_GEMINI_API_KEY
    || process.env.NEXT_PUBLIC_GEMINI_API_KEY
    || process.env.VITE_GEMINI_API_KEY;
}

function postGeminiJson(payload, apiKey) {
  const url = new URL(GEMINI_URL);

  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload);
    const request = https.request(
      url,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
          "x-goog-api-key": apiKey,
        },
      },
      (response) => {
        let raw = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          raw += chunk;
        });
        response.on("end", () => {
          resolve({
            ok: response.statusCode >= 200 && response.statusCode < 300,
            status: response.statusCode,
            json: async () => JSON.parse(raw || "null"),
          });
        });
      },
    );

    request.setTimeout(20000, () => {
      request.destroy(new Error("Gemini request timed out."));
    });
    request.on("error", reject);
    request.write(body);
    request.end();
  });
}

async function fetchGemini(payload, apiKey) {
  let response;
  let lastError;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      response = await postGeminiJson(payload, apiKey);

      if (!RETRYABLE_STATUS.has(response.status)) return response;
      lastError = new Error(`Gemini request failed (${response.status}).`);
    } catch (error) {
      lastError = error;
    }

    if (attempt < 2) await wait(500 * (attempt + 1));
  }

  if (response) return response;
  throw lastError || new Error("Gemini request failed.");
}

async function askGemini(prompt) {
  const apiKey = getGeminiApiKey();

  if (!apiKey) {
    throw new Error("Gemini is not configured yet. Add GEMINI_API_KEY to .env.local.");
  }

  const response = await fetchGemini({
    systemInstruction: {
      parts: [{
        text: "You are a film curator. Recommend only real, released feature films. Avoid television series, unreleased projects, duplicates, and adult titles. Use exact English release titles so another movie database can find them.",
      }],
    },
    contents: [{
      role: "user",
      parts: [{ text: `Recommend movies for this request: ${prompt}` }],
    }],
    generationConfig: {
      temperature: 0.8,
      responseMimeType: "application/json",
      responseSchema,
    },
  }, apiKey);

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(payload?.error?.message || `Gemini request failed (${response.status}).`);
  }

  const text = payload?.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("");

  if (!text) throw new Error("Gemini returned an empty recommendation.");
  return JSON.parse(text).recommendations || [];
}

async function findMovie(recommendation) {
  try {
    const data = await fetchTmdb("/search/movie", {
      query: recommendation.title,
      include_adult: false,
      language: "en-US",
      page: 1,
    });

    const expectedYear = String(recommendation.year || "");
    const match = data.results?.find(
      (movie) => movie.release_date?.startsWith(expectedYear),
    ) || data.results?.[0];

    return match ? { ...match, aiReason: recommendation.reason } : null;
  } catch {
    return null;
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const prompt = body?.prompt?.trim();

    if (!prompt || prompt.length < 3 || prompt.length > 300) {
      return NextResponse.json(
        { message: "Describe what you want to watch in 3 to 300 characters." },
        { status: 400 },
      );
    }

    const recommendations = await askGemini(prompt);
    const matches = await Promise.all(recommendations.slice(0, 16).map(findMovie));
    const unique = [];
    const seen = new Set();

    for (const movie of matches) {
      if (movie && !seen.has(movie.id)) {
        seen.add(movie.id);
        unique.push(movie);
      }
      if (unique.length === 12) break;
    }

    return NextResponse.json({ results: unique, totalResults: unique.length });
  } catch (error) {
    const status = error.message?.includes("GEMINI_API_KEY") ? 503 : 500;
    return NextResponse.json(
      { message: error.message || "Recommendations could not be generated." },
      { status },
    );
  }
}
