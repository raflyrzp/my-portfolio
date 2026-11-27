export type LocalizedString = {
  en: string;
  id: string;
};

export type Bio = {
  name: string;
  role: string;
  location: string;
  email: string;
  phone?: string;
  headline: LocalizedString;
  about?: LocalizedString;
  socials: { label: string; url: string; icon?: string }[];
  photo: string;
};

export type Project = {
  title: string;
  role?: string;
  description: LocalizedString;
  year: string;
  tags: string[];
  cover: string;
  link?: string | null;
  repo?: string | { label: string; url: string }[] | null;
  featured?: boolean;
  problem?: LocalizedString;
  planning?: LocalizedString;
  architecture?: LocalizedString;
  result?: LocalizedString;
};

export type Experience = {
  company: string;
  role: string;
  type?: string;
  start: string;
  end: string;
  description: LocalizedString;
  skills?: string[];
  logo?: string;
};

export type Skill = {
  category: string;
  icon?: string;
  items: string[];
};

export type CertificateFileType = "png" | "jpg" | "jpeg";

export type Certificate = {
  title: string;
  issuer: string;
  issued: string;
  expires?: string | null;
  credentialId?: string;
  url?: string;
  thumbnail?: string;
  file?: string;
  fileType?: CertificateFileType;
  skills?: string[];
  featured?: boolean;
};

export type LocalizedList = {
  en: string[];
  id: string[];
};

/* ---------- CV source data (education / organizations / committees) ---------- */

export type Education = {
  institution: string;
  degree: LocalizedString;
  start: string;
  end?: string | null;
  highlights: LocalizedList;
};

/** Used for both organizations.json and committees.json */
export type Activity = {
  name: string;
  role: LocalizedString;
  start: string;
  end?: string | null;
  highlights: LocalizedList;
};

/* ---------- CV config — data/cv.json ---------- */

export type CVLang = keyof LocalizedString;

type CVSectionBase = {
  heading: LocalizedString;
  /** Max items to print; null/undefined = all. */
  limit?: number | null;
};

export type CVSectionConfig =
  | (CVSectionBase & {
      type:
        | "education"
        | "organizations"
        | "committees"
        | "certifications"
        | "skills";
    })
  | (CVSectionBase & {
      type: "experience";
      /** "sentences" splits the description into bullets; "paragraph" keeps one. */
      bullets?: "sentences" | "paragraph";
    })
  | (CVSectionBase & {
      type: "projects";
      /** Which localized project fields are joined into the paragraph. */
      fields: ("description" | "problem" | "planning" | "architecture" | "result")[];
      /** If set, adds a "<label>: tag, tag" bullet from project.tags. */
      techLabel?: LocalizedString;
    });

export type CVConfig = {
  /** `{name}` is replaced with the biodata name. */
  fileName: string;
  title: string;
  header: { socials: string[] };
  present: LocalizedString;
  idLabel?: string;
  /** Optional month-name translations, e.g. { id: { May: "Mei" } }. */
  months?: Partial<Record<CVLang, Record<string, string>>>;
  sections: CVSectionConfig[];
};

/* ---------- Resolved CV (what the PDF renders) ---------- */

export type CVContact = { text: string; href?: string };

export type CVEducation = {
  institution: string;
  degree: string;
  period: string;
  highlights: string[];
};

export type CVEntry = {
  title: string;
  subtitle?: string;
  period: string;
  highlights: string[];
};

export type CVCertification = {
  title: string;
  issuer: string;
  date?: string;
  credentialId?: string;
};

export type CVSkillGroup = { label: string; items: string[] };

export type CVSection =
  | { type: "education"; heading: string; items: CVEducation[] }
  | { type: "entries"; heading: string; items: CVEntry[] }
  | {
      type: "certifications";
      heading: string;
      idLabel?: string;
      items: CVCertification[];
    }
  | { type: "skills"; heading: string; items: CVSkillGroup[] };

export type CV = {
  meta: { fileName: string; title: string; language?: string };
  header: { name: string; contacts: CVContact[]; location?: string };
  summary?: string;
  sections: CVSection[];
};
