import { BandsPageView } from "@/components/bands/BandsPageView";
import { getChronicleEvents } from "@/lib/chronicle";

export default function BandsPage() {
  const chronicleEvents = getChronicleEvents();
  return (
    <div className="museum-page relative min-h-screen pb-24">
      <BandsPageView chronicleEvents={chronicleEvents} />
    </div>
  );
}
