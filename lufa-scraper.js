// ============================================
// LUFA FARMS RECIPE INGREDIENT SCRAPER
// ============================================
// 1. Go to: https://montreal.lufa.com/en/marketplace/category/meal-kit-catalogue
// 2. Open DevTools (F12) → Console tab
// 3. Paste this entire script and press Enter
// 4. Wait for it to finish (~15-20 min for ~211 recipes)
// 5. A JSON file will auto-download when done
// ============================================

(async function lufaScraper() {
  console.log('%c🥬 Lufa Recipe Scraper Starting...', 'color: green; font-size: 16px; font-weight: bold;');

  // Step 1: Collect all recipe URLs from the catalogue page
  // Scroll to load everything
  window.scrollTo(0, document.body.scrollHeight);
  await new Promise(r => setTimeout(r, 2000));

  const links = Array.from(document.querySelectorAll('a[href*="/marketplace/recipe/"]'));
  const seen = new Set();
  const recipeUrls = [];
  links.forEach(a => {
    const href = a.getAttribute('href');
    if (!seen.has(href) && !href.includes('lufa-farms-96')) {
      seen.add(href);
      recipeUrls.push(href);
    }
  });

  console.log(`Found ${recipeUrls.length} recipes to scrape.`);

  if (recipeUrls.length === 0) {
    console.error('No recipe URLs found! Make sure you are on the Meal Kit Catalogue page.');
    return;
  }

  // Step 2: Create progress indicator
  const progressDiv = document.createElement('div');
  progressDiv.id = 'lufa-scraper-progress';
  progressDiv.style.cssText = 'position:fixed;top:10px;right:10px;z-index:999999;background:#1a1a2e;color:#e0e0e0;padding:16px 24px;border-radius:12px;font-family:monospace;font-size:14px;box-shadow:0 4px 20px rgba(0,0,0,0.3);min-width:300px;';
  progressDiv.innerHTML = '<div style="color:#4ade80;font-weight:bold;margin-bottom:8px;">🥬 Lufa Scraper</div><div id="lufa-progress-text">Starting...</div><div style="margin-top:8px;background:#333;border-radius:4px;overflow:hidden;height:6px;"><div id="lufa-progress-bar" style="height:100%;background:linear-gradient(90deg,#4ade80,#22d3ee);width:0%;transition:width 0.3s;"></div></div>';
  document.body.appendChild(progressDiv);

  function updateProgress(current, total, recipeName) {
    const pct = Math.round((current / total) * 100);
    document.getElementById('lufa-progress-text').textContent = `${current}/${total} (${pct}%) — ${recipeName}`;
    document.getElementById('lufa-progress-bar').style.width = pct + '%';
  }

  // Step 3: Parse recipe ingredients from rendered page text
  function parseIngredients(text) {
    const startIdx = text.indexOf('Ingredients in recipe');
    if (startIdx === -1) return [];

    let endIdx = text.indexOf('You might already have', startIdx);
    if (endIdx === -1) endIdx = text.indexOf('\nRecipe\n', startIdx + 30);
    if (endIdx === -1) endIdx = startIdx + 5000;

    const section = text.substring(startIdx, endIdx);
    const lines = section.split('\n').map(l => l.trim()).filter(l => l.length > 0);

    const ingredients = [];
    for (let j = 0; j < lines.length; j++) {
      const pctMatch = lines[j].match(/^(\d+)%\s*Used$/);
      if (pctMatch) {
        let productName = null, supplier = null, price = null;
        for (let k = j - 1; k >= Math.max(0, j - 6); k--) {
          const prev = lines[k];
          if (prev === 'Change item' || prev.match(/^\s*[\d.]+\s*\(/) || prev.match(/^\d+%/) || prev === 'Ingredients in recipe') continue;
          if (prev.match(/^\$\s*[\d.]+/)) {
            if (!price) price = prev;
            continue;
          }
          if (!productName) productName = prev;
          else if (!supplier) { supplier = prev; break; }
        }
        if (productName) {
          ingredients.push({
            name: productName,
            supplier: supplier || '',
            pricePerPortion: price || '',
            percentUsed: parseInt(pctMatch[1])
          });
        }
      }
    }
    return ingredients;
  }

  // Step 4: Scrape each recipe using a hidden iframe
  const results = [];
  const errors = [];
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;';
  document.body.appendChild(iframe);

  for (let i = 0; i < recipeUrls.length; i++) {
    const url = recipeUrls[i];
    const slugMatch = url.match(/\/recipe\/(.+)-(\d+)$/);
    const slug = slugMatch ? slugMatch[1] : 'unknown';
    const id = slugMatch ? slugMatch[2] : '0';
    const name = slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

    updateProgress(i + 1, recipeUrls.length, name);

    let success = false;
    let retries = 0;

    while (!success && retries < 2) {
      try {
        const ingredients = await new Promise((resolve, reject) => {
          const timeout = setTimeout(() => reject(new Error('timeout')), 20000);

          iframe.onload = () => {
            // Wait for client-side rendering
            const waitForRender = (attempt) => {
              try {
                const doc = iframe.contentDocument;
                if (!doc || !doc.body) {
                  if (attempt < 10) {
                    setTimeout(() => waitForRender(attempt + 1), 500);
                    return;
                  }
                  clearTimeout(timeout);
                  reject(new Error('contentDocument null'));
                  return;
                }

                const text = doc.body.innerText;
                if (text.includes('Ingredients in recipe') || attempt >= 15) {
                  clearTimeout(timeout);
                  resolve(parseIngredients(text));
                } else if (attempt < 15) {
                  setTimeout(() => waitForRender(attempt + 1), 500);
                } else {
                  clearTimeout(timeout);
                  resolve([]);
                }
              } catch (e) {
                if (attempt < 10) {
                  setTimeout(() => waitForRender(attempt + 1), 500);
                } else {
                  clearTimeout(timeout);
                  reject(e);
                }
              }
            };

            // Start checking after a short delay
            setTimeout(() => waitForRender(0), 2000);
          };

          iframe.onerror = () => {
            clearTimeout(timeout);
            reject(new Error('iframe load error'));
          };

          iframe.src = url;
        });

        results.push({ id, name, slug, url, ingredients });
        success = true;
        console.log(`✅ ${i + 1}/${recipeUrls.length} ${name} — ${ingredients.length} ingredients`);
      } catch (e) {
        retries++;
        console.warn(`⚠️ Retry ${retries} for ${name}: ${e.message}`);
        if (retries >= 2) {
          errors.push({ id, name, slug, url, error: e.message });
          console.error(`❌ Failed: ${name}`);
        }
        await new Promise(r => setTimeout(r, 1000));
      }
    }

    // Small delay between recipes
    await new Promise(r => setTimeout(r, 300));
  }

  iframe.remove();

  // Step 5: Download results
  const output = {
    scrapedAt: new Date().toISOString(),
    totalRecipes: results.length,
    totalErrors: errors.length,
    recipes: results,
    errors: errors
  };

  const blob = new Blob([JSON.stringify(output, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'lufa-recipes-' + new Date().toISOString().slice(0, 10) + '.json';
  a.click();

  // Update progress
  progressDiv.innerHTML = `<div style="color:#4ade80;font-weight:bold;margin-bottom:8px;">🥬 Lufa Scraper — Done!</div><div>${results.length} recipes scraped, ${errors.length} errors.</div><div style="margin-top:8px;">JSON file downloaded. Upload it to the optimizer app!</div>`;

  console.log('%c✅ Scraping complete!', 'color: green; font-size: 16px; font-weight: bold;');
  console.log(`${results.length} recipes scraped, ${errors.length} errors.`);
  console.log('Results:', output);
})();
