import "./globals.css";
import type { Metadata } from "next";
import { ThemeProvider } from "@/components/theme-provider";
import { startCron } from "@/lib/scheduler";

export const metadata: Metadata = {
  title: "Nakh Genetic Atlas",
  description: "Scrape and visualize Y-DNA haplogroups for Nakh peoples."
};

if (typeof window === "undefined") {
  startCron();
}

const RootLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
};

export default RootLayout;
