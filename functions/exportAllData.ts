export default async function exportAllData(req: any, res: any) {
  const base44 = req.base44;
  
  try {
    const [termsResult, categoriesResult, scenariosResult] = await Promise.all([
      base44.asServiceRole.entities.WaseiEigoTerm.list({ limit: 500 }),
      base44.asServiceRole.entities.Category.list({ limit: 100 }),
      base44.asServiceRole.entities.MisinterpretationScenario.list({ limit: 100 })
    ]);

    const terms = (termsResult.items || []).map((t: any) => ({
      katakana: t.katakana,
      romaji: t.romaji,
      english_spelling: t.english_spelling,
      ja_assumed_meaning: t.ja_assumed_meaning,
      actual_english_meaning: t.actual_english_meaning,
      correct_alternative: t.correct_alternative,
      category_slug: t.category_slug,
      first_letter: t.first_letter,
      example_ja: t.example_ja,
      example_en: t.example_en,
      etymology_note: t.etymology_note,
      illustration_url: t.illustration_url,
      illustration_prompt: t.illustration_prompt,
      popularity: t.popularity
    }));

    const categories = (categoriesResult.items || []).map((c: any) => ({
      name_en: c.name_en,
      name_ja: c.name_ja,
      slug: c.slug,
      description_en: c.description_en,
      description_ja: c.description_ja,
      icon: c.icon,
      sort_order: c.sort_order
    }));

    const scenarios = (scenariosResult.items || []).map((s: any) => ({
      term_romaji: s.term_romaji,
      scenario_ja: s.scenario_ja,
      scenario_en: s.scenario_en,
      punchline_ja: s.punchline_ja,
      punchline_en: s.punchline_en,
      image_url: s.image_url
    }));

    res.json({
      total_terms: terms.length,
      total_categories: categories.length,
      total_scenarios: scenarios.length,
      terms,
      categories,
      scenarios
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message, stack: error.stack });
  }
}
