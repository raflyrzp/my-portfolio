import {
  getBiodata,
  getCertificates,
  getCommittees,
  getCVConfig,
  getEducation,
  getExperiences,
  getOrganizations,
  getProjects,
  getSkills,
} from "@/lib/getData";
import type {
  Activity,
  CV,
  CVContact,
  CVConfig,
  CVLang,
  CVSection,
  CVSectionConfig,
  LocalizedList,
  LocalizedString,
} from "@/types";

const DATE = /^([A-Za-z]+)\s+(\d{4})$/;
const NOW = /^(now|present)$/i;

/** Turns the website's JSON (+ data/cv.json config) into a language-resolved CV. */
export async function buildCv(lang: CVLang): Promise<CV | null> {
  const [
    config,
    bio,
    education,
    experiences,
    projects,
    organizations,
    committees,
    certificates,
    skills,
  ] = await Promise.all([
    getCVConfig(),
    getBiodata(),
    getEducation(),
    getExperiences(),
    getProjects(),
    getOrganizations(),
    getCommittees(),
    getCertificates(),
    getSkills(),
  ]);

  if (!config || !bio.name) return null;

  const loc = (v?: LocalizedString) => v?.[lang] || v?.en || "";
  const locList = (v?: LocalizedList) => (v?.[lang]?.length ? v[lang] : v?.en) ?? [];
  const month = (m: string) => config.months?.[lang]?.[m] ?? m;

  // "Aug 2025" -> "Agt 2025", "Now" -> "Sekarang"
  const date = (d: string) => {
    const t = d.trim();
    if (NOW.test(t)) return loc(config.present);
    const m = DATE.exec(t);
    return m ? `${month(m[1])} ${m[2]}` : t;
  };

  // Same-year ranges collapse: "Jul 2025" + "Sep 2025" -> "Jul - Sep 2025"
  const period = (start: string, end?: string | null) => {
    if (!end || end === start) return date(start);
    const s = DATE.exec(start.trim());
    const e = DATE.exec(end.trim());
    if (s && e && s[2] === e[2]) return `${month(s[1])} - ${date(end)}`;
    return `${date(start)} - ${date(end)}`;
  };

  const fill = (template: string) => template.replaceAll("{name}", bio.name);
  const limited = <T,>(items: T[], cfg: CVSectionConfig) =>
    cfg.limit ? items.slice(0, cfg.limit) : items;

  // ---- header ----
  const contacts: CVContact[] = [];
  if (bio.phone) contacts.push({ text: bio.phone });
  if (bio.email) contacts.push({ text: bio.email, href: `mailto:${bio.email}` });
  for (const key of config.header.socials) {
    const social = bio.socials.find(
      (s) => (s.icon || s.label).toLowerCase() === key.toLowerCase()
    );
    if (social) {
      contacts.push({
        text: social.url.replace(/^https?:\/\//, ""),
        href: social.url,
      });
    }
  }

  const activityEntries = (items: Activity[]) =>
    items.map((a) => ({
      title: a.name,
      subtitle: loc(a.role),
      period: period(a.start, a.end),
      highlights: locList(a.highlights),
    }));

  // ---- sections ----
  const sections: CVSection[] = [];
  for (const cfg of config.sections) {
    const heading = loc(cfg.heading);
    let section: CVSection | null = null;

    switch (cfg.type) {
      case "education":
        section = {
          type: "education",
          heading,
          items: limited(education, cfg).map((e) => ({
            institution: e.institution,
            degree: loc(e.degree),
            period: period(e.start, e.end),
            highlights: locList(e.highlights),
          })),
        };
        break;

      case "experience":
        section = {
          type: "entries",
          heading,
          items: limited(experiences, cfg).map((x) => {
            const text = loc(x.description);
            return {
              title: x.role,
              subtitle: x.company,
              period: period(x.start, x.end),
              highlights:
                cfg.bullets === "paragraph"
                  ? [text]
                  : text.split(/(?<=[.!?])\s+/).filter(Boolean),
            };
          }),
        };
        break;

      case "projects":
        section = {
          type: "entries",
          heading,
          items: limited(projects, cfg).map((p) => {
            const paragraph = cfg.fields
              .map((f) => loc(p[f]))
              .filter(Boolean)
              .join(" ");
            const highlights = paragraph ? [paragraph] : [];
            if (cfg.techLabel && p.tags.length) {
              highlights.push(`${loc(cfg.techLabel)}: ${p.tags.join(", ")}`);
            }
            return {
              title: p.title,
              subtitle: p.role,
              period: p.year,
              highlights,
            };
          }),
        };
        break;

      case "organizations":
        section = {
          type: "entries",
          heading,
          items: activityEntries(limited(organizations, cfg)),
        };
        break;

      case "committees":
        section = {
          type: "entries",
          heading,
          items: activityEntries(limited(committees, cfg)),
        };
        break;

      case "certifications":
        section = {
          type: "certifications",
          heading,
          idLabel: config.idLabel,
          items: limited(certificates, cfg).map((c) => ({
            title: c.title,
            issuer: c.issuer,
            date: c.expires
              ? `${date(c.issued)} – ${date(c.expires)}`
              : date(c.issued),
            credentialId: c.credentialId || undefined,
          })),
        };
        break;

      case "skills":
        section = {
          type: "skills",
          heading,
          items: limited(skills, cfg).map((s) => ({
            label: s.category,
            items: s.items,
          })),
        };
        break;
    }

    if (section && section.items.length > 0) sections.push(section);
  }

  return {
    meta: {
      fileName: fill(config.fileName),
      title: fill(config.title),
      language: lang,
    },
    header: { name: bio.name, contacts, location: bio.location },
    summary: loc(bio.about) || loc(bio.headline),
    sections,
  };
}

export type { CVConfig };
