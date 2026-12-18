import Providers from "./providers";
import "./globals.css";
import "./theme.css";

// Выбираем тему до показа страницы, чтобы тёмная тема не мигала белым.
const themeScript = `
  try {
    if (localStorage.getItem("skilllink-theme") === "dark") {
      document.documentElement.dataset.theme = "dark";
      document.documentElement.classList.add("dark");
    }
  } catch {}
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
