import pkg from "../../package.json";

/**
 * Central site configuration — edit these values to point at your real
 * accounts. Kept in one place so the footer, contact section, and metadata
 * stay in sync.
 */
export const SITE = {
  name: "Nakh Genetic Atlas",
  description:
    "An open atlas of the paternal (Y-DNA) lineages of the Chechen, Ingush, and Tushin peoples.",
  version: pkg.version,
  contactEmail: "contact@nakh-genetics.org",
  supportUrl: "https://buymeacoffee.com/nakhche",
  social: {
    github: "https://github.com/charlesbchv",
    linkedin: "https://www.linkedin.com/",
    discord: "https://discord.com/"
  }
} as const;

export const CONTACT_PROFILES = [
  "Developers",
  "Geneticists",
  "Bioinformaticians",
  "UX/UI Designers",
  "Data Scientists",
  "Physicians",
  "Students",
  "Open-source contributors"
] as const;
