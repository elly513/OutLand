import "./globals.css";
import { Fraunces, Inter } from "next/font/google";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-heading" });
const inter = Inter({ subsets: ["latin"], variable: "--font-body" });

export const metadata = {
  title: "OutLand",
  description: "Hikes, waterfalls and walks with friends.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable}`}>
      <body>
        {children}
        <footer className="footer">
          OutLand · Created by Elias · <a href="https://wa.me/254113197469">Chat on WhatsApp</a>
        </footer>
      </body>
    </html>
  );
}