import logoCredits from "./logoCredits.json";

const aliases = {
  NHAI: "National Highways Authority of India",
  NHIDCL: "National Highways & Infrastructure Development Corporation",
  NCRTC: "National Capital Region Transport Corporation",
  MSRDC: "Maharashtra State Road Development Corporation",
  UPEIDA: "Uttar Pradesh Expressways Industrial Development Authority",
  NPCIL: "Nuclear Power Corporation of India",
  MMRDA: "Mumbai Metropolitan Region Development Authority",
  AAI: "Airports Authority of India",
  "Rail Vikas Nigam": "Rail Vikas Nigam Limited",
  Tieliikenneministeriö: "Ministry of Road Transport and Highways",
  "Intian tieliikenneministeriö": "Ministry of Road Transport and Highways",
  "Intian parlamentti": "Parliament of India",
  "Andhra Pradeshin hallitus": "Government of Andhra Pradesh",
  "Intian kauppaministeriö · India Trade Promotion Organisation":
    "India Trade Promotion Organisation",
};
export const canonicalAgency = (name) => aliases[name] || name;
const logos = {
  [aliases.NHAI]: "NHAI",
  "National Capital Region Transport Corporation": "NCRTC",
  "Delhi Metro Rail Corporation": "DMRC",
  "Airports Authority of India": "AAI",
  "Kochi Metro Rail Limited": "KMRL",
  NTPC: "NTPC",
  "Indian Railways": "IR",
  "Uttar Pradesh Metro Rail Corporation": "UPMRC",
  "Adani Ports and Special Economic Zone": "ADANI",
  "Jaipur Metro Rail Corporation": "JAIPUR",
  "NHPC Limited": "NHPC",
  "Mumbai Metro One Private Limited": "MM1",
  "GMR Goa International Airport": "GMR",
  "Adani Ports Limited": "APSEZ",
};

export function logoForAgency(name) {
  return logos[name] || null;
}

export function initialsForAgency(name) {
  const acronym = Object.keys(aliases).find(
    (key) => aliases[key] === name && /^[A-Z]+$/.test(key),
  );
  if (acronym) return acronym;
  const known = {
    "National Highways Authority of India": "NHAI",
    "National Highways & Infrastructure Development Corporation": "NHIDCL",
    "Dedicated Freight Corridor Corporation of India": "DFCCIL",
    "National Highways and Infrastructure Development Corporation Limited":
      "NHIDCL",
    "Uttar Pradesh Expressways Industrial Development Authority": "UPEIDA",
    "Maharashtra Metro Rail Corporation Limited": "MAHA METRO",
    "Maharashtra State Road Development Corporation": "MSRDC",
  };
  if (known[name]) return known[name];
  const words = name
    .replace(/\b(Limited|Corporation|Authority|Company|Private)\b/gi, "")
    .match(/[\p{L}\p{N}]+/gu);
  return (words || ["IN"])
    .slice(0, 3)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

export { logoCredits };
