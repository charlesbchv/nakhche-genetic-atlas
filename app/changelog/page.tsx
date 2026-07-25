import type { Metadata } from "next";
import { ChangelogClient } from "@/components/changelog-client";

export const metadata: Metadata = {
  title: "Changelog — Nakh Genetic Atlas"
};

const ChangelogPage = () => {
  return <ChangelogClient />;
};

export default ChangelogPage;
