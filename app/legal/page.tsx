import type { Metadata } from "next";
import { LegalClient } from "@/components/legal-client";

export const metadata: Metadata = {
  title: "Legal & Privacy — Nakh Genetic Atlas"
};

const LegalPage = () => {
  return <LegalClient />;
};

export default LegalPage;
