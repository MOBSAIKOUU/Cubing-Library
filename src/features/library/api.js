import { supabase, unwrap } from "../../lib/supabase.js";
import {
  PLL_NAMES,
  T_DEFINITION,
  T_PERM,
} from "@cubing-library/algorithm-core";

export async function loadLibrary() {
  if (!supabase)
    return {
      demo: true,
      cases: PLL_NAMES.map((name, index) => ({
        id: name,
        slug: name.toLowerCase(),
        name: `${name}-perm`,
        sort_order: index,
      })),
      definitions: [
        { ...T_DEFINITION, id: "t-fixture", case_id: "T", version: 1 },
      ],
      algorithms: [],
      revisions: [],
      profiles: [],
      fixture: {
        notation: T_PERM,
        notes:
          "Development fixture. Mathematically tested; awaiting independent human review.",
      },
    };
  // Restrict this milestone to the CFOP PLL set even after other sets are added.
  const puzzle = unwrap(
    await supabase
      .from("puzzle_types")
      .select("id")
      .eq("slug", "3x3x3")
      .single(),
  );
  const method = unwrap(
    await supabase
      .from("methods")
      .select("id")
      .eq("puzzle_type_id", puzzle.id)
      .eq("slug", "cfop")
      .single(),
  );
  const set = unwrap(
    await supabase
      .from("case_sets")
      .select("id")
      .eq("method_id", method.id)
      .eq("slug", "pll")
      .single(),
  );
  const cases = unwrap(
    await supabase
      .from("cases")
      .select("*")
      .eq("case_set_id", set.id)
      .order("sort_order"),
  );
  const ids = cases.map((c) => c.id);
  if (!ids.length)
    return {
      demo: false,
      cases,
      definitions: [],
      algorithms: [],
      revisions: [],
      profiles: [],
    };
  const [definitions, algorithms, revisions, profiles] = await Promise.all([
    supabase
      .from("case_definitions")
      .select("*")
      .in("case_id", ids)
      .order("version", { ascending: false }),
    supabase.from("algorithms").select("*").in("case_id", ids),
    supabase
      .from("algorithm_revisions")
      .select("*")
      .in("case_id", ids)
      .order("revision_number", { ascending: false }),
    supabase.from("profiles").select("id,username,display_name"),
  ]);
  return {
    demo: false,
    cases,
    definitions: unwrap(definitions),
    algorithms: unwrap(algorithms),
    revisions: unwrap(revisions),
    profiles: unwrap(profiles),
  };
}
