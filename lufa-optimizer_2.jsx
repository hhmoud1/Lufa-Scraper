import { useState, useMemo, useCallback, useRef, useEffect } from "react";

const DEMO_DATA = {
  recipes: [
    { id: "467", name: "Pepperoni Pizza With Hot Honey", slug: "pepperoni-pizza-with-hot-honey", url: "#", ingredients: [
      { name: "Organic Unpasteurised Spring Honey", supplier: "Miel de la Garde", percentUsed: 25 },
      { name: "Fine Grey Sea Salt", supplier: "Maison Orphée", percentUsed: 2 },
      { name: "Pizza Dough (frozen)", supplier: "Boulangerie Le Pain dans les Voiles", percentUsed: 100 },
      { name: "Organic Diced Tomatoes (no salt added, 2025 harvest)", supplier: "Earth Pure", percentUsed: 100 },
      { name: "Le Peppé Organic Pepperoni (sliced)", supplier: "Les Viandes Bio de Charlevoix", percentUsed: 100 },
      { name: "La Brique Mozzarella (lactose-free)", supplier: "Fromagerie St-Guillaume", percentUsed: 100 },
    ]},
    { id: "325", name: "Miso Glazed Salmon Bowl", slug: "miso-glazed-salmon-bowl", url: "#", ingredients: [
      { name: "Atlantic Salmon Chunks", supplier: "Afishionado Fishmongers", percentUsed: 100 },
      { name: "Organic Amber-White Miso", supplier: "Aliments Massawippi", percentUsed: 15 },
      { name: "Organic Amber Maple Syrup (2025 harvest)", supplier: "Érablière Varin", percentUsed: 6 },
      { name: "Organic Long Grain White Rice", supplier: "Yupik", percentUsed: 18 },
      { name: "Hass Avocado", supplier: "Bloom Avocado", percentUsed: 100 },
      { name: "Edamame (frozen, 2025 harvest)", supplier: "Mackellar Farms", percentUsed: 50 },
      { name: "Green Banner Green Onions", supplier: "Lufa Farms VSL Indoor Farm", percentUsed: 40 },
      { name: "Persian Limes (3)", supplier: "Citricos Cadillo", percentUsed: 43 },
      { name: "Organic Hemp Hearts", supplier: "River Valley Specialty Farms", percentUsed: 6 },
      { name: "Organic Apple Cider Vinegar", supplier: "Filsinger's Organic Foods", percentUsed: 3 },
    ]},
    { id: "456", name: "Banana Choc Chip Muffins", slug: "banana-choc-chip-muffins", url: "#", ingredients: [
      { name: "Fairtrade Cavendish Bananas", supplier: "Equifruit", percentUsed: 13 },
      { name: "Local Eggs (6)", supplier: "Nutri-Oeuf", percentUsed: 17 },
      { name: "Butter (salted)", supplier: "Laiterie Chagnon", percentUsed: 25 },
      { name: "Organic Unbleached All-Purpose Flour", supplier: "Milanaise", percentUsed: 20 },
      { name: "Organic Cane Sugar", supplier: "Alter Eco", percentUsed: 15 },
      { name: "Dark Chocolate Chips (72%)", supplier: "Chaleur B Chocolat", percentUsed: 50 },
      { name: "Fine Grey Sea Salt", supplier: "Maison Orphée", percentUsed: 1 },
      { name: "Organic Vanilla Extract", supplier: "Cook's Choice", percentUsed: 10 },
      { name: "Organic Baking Powder", supplier: "La Patelière", percentUsed: 5 },
      { name: "Organic Baking Soda", supplier: "La Patelière", percentUsed: 3 },
    ]},
  ]
};

// Normalize ingredient names for comparison
function normalizeIngredient(name) {
  return name
    .toLowerCase()
    .replace(/\s*\(.*?\)\s*/g, '') // remove parenthetical info
    .replace(/\b(organic|local|fairtrade|fresh|frozen)\b/gi, '')
    .replace(/\b(2024|2025|2026)\b/g, '')
    .replace(/\bharvest\b/g, '')
    .replace(/\bno salt added\b/g, '')
    .replace(/\bpack of \d+\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getIngredientKey(name) {
  const n = normalizeIngredient(name);
  // Group common variations
  const aliases = {
    'fine grey sea salt': 'salt',
    'sea salt': 'salt',
    'fleur de sel': 'salt',
    'amber maple syrup': 'maple syrup',
    'amber-white miso': 'miso',
    'rice miso': 'miso',
    'japanese style miso': 'miso',
    'green banner green onions': 'green onions',
    'green onions': 'green onions',
    'yellow onions': 'yellow onions',
    'hass avocado': 'avocado',
    'avocado': 'avocado',
    'persian limes': 'limes',
    'limes': 'limes',
    'cavendish bananas': 'bananas',
    'bananas': 'bananas',
    'eggs': 'eggs',
    'butter': 'butter',
    'unbleached all-purpose flour': 'flour',
    'all-purpose flour': 'flour',
    'extra virgin olive oil': 'olive oil',
    'olive oil': 'olive oil',
    'cane sugar': 'sugar',
    'apple cider vinegar': 'apple cider vinegar',
    'long grain white rice': 'white rice',
    'basmati rice': 'basmati rice',
    'spaghetti': 'spaghetti',
    'spaghettini': 'spaghetti',
  };
  for (const [key, val] of Object.entries(aliases)) {
    if (n.includes(key)) return val;
  }
  return n;
}

export default function LufaOptimizer() {
  const [data, setData] = useState(null);
  const [selectedRecipes, setSelectedRecipes] = useState(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [view, setView] = useState('recipes'); // 'recipes' | 'ingredients' | 'optimizer'
  const [highlightIngredient, setHighlightIngredient] = useState(null);
  const [sortBy, setSortBy] = useState('overlap'); // 'overlap' | 'name' | 'ingredients'
  const fileInputRef = useRef(null);
  const [showUpload, setShowUpload] = useState(true);

  const loadDemo = useCallback(() => {
    setData(DEMO_DATA);
    setShowUpload(false);
  }, []);

  const handleFileUpload = useCallback((e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const json = JSON.parse(ev.target.result);
        setData(json);
        setShowUpload(false);
      } catch (err) {
        alert('Invalid JSON file');
      }
    };
    reader.readAsText(file);
  }, []);

  const handlePaste = useCallback((text) => {
    try {
      const json = JSON.parse(text);
      setData(json);
      setShowUpload(false);
    } catch (err) {
      alert('Invalid JSON');
    }
  }, []);

  // Build cross-reference index
  const { ingredientIndex, recipeMap, ingredientList } = useMemo(() => {
    if (!data?.recipes) return { ingredientIndex: {}, recipeMap: {}, ingredientList: [] };

    const index = {}; // ingredientKey -> [{recipeId, recipeName, percentUsed, originalName}]
    const rMap = {};

    data.recipes.forEach(r => {
      rMap[r.id] = r;
      r.ingredients.forEach(ing => {
        const key = getIngredientKey(ing.name);
        if (!index[key]) index[key] = [];
        index[key].push({
          recipeId: r.id,
          recipeName: r.name,
          percentUsed: ing.percentUsed,
          originalName: ing.name,
          supplier: ing.supplier
        });
      });
    });

    const list = Object.entries(index)
      .map(([key, recipes]) => ({
        key,
        displayName: recipes[0].originalName,
        recipeCount: recipes.length,
        recipes
      }))
      .sort((a, b) => b.recipeCount - a.recipeCount);

    return { ingredientIndex: index, recipeMap: rMap, ingredientList: list };
  }, [data]);

  // Calculate overlap scores for unselected recipes
  const overlapScores = useMemo(() => {
    if (selectedRecipes.size === 0 || !data?.recipes) return [];

    const selectedIngKeys = new Set();
    selectedRecipes.forEach(rid => {
      const recipe = recipeMap[rid];
      if (recipe) {
        recipe.ingredients.forEach(ing => {
          selectedIngKeys.add(getIngredientKey(ing.name));
        });
      }
    });

    return data.recipes
      .filter(r => !selectedRecipes.has(r.id))
      .map(r => {
        const shared = r.ingredients.filter(ing => selectedIngKeys.has(getIngredientKey(ing.name)));
        const sharedKeys = shared.map(ing => getIngredientKey(ing.name));
        return {
          ...r,
          sharedCount: shared.length,
          sharedIngredients: shared,
          sharedKeys: [...new Set(sharedKeys)],
          overlapPct: Math.round((shared.length / r.ingredients.length) * 100)
        };
      })
      .filter(r => r.sharedCount > 0)
      .sort((a, b) => b.sharedCount - a.sharedCount);
  }, [selectedRecipes, data, recipeMap]);

  // Calculate waste analysis for selected recipes
  const wasteAnalysis = useMemo(() => {
    if (selectedRecipes.size === 0) return [];

    const ingUsage = {}; // key -> { name, totalPct, uses: [{recipe, pct}] }
    selectedRecipes.forEach(rid => {
      const recipe = recipeMap[rid];
      if (!recipe) return;
      recipe.ingredients.forEach(ing => {
        const key = getIngredientKey(ing.name);
        if (!ingUsage[key]) {
          ingUsage[key] = { name: ing.name, supplier: ing.supplier, totalPct: 0, uses: [] };
        }
        ingUsage[key].totalPct += ing.percentUsed;
        ingUsage[key].uses.push({ recipe: recipe.name, pct: ing.percentUsed });
      });
    });

    return Object.entries(ingUsage)
      .map(([key, val]) => ({
        key,
        ...val,
        efficient: val.totalPct >= 75,
        wasted: val.totalPct < 30 && val.uses.length === 1
      }))
      .sort((a, b) => a.totalPct - b.totalPct);
  }, [selectedRecipes, recipeMap]);

  const filteredRecipes = useMemo(() => {
    if (!data?.recipes) return [];
    if (!searchQuery.trim()) return data.recipes;
    const q = searchQuery.toLowerCase();
    return data.recipes.filter(r =>
      r.name.toLowerCase().includes(q) ||
      r.ingredients.some(ing => ing.name.toLowerCase().includes(q))
    );
  }, [data, searchQuery]);

  const toggleRecipe = useCallback((id) => {
    setSelectedRecipes(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  // Upload screen
  if (showUpload) {
    return (
      <div style={{
        minHeight: '100vh',
        background: '#0a0a0f',
        color: '#e0e0e0',
        fontFamily: "'IBM Plex Sans', 'Segoe UI', sans-serif",
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}>
        <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@300;400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet" />
        <div style={{ maxWidth: 560, width: '100%', textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 8 }}>🥬</div>
          <h1 style={{
            fontSize: 32,
            fontWeight: 700,
            background: 'linear-gradient(135deg, #4ade80, #22d3ee)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: 8,
            letterSpacing: '-0.02em',
          }}>Lufa Ingredient Optimizer</h1>
          <p style={{ color: '#888', fontSize: 15, marginBottom: 40, lineHeight: 1.6 }}>
            Find recipe combos that share ingredients to minimize waste and maximize value.
          </p>

          <div style={{
            background: '#13131a',
            border: '1px solid #2a2a3a',
            borderRadius: 16,
            padding: 32,
            marginBottom: 24,
          }}>
            <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16, color: '#ccc' }}>How it works</h3>
            <div style={{ textAlign: 'left', fontSize: 14, lineHeight: 1.8, color: '#999' }}>
              <p style={{ marginBottom: 12 }}><span style={{ color: '#4ade80', fontWeight: 600, fontFamily: 'IBM Plex Mono' }}>Step 1</span> — Go to the <a href="https://montreal.lufa.com/en/marketplace/category/meal-kit-catalogue" target="_blank" rel="noopener" style={{ color: '#22d3ee', textDecoration: 'none' }}>Lufa Meal Kit Catalogue</a></p>
              <p style={{ marginBottom: 12 }}><span style={{ color: '#4ade80', fontWeight: 600, fontFamily: 'IBM Plex Mono' }}>Step 2</span> — Open DevTools (F12) → Console tab</p>
              <p style={{ marginBottom: 12 }}><span style={{ color: '#4ade80', fontWeight: 600, fontFamily: 'IBM Plex Mono' }}>Step 3</span> — Paste the scraper script and press Enter</p>
              <p><span style={{ color: '#4ade80', fontWeight: 600, fontFamily: 'IBM Plex Mono' }}>Step 4</span> — Upload the downloaded JSON file below</p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileUpload}
            style={{ display: 'none' }}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            style={{
              width: '100%',
              padding: '16px 24px',
              background: 'linear-gradient(135deg, #4ade80, #22d3ee)',
              border: 'none',
              borderRadius: 12,
              color: '#0a0a0f',
              fontSize: 16,
              fontWeight: 700,
              cursor: 'pointer',
              marginBottom: 12,
              transition: 'transform 0.15s, box-shadow 0.15s',
            }}
            onMouseEnter={e => { e.target.style.transform = 'translateY(-1px)'; e.target.style.boxShadow = '0 8px 24px rgba(74,222,128,0.25)'; }}
            onMouseLeave={e => { e.target.style.transform = ''; e.target.style.boxShadow = ''; }}
          >
            Upload Scraped JSON
          </button>

          <button
            onClick={loadDemo}
            style={{
              width: '100%',
              padding: '14px 24px',
              background: 'transparent',
              border: '1px solid #2a2a3a',
              borderRadius: 12,
              color: '#888',
              fontSize: 14,
              cursor: 'pointer',
              transition: 'border-color 0.15s',
            }}
            onMouseEnter={e => e.target.style.borderColor = '#4ade80'}
            onMouseLeave={e => e.target.style.borderColor = '#2a2a3a'}
          >
            Try with demo data (3 recipes)
          </button>
        </div>
      </div>
    );
  }

  // Main app
  return (
    <div style={{
      minHeight: '100vh',
      background: '#0a0a0f',
      color: '#e0e0e0',
      fontFamily: "'IBM Plex Sans', 'Segoe UI', sans-serif",
    }}>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@300;400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet" />

      {/* Header */}
      <div style={{
        padding: '16px 24px',
        borderBottom: '1px solid #1a1a2a',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        background: '#0a0a0fee',
        backdropFilter: 'blur(12px)',
        zIndex: 100,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 24 }}>🥬</span>
          <span style={{
            fontSize: 18,
            fontWeight: 700,
            background: 'linear-gradient(135deg, #4ade80, #22d3ee)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>Lufa Optimizer</span>
          <span style={{ color: '#555', fontSize: 13, fontFamily: 'IBM Plex Mono' }}>
            {data?.recipes?.length || 0} recipes
          </span>
        </div>

        <div style={{ display: 'flex', gap: 4 }}>
          {['recipes', 'ingredients', 'optimizer'].map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              style={{
                padding: '8px 16px',
                background: view === v ? '#1a1a2e' : 'transparent',
                border: view === v ? '1px solid #2a2a4a' : '1px solid transparent',
                borderRadius: 8,
                color: view === v ? '#4ade80' : '#666',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer',
                textTransform: 'capitalize',
              }}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Selection bar */}
      {selectedRecipes.size > 0 && (
        <div style={{
          padding: '10px 24px',
          background: '#111118',
          borderBottom: '1px solid #1a1a2a',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
        }}>
          <span style={{ color: '#4ade80', fontSize: 12, fontWeight: 600, fontFamily: 'IBM Plex Mono', marginRight: 4 }}>
            SELECTED ({selectedRecipes.size}):
          </span>
          {[...selectedRecipes].map(id => {
            const r = recipeMap[id];
            return r ? (
              <span
                key={id}
                onClick={() => toggleRecipe(id)}
                style={{
                  padding: '4px 10px',
                  background: '#1a2a1a',
                  border: '1px solid #2a4a2a',
                  borderRadius: 6,
                  fontSize: 12,
                  color: '#4ade80',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                {r.name} <span style={{ color: '#666' }}>×</span>
              </span>
            ) : null;
          })}
          <button
            onClick={() => setSelectedRecipes(new Set())}
            style={{
              padding: '4px 10px',
              background: '#2a1a1a',
              border: '1px solid #4a2a2a',
              borderRadius: 6,
              fontSize: 12,
              color: '#f87171',
              cursor: 'pointer',
              marginLeft: 'auto',
            }}
          >
            Clear all
          </button>
        </div>
      )}

      <div style={{ padding: '20px 24px' }}>

        {/* RECIPES VIEW */}
        {view === 'recipes' && (
          <div>
            <input
              type="text"
              placeholder="Search recipes or ingredients..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 16px',
                background: '#13131a',
                border: '1px solid #2a2a3a',
                borderRadius: 10,
                color: '#e0e0e0',
                fontSize: 14,
                outline: 'none',
                marginBottom: 20,
                boxSizing: 'border-box',
              }}
            />
            <div style={{ display: 'grid', gap: 12 }}>
              {filteredRecipes.map(recipe => {
                const isSelected = selectedRecipes.has(recipe.id);
                const sharedWithSelected = recipe.ingredients.filter(ing => {
                  const key = getIngredientKey(ing.name);
                  return [...selectedRecipes].some(rid => {
                    if (rid === recipe.id) return false;
                    const other = recipeMap[rid];
                    return other?.ingredients.some(oi => getIngredientKey(oi.name) === key);
                  });
                });

                return (
                  <div
                    key={recipe.id}
                    onClick={() => toggleRecipe(recipe.id)}
                    style={{
                      background: isSelected ? '#0d1f0d' : '#13131a',
                      border: isSelected ? '1px solid #2a5a2a' : '1px solid #1e1e2e',
                      borderRadius: 12,
                      padding: 16,
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                    }}
                    onMouseEnter={e => { if (!isSelected) e.currentTarget.style.borderColor = '#3a3a5a'; }}
                    onMouseLeave={e => { if (!isSelected) e.currentTarget.style.borderColor = '#1e1e2e'; }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                      <div>
                        <div style={{
                          fontSize: 15,
                          fontWeight: 600,
                          color: isSelected ? '#4ade80' : '#ddd',
                          marginBottom: 4,
                        }}>
                          {isSelected && '✓ '}{recipe.name}
                        </div>
                        <div style={{ fontSize: 12, color: '#666', fontFamily: 'IBM Plex Mono' }}>
                          {recipe.ingredients.length} ingredients
                          {sharedWithSelected.length > 0 && (
                            <span style={{ color: '#22d3ee', marginLeft: 8 }}>
                              {sharedWithSelected.length} shared with selection
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {recipe.ingredients.map((ing, i) => {
                        const key = getIngredientKey(ing.name);
                        const isShared = sharedWithSelected.some(s => getIngredientKey(s.name) === key);
                        const isHighlighted = highlightIngredient === key;
                        const appearsInOthers = ingredientIndex[key]?.length > 1;

                        return (
                          <span
                            key={i}
                            onClick={e => {
                              e.stopPropagation();
                              setHighlightIngredient(highlightIngredient === key ? null : key);
                            }}
                            style={{
                              padding: '3px 8px',
                              borderRadius: 4,
                              fontSize: 11,
                              fontFamily: 'IBM Plex Mono',
                              background: isHighlighted ? '#1a3a5a' : isShared ? '#1a2a3a' : ing.percentUsed === 100 ? '#1a1a22' : '#1a1a18',
                              border: isHighlighted ? '1px solid #22d3ee' : isShared ? '1px solid #22557788' : '1px solid transparent',
                              color: isHighlighted ? '#22d3ee' : isShared ? '#22d3ee' : ing.percentUsed < 30 ? '#f0a040' : '#999',
                              cursor: 'pointer',
                            }}
                          >
                            {ing.name.length > 30 ? ing.name.substring(0, 28) + '…' : ing.name}
                            <span style={{ color: '#555', marginLeft: 4 }}>{ing.percentUsed}%</span>
                            {appearsInOthers && <span style={{ color: '#4ade8066', marginLeft: 3 }}>●</span>}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* INGREDIENTS VIEW */}
        {view === 'ingredients' && (
          <div>
            <input
              type="text"
              placeholder="Search ingredients..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 16px',
                background: '#13131a',
                border: '1px solid #2a2a3a',
                borderRadius: 10,
                color: '#e0e0e0',
                fontSize: 14,
                outline: 'none',
                marginBottom: 16,
                boxSizing: 'border-box',
              }}
            />
            <p style={{ fontSize: 12, color: '#666', marginBottom: 16, fontFamily: 'IBM Plex Mono' }}>
              Sorted by # of recipes using each ingredient. Green dot = shared across multiple recipes.
            </p>
            <div style={{ display: 'grid', gap: 8 }}>
              {ingredientList
                .filter(ing => !searchQuery || ing.displayName.toLowerCase().includes(searchQuery.toLowerCase()) || ing.key.includes(searchQuery.toLowerCase()))
                .map(ing => (
                  <div
                    key={ing.key}
                    style={{
                      background: '#13131a',
                      border: '1px solid #1e1e2e',
                      borderRadius: 10,
                      padding: 14,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <div style={{ fontSize: 14, fontWeight: 500 }}>
                        {ing.displayName}
                      </div>
                      <span style={{
                        padding: '2px 8px',
                        borderRadius: 4,
                        fontSize: 11,
                        fontFamily: 'IBM Plex Mono',
                        background: ing.recipeCount > 2 ? '#1a3a1a' : '#1a1a22',
                        color: ing.recipeCount > 2 ? '#4ade80' : '#888',
                      }}>
                        {ing.recipeCount} recipe{ing.recipeCount > 1 ? 's' : ''}
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {ing.recipes.map((r, i) => (
                        <span
                          key={i}
                          onClick={() => toggleRecipe(r.recipeId)}
                          style={{
                            padding: '3px 8px',
                            borderRadius: 4,
                            fontSize: 11,
                            background: selectedRecipes.has(r.recipeId) ? '#1a2a1a' : '#111118',
                            border: selectedRecipes.has(r.recipeId) ? '1px solid #2a4a2a' : '1px solid #222',
                            color: selectedRecipes.has(r.recipeId) ? '#4ade80' : '#999',
                            cursor: 'pointer',
                          }}
                        >
                          {r.recipeName} <span style={{ color: '#555' }}>{r.percentUsed}%</span>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* OPTIMIZER VIEW */}
        {view === 'optimizer' && (
          <div>
            {selectedRecipes.size === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: 60,
                color: '#555',
              }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>🧩</div>
                <p style={{ fontSize: 16 }}>Select recipes from the Recipes tab first</p>
                <p style={{ fontSize: 13, marginTop: 8 }}>Click any recipe card to add it to your selection</p>
              </div>
            ) : (
              <div>
                {/* Waste Analysis */}
                <h2 style={{
                  fontSize: 18,
                  fontWeight: 700,
                  marginBottom: 16,
                  background: 'linear-gradient(135deg, #4ade80, #22d3ee)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}>
                  Ingredient Usage Across Your Selection
                </h2>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1fr',
                  gap: 12,
                  marginBottom: 24,
                }}>
                  {[
                    { label: 'Total Ingredients', value: wasteAnalysis.length, color: '#22d3ee' },
                    { label: 'Efficient (75%+)', value: wasteAnalysis.filter(w => w.efficient).length, color: '#4ade80' },
                    { label: 'Low Use (<30%)', value: wasteAnalysis.filter(w => w.wasted).length, color: '#f0a040' },
                  ].map(stat => (
                    <div key={stat.label} style={{
                      background: '#13131a',
                      border: '1px solid #1e1e2e',
                      borderRadius: 10,
                      padding: 16,
                      textAlign: 'center',
                    }}>
                      <div style={{ fontSize: 28, fontWeight: 700, color: stat.color, fontFamily: 'IBM Plex Mono' }}>{stat.value}</div>
                      <div style={{ fontSize: 11, color: '#666', marginTop: 4 }}>{stat.label}</div>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'grid', gap: 6, marginBottom: 32 }}>
                  {wasteAnalysis.map(ing => (
                    <div
                      key={ing.key}
                      style={{
                        background: '#13131a',
                        border: '1px solid #1e1e2e',
                        borderRadius: 8,
                        padding: '10px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                      }}
                    >
                      <div style={{
                        width: 48,
                        textAlign: 'right',
                        fontFamily: 'IBM Plex Mono',
                        fontSize: 14,
                        fontWeight: 600,
                        color: ing.totalPct >= 100 ? '#4ade80' : ing.totalPct >= 75 ? '#86efac' : ing.totalPct >= 30 ? '#fbbf24' : '#f87171',
                        flexShrink: 0,
                      }}>
                        {Math.min(ing.totalPct, 100)}%
                      </div>
                      <div style={{
                        flex: 1,
                        height: 6,
                        background: '#1a1a22',
                        borderRadius: 3,
                        overflow: 'hidden',
                        flexShrink: 0,
                        minWidth: 60,
                      }}>
                        <div style={{
                          height: '100%',
                          width: Math.min(ing.totalPct, 100) + '%',
                          background: ing.totalPct >= 100 ? '#4ade80' : ing.totalPct >= 75 ? 'linear-gradient(90deg, #86efac, #4ade80)' : ing.totalPct >= 30 ? 'linear-gradient(90deg, #fbbf24, #f59e0b)' : 'linear-gradient(90deg, #f87171, #ef4444)',
                          borderRadius: 3,
                          transition: 'width 0.3s',
                        }} />
                      </div>
                      <div style={{ flex: 2, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {ing.name}
                        </div>
                        <div style={{ fontSize: 11, color: '#555' }}>
                          {ing.uses.map(u => `${u.recipe} (${u.pct}%)`).join(' · ')}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Suggestions */}
                {overlapScores.length > 0 && (
                  <>
                    <h2 style={{
                      fontSize: 18,
                      fontWeight: 700,
                      marginBottom: 4,
                      background: 'linear-gradient(135deg, #22d3ee, #818cf8)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}>
                      Recipes That Share Ingredients
                    </h2>
                    <p style={{ fontSize: 12, color: '#555', marginBottom: 16 }}>
                      Adding these would use up more of the ingredients you're already buying.
                    </p>

                    <div style={{ display: 'grid', gap: 8 }}>
                      {overlapScores.slice(0, 15).map(r => (
                        <div
                          key={r.id}
                          onClick={() => toggleRecipe(r.id)}
                          style={{
                            background: '#13131a',
                            border: '1px solid #1e1e2e',
                            borderRadius: 10,
                            padding: 14,
                            cursor: 'pointer',
                            transition: 'border-color 0.15s',
                          }}
                          onMouseEnter={e => e.currentTarget.style.borderColor = '#22d3ee44'}
                          onMouseLeave={e => e.currentTarget.style.borderColor = '#1e1e2e'}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                            <span style={{ fontSize: 14, fontWeight: 500 }}>{r.name}</span>
                            <span style={{
                              padding: '2px 8px',
                              borderRadius: 4,
                              fontSize: 11,
                              fontFamily: 'IBM Plex Mono',
                              background: '#1a2a3a',
                              color: '#22d3ee',
                            }}>
                              {r.sharedCount} shared ({r.overlapPct}%)
                            </span>
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                            {r.sharedKeys.map(key => (
                              <span key={key} style={{
                                padding: '2px 6px',
                                borderRadius: 3,
                                fontSize: 10,
                                fontFamily: 'IBM Plex Mono',
                                background: '#1a2a3a',
                                color: '#22d3ee88',
                              }}>
                                {key}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
