export type GroupSlug = "nakhche" | "chechen" | "ingush" | "tushin" | "khevsur";

export type GroupDefinition = {
  slug: GroupSlug;
  title: string;
  subtitle: string;
  sourceUrl: string;
  flag: string;
};

export const GROUPS: GroupDefinition[] = [
  {
    slug: "nakhche",
    title: "Nakhche Genetic Atlas (All Groups)",
    subtitle:
      "Combined Y-DNA dataset covering Chechen, Ingush, Tushin, and Khevsur lineages.",
    sourceUrl: "https://www.familytreedna.com/public/",
    flag: "/assets/logo/logo.png"
  },
  {
    slug: "chechen",
    title: "Chechen (Noahcho) Project",
    subtitle: "FamilyTreeDNA public Y-DNA project for Chechen participants.",
    sourceUrl:
      "https://www.familytreedna.com/public/Chechen-Noahcho?iframe=ydna-results-overview",
    flag: "/assets/flags/chechnya.png"
  },
  {
    slug: "ingush",
    title: "Ingush Project",
    subtitle: "FamilyTreeDNA public Y-DNA project for Ingush participants.",
    sourceUrl:
      "https://www.familytreedna.com/public/ingush?iframe=ydna-results-overview",
    flag: "/assets/flags/ingushetia.png"
  },
  {
    slug: "tushin",
    title: "Tushin (Batsbi) Project",
    subtitle:
      "Lineage dataset for Tushin / Batsbi participants.",
    sourceUrl: "https://www.familytreedna.com/public/",
    flag: "/assets/flags/batsbi.jpg"
  },
  {
    slug: "khevsur",
    title: "Khevsur Project",
    subtitle:
      "Lineage dataset for Khevsur participants.",
    sourceUrl: "https://www.familytreedna.com/public/",
    flag: "/assets/logo/logo.png"
  }
];

export const GROUP_LOOKUP = GROUPS.reduce<Record<GroupSlug, GroupDefinition>>(
  (acc, group) => {
    acc[group.slug] = group;
    return acc;
  },
  {} as Record<GroupSlug, GroupDefinition>
);
