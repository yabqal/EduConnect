import { BriefcaseBusiness, ExternalLink, Music4, Send, Video } from "lucide-react";

import { socialLinks } from "../lib/constants";

const icons = {
  YouTube: Video,
  Telegram: Send,
  TikTok: Music4,
  LinkedIn: BriefcaseBusiness,
};

export default function SocialLinks({ centered = false, compact = false }) {
  return (
    <div className={`flex flex-wrap gap-3 ${centered ? "justify-center" : ""}`}>
      {socialLinks.map((item) => {
        const Icon = icons[item.label] || ExternalLink;

        return (
          <a
            key={item.label}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white text-slate-700 transition hover:border-blue-200 hover:text-brand-blue ${
              compact ? "px-3 py-1.5 text-sm" : "px-4 py-2 text-sm font-medium"
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{item.label}</span>
          </a>
        );
      })}
    </div>
  );
}
