// Specifications apply to the scope in each project's description.
// Some lines show design values rather than measured performance.
const airports = {
  3: ["NMI / VANM", "08/26 · 3 700 m"],
  9: ["DXN / VIND", "10/28 · 3 900 m"],
  24: ["GOX / VOGA", "10/28 · 3 750 m"],
  47: ["PYG / VEPY", "02/20 · 1 700 m"],
  48: ["HGI / VEHO", "08/26"],
  130: ["AYJ / VEAY", "11/29"],
  131: ["KBK / VEKI", "11/29"],
  132: ["DGH / VEDO", "09/27"],
  133: ["DBR / VEDH", "10/28"],
  134: ["RQY / VOSH", "08/26"],
  135: ["HSR / VAHS", "05/23"],
};
const specs = {
  0: { Liikennöintinopeus: "320 km/h · tavoite", Asemia: "12" },
  1: { Kaistoja: "8 · laajennettavissa 12:een", Tienumero: "NE 4" },
  4: { "Pinta-ala": "726 km²", Tuotantomuodot: "Aurinkosähkö ja maatuuli" },
  5: {
    Rakenne: "Teräskaarisilta",
    "Pisin jänneväli": "467 m",
    Leveys: "13,5 m",
  },
  6: { Ajorata: "2 kaistaa yhdessä tunnelissa" },
  7: { Kaistoja: "2", Nopeus: "40–60 km/h" },
  8: { "Pinta-ala": "5 700 ha", Rakennusvaiheita: "4" },
  10: { Kaistoja: "6 · laajennettavissa 8:aan" },
  12: { "Asemia suunnitelmassa": "16", Varikkoja: "2" },
  13: { Rakenne: "Ristikkosilta", "Pisin jänneväli": "125 m" },
  14: { Kaistoja: "2", Tunneleita: "2" },
  15: { Liikennöintinopeus: "80 km/h" },
  17: { "Padon pituus": "3 722 m", "Padon korkeus": "39,28 m" },
  19: { "Sataman syvyys": "24 m tai enemmän" },
  20: { Rakenne: "Pystysuuntainen nostosilta", "Raiteita käytössä": "1" },
  21: { Linjoja: "3" },
  22: { Kaistoja: "6 · laajennettavissa 8:aan" },
  25: { Voimalaosiot: "3 × 250 MW" },
  27: { "Luonnollinen syvyys": "20 m", Satamatyyppi: "Avomerisatama" },
  28: { "Pysäkkejä suunnitelmassa": "38" },
  29: { Pintamateriaali: "Pronssi", Runko: "Teräs ja betoni" },
  33: { Leveys: "12,9 m", "Pisin jänneväli": "50 m" },
  34: { Kaistoja: "4 · laajennettavissa 8:aan" },
  35: { Leveys: "27 m", "Pisin jänneväli": "180 m" },
  45: { Reaktorityyppi: "VVER-1000", Yksikköteho: "1 000 MW" },
  100: { Sähköistys: "25 kV AC / 750 V DC" },
  101: { Junapituus: "3 vaunua" },
  104: { Asemia: "37" },
  105: { "Asemia käytössä": "4" },
  107: { "Asemia käytössä": "8" },
  108: { "Asemia käytössä": "25" },
  110: { Junapituus: "6 vaunua" },
  111: { "Asemia aloitusosuudella": "6" },
  113: { Asemia: "27" },
  116: { Rakenne: "Vinoköysisilta", "Pisin jänneväli": "290 m" },
  117: { Rakenne: "Vinoköysisilta", Leveys: "27,2 m" },
  118: { "Pisin jänneväli": "251 m", Leveys: "35,2 m" },
  119: { "Pisin jänneväli": "360 m", Leveys: "27 m" },
  122: { "Kaistoja leveimmillään": "14 rinnakkaisväylineen" },
  124: { Kaistoja: "6 · suunnitelma" },
  125: { Vähimmäisleveys: "10 m · suunnitelma" },
  126: { Kaistoja: "6 · suunnitelma" },
  128: { Kaistoja: "2" },
  137: { "Pinta-ala": "24 km²" },
  142: { Korkeus: "138,68 m", Voimalateho: "1 450 MW" },
  146: { Energialähde: "Kivihiili" },
  150: { Korkeus: "39,6 m", Istuntosalit: "888 + 384 paikkaa" },
  151: { "1. vaiheen pinta-ala": "107 000 m²" },
  153: { Tavoitevuosi: "2028" },
};
const railGauges = {
  0: "1 435 mm",
  5: "1 676 mm",
  12: "1 435 mm",
  13: "1 676 mm",
  15: "1 435 mm",
  20: "1 676 mm",
  23: "1 676 mm",
  112: "1 435 mm",
  116: "1 676 mm",
  221: "1 676 mm",
  222: "1 676 mm",
};
export function specifications(p) {
  const airport = airports[p.id];
  if (airport)
    return [
      ["IATA / ICAO", airport[0]],
      ["Kiitotie", airport[1]],
    ];
  const rows = Object.entries(specs[p.id] || {});
  if (railGauges[p.id]) rows.push(["Raideleveys", railGauges[p.id]]);
  return rows;
}
