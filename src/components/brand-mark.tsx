import { Compass } from "lucide-react";
import { TravelImage, type TravelMedia } from "@/components/travel-media";

export function BrandMark({ media }: { media?: TravelMedia }) {
  return media
    ? <TravelImage media={{ ...media, alt: "" }} className="brand-mark" sizes="28px" />
    : <Compass size={27} aria-hidden />;
}
