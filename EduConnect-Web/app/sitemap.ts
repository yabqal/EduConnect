import { site } from "../lib/constants";

const routes = ["", "/courses", "/institutions", "/instructors", "/contact", "/privacy", "/terms"];

export default function sitemap() {
  return routes.map((route) => ({
    url: `${site.url}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : 0.7,
  }));
}
