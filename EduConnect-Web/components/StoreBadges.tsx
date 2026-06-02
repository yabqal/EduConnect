import Image from "next/image";

import { site } from "../lib/constants";

const badges = [
  {
    label: "Get it on Google Play",
    image: "/google-play-badge.svg",
    href: site.stores.google,
  },
  {
    label: "Download on the App Store",
    image: "/app-store-badge.svg",
    href: site.stores.apple,
  },
];

export default function StoreBadges({ center = false }) {
  return (
    <div className={`flex flex-wrap gap-3 ${center ? "justify-center" : ""}`}>
      {badges.map((badge) => (
        <a
          key={badge.label}
          href={badge.href}
          target="_blank"
          rel="noopener noreferrer"
          className="transition hover:-translate-y-0.5"
        >
          <Image src={badge.image} alt={badge.label} width={168} height={50} priority />
        </a>
      ))}
    </div>
  );
}
