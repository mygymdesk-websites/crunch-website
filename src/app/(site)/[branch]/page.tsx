import { notFound } from "next/navigation";

import { getLocations } from "@/lib/site-settings";

/** Branch page — /vasant-kunj, /gurgaon. Built out in the V2 pass. */
export default async function BranchPage({
  params,
}: {
  params: Promise<{ branch: string }>;
}) {
  const { branch } = await params;
  const location = (await getLocations()).find((l) => l.slug === branch);
  if (!location) notFound();
  return <div className="p-10">{location.name}</div>;
}
