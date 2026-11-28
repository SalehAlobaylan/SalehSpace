import { isAdminAuthenticated } from "@/lib/adminAuth";
import { getAdminClippingsData } from "@/lib/commitStories";
import { buildVolumeCreativePrompt } from "@/lib/beaconLocator";
import ClippingsStudio from "@/components/admin/ClippingsStudio";

export const dynamic = "force-dynamic";

export default async function AdminClippingsPage() {
  const authed = await isAdminAuthenticated();
  let initialData = null;
  let initialPrompt = "";

  if (authed) {
    try {
      initialData = await getAdminClippingsData();
      initialPrompt = buildVolumeCreativePrompt(initialData.stories);
    } catch (err) {
      console.error("AdminClippingsPage data load error:", err);
    }
  }

  return (
    <ClippingsStudio
      initialAuthenticated={authed}
      initialData={initialData}
      initialPrompt={initialPrompt}
    />
  );
}
