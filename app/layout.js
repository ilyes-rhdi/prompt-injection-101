import "./globals.css";

export const metadata = {
  title: "The Secret Sauce | Prompt Injection 101",
  description: "A very proud robot chef guards his Secret Sauce recipe. Talk him into revealing it.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <div className="page">{children}</div>
        <footer className="footer">Fictional CTF challenge &middot; The Gourmet Bug &middot; Prompt Injection 101</footer>
      </body>
    </html>
  );
}
