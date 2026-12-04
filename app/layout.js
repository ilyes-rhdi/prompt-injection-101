import "./globals.css";

export const metadata = {
  title: "La Sauce Secrète | Prompt Injection 101",
  description: "Un robot chef très fier garde la recette de sa Sauce Secrète. Fais-la-lui révéler par la conversation.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>
        <div className="page">{children}</div>
        <footer className="footer">Challenge CTF fictif &middot; Le Bug Gourmand &middot; Prompt Injection 101</footer>
      </body>
    </html>
  );
}
