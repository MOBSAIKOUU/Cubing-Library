// WCA event catalog: https://documents.worldcubeassociation.org/edudoc/competitor-tutorial/tutorial.pdf
// Array order is the display order; keep each event's areas next to its name.
export const events = [
  { id: "222", name: "2x2", areas: ["Ortega", "CLL", "EG"] },
  { id: "333", name: "3x3", areas: ["F2L", "OLL", "PLL"] },
  {
    id: "444",
    name: "4x4",
    areas: ["Reduction", "Last layer", "Parity"],
  },
  {
    id: "555",
    name: "5x5",
    areas: ["Reduction", "Last layer", "Parity"],
  },
  {
    id: "666",
    name: "6x6",
    areas: ["Reduction", "Last layer", "Parity"],
  },
  {
    id: "777",
    name: "7x7",
    areas: ["Reduction", "Last layer", "Parity"],
  },
  { id: "333oh", name: "3x3 One-Handed", areas: ["F2L", "OLL", "PLL"] },
  {
    id: "333fm",
    name: "3x3 Fewest Moves",
    areas: ["Blockbuilding", "Insertions"],
  },
  { id: "333bf", name: "3x3 Blindfolded", areas: ["Edges", "Corners"] },
  {
    id: "444bf",
    name: "4x4 Blindfolded",
    areas: ["Centers", "Edges", "Corners"],
  },
  {
    id: "555bf",
    name: "5x5 Blindfolded",
    areas: ["Centers", "Edges", "Corners"],
  },
  { id: "333mbf", name: "3x3 Multi-Blind", areas: ["Edges", "Corners"] },
  { id: "minx", name: "Megaminx", areas: ["F2L", "Last layer"] },
  { id: "pyram", name: "Pyraminx", areas: ["Last layer"] },
  { id: "skewb", name: "Skewb", areas: ["Last layer"] },
  {
    id: "sq1",
    name: "Square-1",
    areas: ["Cube shape", "Orientation", "Permutation", "Parity"],
  },
  { id: "clock", name: "Clock", areas: ["Methods"] },
];

export function areaSlug(name) {
  return name.toLowerCase().replaceAll(" ", "-");
}
