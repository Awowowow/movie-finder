import "./globals.css";

export const metadata = {
  title: "Framefinder",
  description: "Browse, search, and save movies powered by TMDB.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
