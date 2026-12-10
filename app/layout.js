import "./globals.css";

export const metadata = {
  title: "MYSTERIOUS🕵🏻MEN - Global Live Voice Chat",
  description: "Join global live voice chat rooms, take a mic seat, and connect in real time.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#09090b",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased selection:bg-purple-500/30">
        {children}
      </body>
    </html>
  );
}
