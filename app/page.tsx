import { ensureSeedData, getGroupData } from "@/lib/services/genetics";
import { GROUP_LOOKUP, type GroupSlug } from "@/lib/groups";
import { HomeClient } from "@/components/home-client";

type PageProps = {
  searchParams?: Record<string, string | string[] | undefined>;
};

const resolveGroup = (groupParam?: string | string[]): GroupSlug => {
  if (!groupParam) {
    return "chechen";
  }
  const candidate = Array.isArray(groupParam) ? groupParam[0] : groupParam;
  if (candidate && candidate in GROUP_LOOKUP) {
    return candidate as GroupSlug;
  }
  return "chechen";
};

const Page = async ({ searchParams }: PageProps) => {
  const group = resolveGroup(searchParams?.group);
  await ensureSeedData();

  const initialData = await getGroupData(group);

  return <HomeClient initialGroup={group} initialData={initialData} />;
};

export default Page;
