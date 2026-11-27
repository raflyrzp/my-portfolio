import {
  Document,
  Font,
  Link,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import type {
  CV,
  CVCertification,
  CVEducation,
  CVEntry,
  CVSection,
  CVSkillGroup,
} from "@/types";

/**
 * ATS-friendly CV. Every string shown here comes from `data/cv.json`;
 * this file only decides how it is laid out.
 *
 * Uses the built-in Helvetica (metrically identical to Arial) so the PDF holds
 * real, selectable, single-column text with no images or tables.
 */

// Never split words with hyphens — keeps text extraction clean for ATS parsers.
Font.registerHyphenationCallback((word) => [word]);

const INK = "#1e1e1e";
const MUTED = "#737373";
const RULE = "#555555";
// Right gutter for bullet text, so it stays clear of the date column.
const DATE_GUTTER = 110;

const s = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 11,
    lineHeight: 1.36,
    color: INK,
    paddingTop: 28,
    paddingBottom: 34,
    paddingLeft: 36,
    paddingRight: 38,
  },
  name: { fontFamily: "Helvetica-Bold", fontSize: 20, lineHeight: 1.2 },
  contact: { color: MUTED, marginTop: 4 },
  contactLink: { color: MUTED, textDecoration: "none" },
  summary: { marginTop: 6, textAlign: "justify" },

  section: { marginTop: 7 },
  heading: {
    fontFamily: "Helvetica-Bold",
    fontSize: 12,
    paddingBottom: 4,
    borderBottomWidth: 0.75,
    borderBottomColor: RULE,
    marginBottom: 9,
  },

  item: { marginBottom: 11 },
  listEnd: { marginBottom: 11 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  titleBox: { flex: 1 },
  period: {
    fontFamily: "Helvetica-Bold",
    marginLeft: 8,
    textAlign: "right",
  },
  bold: { fontFamily: "Helvetica-Bold" },

  bullet: { flexDirection: "row" },
  bulletMark: { width: 19, paddingLeft: 8 },
  bulletText: { flex: 1, textAlign: "justify" },
  bulletTextPlain: { flex: 1 },
  inset: { paddingRight: DATE_GUTTER },
});

function Bullet({
  children,
  justify = true,
}: {
  children: React.ReactNode;
  justify?: boolean;
}) {
  return (
    <View style={s.bullet}>
      <Text style={s.bulletMark}>•</Text>
      <Text style={justify ? s.bulletText : s.bulletTextPlain}>{children}</Text>
    </View>
  );
}

function Highlights({ items }: { items: string[] }) {
  return (
    <View style={s.inset}>
      {items.map((text, i) => (
        <Bullet key={i}>{text}</Bullet>
      ))}
    </View>
  );
}

function Education({ item }: { item: CVEducation }) {
  return (
    <View style={s.item} wrap={false}>
      <View style={s.row}>
        <View style={s.titleBox}>
          <Text style={s.bold}>{item.institution}</Text>
          <Text>{item.degree}</Text>
        </View>
        <Text style={s.period}>{item.period}</Text>
      </View>
      <Highlights items={item.highlights} />
    </View>
  );
}

function Entry({ item }: { item: CVEntry }) {
  return (
    <View style={s.item} wrap={false}>
      <View style={s.row}>
        <Text style={s.titleBox}>
          <Text style={s.bold}>{item.title}</Text>
          {item.subtitle ? `, ${item.subtitle}` : ""}
        </Text>
        <Text style={s.period}>{item.period}</Text>
      </View>
      <Highlights items={item.highlights} />
    </View>
  );
}

function certificationLine(c: CVCertification, idLabel: string) {
  let line = `${c.title} — ${c.issuer}`;
  if (c.date) line += ` (${c.date})`;
  if (c.credentialId) line += `, ${idLabel}: ${c.credentialId}`;
  return line;
}

function Skill({ group }: { group: CVSkillGroup }) {
  return (
    <Bullet justify={false}>
      <Text style={s.bold}>{group.label}:</Text> {group.items.join(", ")}
    </Bullet>
  );
}

function Section({ section }: { section: CVSection }) {
  const heading = <Text style={s.heading}>{section.heading}</Text>;

  let items: React.ReactNode[];
  switch (section.type) {
    case "education":
      items = section.items.map((item, i) => <Education key={i} item={item} />);
      break;
    case "entries":
      items = section.items.map((item, i) => <Entry key={i} item={item} />);
      break;
    case "certifications":
      items = section.items.map((c, i) => (
        <Bullet key={i} justify={false}>
          {certificationLine(c, section.idLabel ?? "ID")}
        </Bullet>
      ));
      break;
    case "skills":
      items = section.items.map((group, i) => <Skill key={i} group={group} />);
      break;
  }

  // Short bullet lists stay together on one page; long sections may flow
  // across pages, but the heading always travels with its first item.
  const isList = section.type === "certifications" || section.type === "skills";
  if (isList) {
    return (
      <View style={[s.section, s.listEnd]} wrap={false}>
        {heading}
        {items}
      </View>
    );
  }

  const [first, ...rest] = items;
  return (
    <View style={s.section}>
      <View wrap={false}>
        {heading}
        {first}
      </View>
      {rest}
    </View>
  );
}

export default function CvDocument({ cv }: { cv: CV }) {
  const { header, summary, sections, meta } = cv;

  return (
    <Document
      title={meta.title}
      author={header.name}
      language={meta.language}
      creator={header.name}
      producer={header.name}
    >
      <Page size="A4" style={s.page}>
        <Text style={s.name}>{header.name.toUpperCase()}</Text>

        <Text style={s.contact}>
          {header.contacts.map((c, i) => (
            <Text key={i}>
              {i > 0 ? " | " : ""}
              {c.href ? (
                <Link src={c.href} style={s.contactLink}>
                  {c.text}
                </Link>
              ) : (
                c.text
              )}
            </Text>
          ))}
        </Text>
        {header.location ? (
          <Text style={s.contact}>{header.location}</Text>
        ) : null}

        {summary ? <Text style={s.summary}>{summary}</Text> : null}

        {sections.map((section, i) => (
          <Section key={i} section={section} />
        ))}
      </Page>
    </Document>
  );
}
