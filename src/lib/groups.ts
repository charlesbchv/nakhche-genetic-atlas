export type GroupSlug = "chechen" | "ingush" | "tushin";

export type GroupDefinition = {
  slug: GroupSlug;
  title: string;
  subtitle: string;
  sourceUrl: string;
  flag: string;
};

export const GROUPS: GroupDefinition[] = [
  {
    slug: "chechen",
    title: "Chechen (Noahcho) Project",
    subtitle: "FamilyTreeDNA public Y-DNA project for Chechen participants.",
    sourceUrl:
      "https://www.familytreedna.com/public/Chechen-Noahcho?iframe=ydna-results-overview",
    flag: "/assets/flags/chechnya.svg"
  },
  {
    slug: "ingush",
    title: "Ingush Project",
    subtitle: "FamilyTreeDNA public Y-DNA project for Ingush participants.",
    sourceUrl:
      "https://www.familytreedna.com/public/ingush?iframe=ydna-results-overview",
    flag: "/assets/flags/ingushetia.svg"
  },
  {
    slug: "tushin",
    title: "Tushin (Batsbi) Project",
    subtitle:
      "Placeholder for Tushin/Batsbi lineage data pending public dataset availability.",
    sourceUrl: "https://www.familytreedna.com/public/",
    flag: "/assets/flags/tushin.svg"
  }
];

export const GROUP_LOOKUP = GROUPS.reduce<Record<GroupSlug, GroupDefinition>>(
  (acc, group) => {
    acc[group.slug] = group;
    return acc;
  },
  {} as Record<GroupSlug, GroupDefinition>
);
