import Image from "next/image";

export interface TravelMedia {
  url: string;
  alt: string;
  width: number;
  height: number;
  caption?: string | null;
}

export function TravelImage({ media, className = "", sizes = "(max-width: 680px) 100vw, 33vw", priority = false, quality = 65 }: {
  media: TravelMedia; className?: string; sizes?: string; priority?: boolean; quality?: 65 | 75;
}) {
  return (
    <Image src={media.url} alt={media.alt} width={media.width} height={media.height}
      className={className} sizes={sizes} quality={quality} preload={priority} />
  );
}
