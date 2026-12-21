import { expect, type Page, test } from '@playwright/test';

interface RgbColor {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

function parseCssColor(raw: string): RgbColor | null {
  const trimmed = raw.trim().toLowerCase();
  if (trimmed === 'none' || trimmed === 'transparent' || trimmed === '') {
    return null;
  }
  const rgbMatch = /^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)/.exec(
    trimmed,
  );
  if (rgbMatch) {
    return {
      r: Number(rgbMatch[1]),
      g: Number(rgbMatch[2]),
      b: Number(rgbMatch[3]),
    };
  }
  const hexMatch = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(trimmed);
  if (hexMatch?.[1]) {
    const hex = hexMatch[1];
    if (hex.length === 3) {
      return {
        r: Number.parseInt(`${hex[0]}${hex[0]}`, 16),
        g: Number.parseInt(`${hex[1]}${hex[1]}`, 16),
        b: Number.parseInt(`${hex[2]}${hex[2]}`, 16),
      };
    }
    return {
      r: Number.parseInt(hex.slice(0, 2), 16),
      g: Number.parseInt(hex.slice(2, 4), 16),
      b: Number.parseInt(hex.slice(4, 6), 16),
    };
  }
  return null;
}

function relativeLuminance(color: RgbColor): number {
  const toLinear = (channel: number): number => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(color.r) + 0.7152 * toLinear(color.g) + 0.0722 * toLinear(color.b);
}

function contrastRatio(c1: RgbColor, c2: RgbColor): number {
  const l1 = relativeLuminance(c1);
  const l2 = relativeLuminance(c2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function attachErrorCollectors(page: Page): {
  readonly consoleErrors: string[];
  readonly pageErrors: string[];
} {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  page.on('pageerror', (error) => {
    pageErrors.push(error.message);
  });

  return { consoleErrors, pageErrors };
}

test.describe('MIL-STD Icons Playground', () => {
  test('renders all 224 curated entities across 11 sets and 12 CoT markers with valid SVG geometry, ARIA labels, search, and filters', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('MIL-STD Icons Playground');

    // Wait for MapLibre to finish initial setup so no stray async console errors occur mid-test
    await expect(page.getByTestId('maplibre-demo')).toHaveAttribute(
      'data-maplibre-status',
      'ready',
      { timeout: 15_000 },
    );

    // 224 MIL-STD curated entities (11 sets) + 12 CoT non-atom markers = 236 catalog cards
    await expect(page.getByTestId('catalog-count')).toContainText('Showing 236 of 236 symbols');
    const cards = page.getByTestId('catalog-card');
    await expect(cards).toHaveCount(236);
    await expect(page.locator('[data-testid="catalog-card"][data-kind="mil-std"]')).toHaveCount(
      224,
    );
    await expect(page.locator('[data-testid="catalog-card"][data-kind="cot-marker"]')).toHaveCount(
      12,
    );

    // Audit every single rendered <svg role="img"> in the catalog for ARIA, non-zero bbox, and unclipped viewBox
    const svgAudit = await page.evaluate(() => {
      const svgs = Array.from(
        document.querySelectorAll<SVGSVGElement>('[data-testid="catalog-card"] svg[role="img"]'),
      );
      const failures: string[] = [];

      for (const svg of svgs) {
        const ariaLabel = svg.getAttribute('aria-label') ?? '';
        const title = svg.querySelector('title')?.textContent ?? '';
        const id =
          svg.getAttribute('data-sidc') ?? svg.getAttribute('data-cot-type') ?? 'unknown-svg';

        if (ariaLabel.trim().length === 0) {
          failures.push(`${id}: missing aria-label`);
          continue;
        }
        if (title.trim().length === 0) {
          failures.push(`${id}: missing <title>`);
          continue;
        }

        const vbRaw = svg.getAttribute('viewBox');
        if (!vbRaw) {
          failures.push(`${id}: missing viewBox`);
          continue;
        }
        const parts = vbRaw.trim().split(/\s+/).map(Number);
        const [vbX, vbY, vbW, vbH] = parts;
        if (
          parts.length !== 4 ||
          vbX === undefined ||
          vbY === undefined ||
          vbW === undefined ||
          vbH === undefined ||
          vbW <= 0 ||
          vbH <= 0
        ) {
          failures.push(`${id}: invalid viewBox "${vbRaw}"`);
          continue;
        }

        const bbox = svg.getBBox();
        if (bbox.width <= 0 || bbox.height <= 0) {
          failures.push(`${id}: zero getBBox (${bbox.width}x${bbox.height})`);
          continue;
        }

        // Child vector paths must reside inside viewBox without clipping (1.5 base-unit tolerance for font metrics)
        const tol = 1.5;
        if (
          bbox.x < vbX - tol ||
          bbox.y < vbY - tol ||
          bbox.x + bbox.width > vbX + vbW + tol ||
          bbox.y + bbox.height > vbY + vbH + tol
        ) {
          failures.push(
            `${id}: clipped bbox (${bbox.x.toFixed(1)},${bbox.y.toFixed(1)},${bbox.width.toFixed(1)}x${bbox.height.toFixed(1)}) outside viewBox (${vbX},${vbY},${vbW}x${vbH})`,
          );
        }
      }

      return { total: svgs.length, failures };
    });

    expect(svgAudit.total).toBe(236);
    expect(svgAudit.failures).toEqual([]);

    // Verify all 11 symbol set filter pills + CoT Markers pill + All
    const expectedPillCounts: ReadonlyArray<readonly [string, number]> = [
      ['01', 21],
      ['02', 10],
      ['05', 17],
      ['10', 40],
      ['15', 19],
      ['20', 18],
      ['25', 35],
      ['30', 20],
      ['35', 12],
      ['40', 18],
      ['60', 14],
      ['cot', 12],
      ['all', 236],
    ];

    for (const [pillId, expectedCount] of expectedPillCounts) {
      await page.getByTestId(`filter-pill-${pillId}`).click();
      await expect(page.getByTestId('catalog-card')).toHaveCount(expectedCount);
    }

    // Verify affiliation switcher updates catalog SIDCs across Core and Extended sets
    await page.getByTestId('catalog-affiliation').selectOption('hostile');
    await expect(page.locator('[data-item-id="10:121100"] svg[role="img"]')).toHaveAttribute(
      'data-sidc',
      '10061000001211000000',
    );
    await expect(page.locator('[data-item-id="05:110200"] svg[role="img"]')).toHaveAttribute(
      'data-sidc',
      '10060500001102000000',
    );
    await expect(page.locator('[data-item-id="25:130300"] svg[role="img"]')).toHaveAttribute(
      'data-sidc',
      '10062500001303000000',
    );

    await page.getByTestId('catalog-affiliation').selectOption('faker');
    await expect(page.locator('[data-item-id="10:121100"] svg[role="img"]')).toHaveAttribute(
      'data-sidc',
      '10161000001211000000',
    );

    await page.getByTestId('catalog-affiliation').selectOption('friend');

    // Verify search finds MIL-STD Control Measure entity and CoT marker by code
    await page.getByTestId('catalog-search').fill('25:130300');
    await expect(page.getByTestId('catalog-empty')).toBeVisible();
    await page.getByTestId('catalog-search').fill('130300');
    await expect(page.locator('[data-item-id="25:130300"]')).toBeVisible();
    await page.locator('[data-item-id="25:130300"]').click();
    await expect(page.getByTestId('composer-symbol-set')).toHaveValue('25');
    await expect(page.getByTestId('composer-aria-label')).toContainText('Checkpoint');

    await page.getByTestId('catalog-search').fill('b-a-o-tbl');
    await expect(page.getByTestId('catalog-card')).toHaveCount(1);
    await expect(page.getByTestId('catalog-card').first()).toContainText('911 / Emergency Alert');

    // Clicking a CoT catalog card loads it directly into the Composer
    await page.getByTestId('catalog-card').first().click();
    await expect(page.getByTestId('composer-cot-input')).toHaveValue('b-a-o-tbl');
    await expect(page.getByTestId('composer-aria-label')).toContainText('911 / Emergency Alert');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('exercises SIDC & CoT Composer controls, 11 symbol sets, fallback symbols, validation errors, and live ARIA labels', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);

    await page.goto('/');
    await expect(page.getByTestId('maplibre-demo')).toHaveAttribute(
      'data-maplibre-status',
      'ready',
      { timeout: 15_000 },
    );

    const previewSvg = page.locator('[data-testid="composer-stage"] svg[role="img"]');
    await expect(previewSvg).toBeVisible();
    await expect(page.getByTestId('composer-fallback-badge')).toHaveAttribute(
      'data-fallback',
      'false',
    );

    // 0. Verify Composer Symbol Set dropdown offers all 11 sets and switches cleanly
    const symbolSetOptions = await page
      .getByTestId('composer-symbol-set')
      .locator('option')
      .evaluateAll((opts) => opts.map((opt) => (opt as HTMLOptionElement).value));
    expect(symbolSetOptions).toEqual([
      '01',
      '02',
      '05',
      '10',
      '15',
      '20',
      '25',
      '30',
      '35',
      '40',
      '60',
    ]);

    await page.getByTestId('composer-symbol-set').selectOption('25');
    await expect(previewSvg).toHaveAttribute('data-sidc', /^100325/);
    await expect(page.getByTestId('composer-fallback-badge')).toHaveAttribute(
      'data-fallback',
      'false',
    );

    // Return to Land Unit Infantry ('10' / '121100')
    await page.getByTestId('composer-symbol-set').selectOption('10');
    await page.getByTestId('composer-entity-select').selectOption('121100');

    // 1. Change Standard Identity to Hostile ('6') and Context to Exercise ('1' => Faker)
    await page.getByTestId('composer-identity').selectOption('6');
    await expect(page.getByTestId('composer-aria-label')).toContainText('Hostile');
    await expect(previewSvg).toHaveAttribute('data-sidc', '10061000001211000000');

    await page.getByTestId('composer-context').selectOption('1');
    await expect(page.getByTestId('composer-aria-label')).toContainText('Faker');
    await expect(previewSvg).toHaveAttribute('data-sidc', '10161000001211000000');

    // Reset Context to Reality ('0') and Identity to Friend ('3')
    await page.getByTestId('composer-context').selectOption('0');
    await page.getByTestId('composer-identity').selectOption('3');

    // 2. HQ/Task Force/Dummy -> Task Force Headquarters ('6')
    await page.getByTestId('composer-hq').selectOption('6');
    await expect(page.getByTestId('composer-aria-label')).toContainText('HQ');
    await expect(page.getByTestId('composer-aria-label')).toContainText('Task Force');

    // 3. Echelon Amplifier -> Battalion ('16')
    await page.getByTestId('composer-amplifier').selectOption('16');
    await expect(page.getByTestId('composer-aria-label')).toContainText('Battalion');

    // 4. Mobility Amplifier -> Tracked ('33') & Status -> Damaged ('3')
    await page.getByTestId('composer-amplifier').selectOption('33');
    await page.getByTestId('composer-status').selectOption('3');
    await expect(page.getByTestId('composer-aria-label')).toContainText('Tracked');
    await expect(page.getByTestId('composer-aria-label')).toContainText('Damaged');

    // Confirm composed exterior features remain unclipped in the Composer preview SVG
    const composerBboxOk = await previewSvg.evaluate((svg: SVGSVGElement) => {
      const vb = (svg.getAttribute('viewBox') ?? '').split(/\s+/).map(Number);
      const bbox = svg.getBBox();
      const [x = 0, y = 0, w = 0, h = 0] = vb;
      return (
        bbox.width > 0 &&
        bbox.height > 0 &&
        bbox.x >= x - 1.5 &&
        bbox.y >= y - 1.5 &&
        bbox.x + bbox.width <= x + w + 1.5 &&
        bbox.y + bbox.height <= y + h + 1.5
      );
    });
    expect(composerBboxOk).toBe(true);

    // 5. Valid 20-digit SIDC with unregistered entity triggers graceful Fallback Symbol
    await page.getByTestId('composer-raw-sidc').fill('10031000009999990000');
    await expect(page.getByTestId('composer-validation')).toHaveAttribute('data-valid', 'true');
    await expect(page.getByTestId('composer-fallback-badge')).toHaveAttribute(
      'data-fallback',
      'true',
    );
    await expect(previewSvg).toBeVisible();
    await expect(previewSvg).toHaveAttribute('aria-label', /Friendly.*Land Unit/);

    // 6. Malformed SIDC displays validation diagnostics without throwing or crashing
    await page.getByTestId('composer-raw-sidc').fill('1003-BAD');
    await expect(page.getByTestId('composer-validation')).toHaveAttribute('data-valid', 'false');
    await expect(page.getByTestId('composer-invalid-placeholder')).toBeVisible();

    // 7. CoT Atom input: a-h-A-M-F-Q (Hostile UAV / Drone)
    await page.getByTestId('composer-cot-input').fill('a-h-A-M-F-Q');
    await expect(page.getByTestId('composer-validation')).toHaveAttribute('data-valid', 'true');
    await expect(page.getByTestId('composer-fallback-badge')).toHaveAttribute(
      'data-fallback',
      'false',
    );
    await expect(previewSvg).toBeVisible();
    await expect(page.getByTestId('composer-aria-label')).toContainText('Hostile');
    await expect(page.getByTestId('composer-resolved-sidc')).toHaveText(/^\d{20}$/);

    // 8. CoT Non-Atom Marker input: b-a-o-tbl (911 / Emergency Alert)
    await page.getByTestId('composer-cot-input').fill('b-a-o-tbl');
    await expect(page.getByTestId('composer-validation')).toHaveAttribute('data-valid', 'true');
    await expect(page.getByTestId('composer-fallback-badge')).toHaveAttribute(
      'data-fallback',
      'false',
    );
    await expect(previewSvg).toHaveAttribute('data-marker', 'b-a-o-tbl');
    await expect(page.getByTestId('composer-aria-label')).toContainText('911 / Emergency Alert');

    // 9. Copy SVG button triggers status feedback cleanly
    await page.getByTestId('copy-svg-btn').click();
    await expect(page.getByTestId('copy-status')).toContainText(/Copied SVG|Clipboard/);

    // 10. Composer Preview Size, Optical Sizing, and Detail LOD controls work live
    await page.getByTestId('composer-raw-sidc').fill('10031036161211000001');
    await page.getByTestId('composer-size').selectOption('20');
    await expect(previewSvg).toBeVisible();
    const composerOpticalOnStroke = await previewSvg.evaluate((svg: SVGSVGElement) => {
      const frame = svg.querySelector('[data-layer="frame"]');
      return Number(frame?.getAttribute('stroke-width') ?? 0);
    });
    expect(composerOpticalOnStroke).toBeCloseTo(10.14, 1);
    expect(await previewSvg.locator('[data-layer="modifier-2"]').count()).toBe(1);
    expect(await previewSvg.locator('[data-layer="task-force-bracket"]').count()).toBe(1);

    await page.getByTestId('composer-optical').selectOption('off');
    const composerOpticalOffStroke = await previewSvg.evaluate((svg: SVGSVGElement) => {
      const frame = svg.querySelector('[data-layer="frame"]');
      return Number(frame?.getAttribute('stroke-width') ?? 0);
    });
    expect(composerOpticalOffStroke).toBe(4);

    await page.getByTestId('composer-detail').selectOption('auto');
    expect(await previewSvg.locator('[data-layer="modifier-2"]').count()).toBe(0);
    expect(await previewSvg.locator('[data-layer="task-force-bracket"]').count()).toBe(0);
    expect(await previewSvg.locator('[data-layer="hq-staff"]').count()).toBe(1);
    expect(await previewSvg.locator('[data-layer="status-bar"]').count()).toBe(1);
    await expect(previewSvg).toHaveAttribute('aria-label', /Battalion/);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('auto-normalizes legacy 15-character MIL-STD-2525C SIDCs with structured lossy-field diagnostics and one-click Apply', async ({
    page,
  }, testInfo) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);

    await page.goto('/');
    await expect(page.getByTestId('maplibre-demo')).toHaveAttribute(
      'data-maplibre-status',
      'ready',
      { timeout: 15_000 },
    );

    const previewSvg = page.locator('[data-testid="composer-stage"] svg[role="img"]');
    const banner = page.getByTestId('legacy-normalization-banner');

    // Initially hidden for 20-digit SIDC
    await expect(banner).toHaveCount(0);

    // 1. Load 15-char preset with Country Code ('US') & Order of Battle ('G'): SFGPUCI---E-USG
    await page.getByTestId('legacy-preset-SFGPUCI---E-USG').click();
    await expect(page.getByTestId('composer-raw-sidc')).toHaveValue('SFGPUCI---E-USG');
    await expect(banner).toBeVisible();
    await expect(banner).toHaveAttribute('data-legacy-exact', 'false');
    await expect(banner).toHaveAttribute('data-diagnostic-count', '2');
    await expect(page.getByTestId('legacy-source-code')).toHaveText('SFGPUCI---E-USG');
    await expect(page.getByTestId('legacy-normalized-code')).toHaveText('10031004001211000000');

    // Structured lossy-field diagnostics list displays both DROPPED_COUNTRY_CODE & DROPPED_ORDER_OF_BATTLE
    const diagItems = page.getByTestId('legacy-diagnostic-item');
    await expect(diagItems).toHaveCount(2);
    await expect(
      page.locator(
        '[data-testid="legacy-diagnostic-item"][data-diagnostic-code="DROPPED_COUNTRY_CODE"]',
      ),
    ).toBeVisible();
    await expect(
      page.locator(
        '[data-testid="legacy-diagnostic-item"][data-diagnostic-code="DROPPED_ORDER_OF_BATTLE"]',
      ),
    ).toBeVisible();

    // Live SVG preview automatically renders the normalized 20-digit Task Force Friendly Infantry
    await expect(previewSvg).toBeVisible();
    await expect(previewSvg).toHaveAttribute('data-sidc', '10031004001211000000');
    await expect(page.getByTestId('composer-aria-label')).toContainText('Task Force');
    await expect(page.getByTestId('composer-aria-label')).toContainText('Infantry');
    await expect(page.getByTestId('composer-resolved-sidc')).toHaveText('10031004001211000000');

    const normalizedBboxOk = await previewSvg.evaluate((svg: SVGSVGElement) => {
      const bbox = svg.getBBox();
      return bbox.width > 0 && bbox.height > 0;
    });
    expect(normalizedBboxOk).toBe(true);

    // Capture screenshot of the legacy 2525C auto-normalization banner + diagnostics
    const legacyShot = testInfo.outputPath('legacy-2525c-normalization.png');
    await page.locator('#composer').screenshot({ path: legacyShot });
    await testInfo.attach('legacy-2525c-normalization.png', {
      path: legacyShot,
      contentType: 'image/png',
    });

    // 2. Click one-click "Apply 20-digit SIDC" to load normalized fields into interactive controls
    await page.getByTestId('apply-normalized-sidc-btn').click();
    await expect(banner).toHaveCount(0);
    await expect(page.getByTestId('composer-raw-sidc')).toHaveValue('10031004001211000000');
    await expect(page.getByTestId('composer-symbol-set')).toHaveValue('10');
    await expect(page.getByTestId('composer-hq')).toHaveValue('4');
    await expect(page.getByTestId('composer-entity-select')).toHaveValue('121100');

    // 3. Pasting an exact 15-char Control Measure (GFGPGPPK-------) shows exact banner & renders Checkpoint (25)
    await page.getByTestId('composer-raw-sidc').fill('GFGPGPPK-------');
    await expect(banner).toBeVisible();
    await expect(banner).toHaveAttribute('data-legacy-exact', 'true');
    await expect(banner).toHaveAttribute('data-diagnostic-count', '0');
    await expect(page.getByTestId('legacy-normalized-code')).toHaveText('10032500001303000000');
    await expect(previewSvg).toHaveAttribute('data-sidc', '10032500001303000000');
    await expect(page.getByTestId('composer-aria-label')).toContainText('Checkpoint');

    await page.getByTestId('apply-normalized-sidc-btn').click();
    await expect(page.getByTestId('composer-symbol-set')).toHaveValue('25');
    await expect(page.getByTestId('composer-entity-select')).toHaveValue('130300');

    // 4. Pasting an invalid 15-char string hides the banner and shows validation errors cleanly
    await page.getByTestId('composer-raw-sidc').fill('XFGPUCI--------');
    await expect(banner).toHaveCount(0);
    await expect(page.getByTestId('composer-validation')).toHaveAttribute('data-valid', 'false');
    await expect(page.getByTestId('composer-invalid-placeholder')).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('verifies all 4 themes, resolved vs css-vars modes, light/dark/low-light contrast, and captures visual artifacts', async ({
    page,
  }, testInfo) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);

    await page.goto('/');
    await expect(page.getByTestId('maplibre-demo')).toHaveAttribute(
      'data-maplibre-status',
      'ready',
      { timeout: 15_000 },
    );

    const composerSvg = page.locator('[data-testid="composer-stage"] svg[role="img"]');

    // Verify dual-mode theming: 'resolved' emits zero var(, 'css-vars' emits --msi- custom properties
    await page.getByTestId('mode-btn-resolved').click();
    const resolvedMarkup = await composerSvg.evaluate((el) => el.outerHTML);
    expect(resolvedMarkup).not.toContain('var(');

    await page.getByTestId('mode-btn-css-vars').click();
    const cssVarsMarkup = await composerSvg.evaluate((el) => el.outerHTML);
    expect(cssVarsMarkup).toContain('var(--msi-');

    // Return to resolved mode for concrete color/contrast verification across all 4 themes & 3 surfaces
    await page.getByTestId('mode-btn-resolved').click();

    const surfaceExpectations: ReadonlyArray<{
      readonly surface: 'light' | 'dark' | 'low-light-toc';
      readonly expectedBg: RgbColor;
      readonly theme: 'standard' | 'low-light' | 'high-contrast' | 'monochrome';
      readonly screenshotName: string;
    }> = [
      {
        surface: 'light',
        expectedBg: { r: 244, g: 246, b: 248 },
        theme: 'standard',
        screenshotName: 'theme-standard-light.png',
      },
      {
        surface: 'low-light-toc',
        expectedBg: { r: 8, g: 12, b: 16 },
        theme: 'low-light',
        screenshotName: 'theme-low-light-toc.png',
      },
      {
        surface: 'dark',
        expectedBg: { r: 17, g: 22, b: 28 },
        theme: 'high-contrast',
        screenshotName: 'theme-high-contrast-dark.png',
      },
      {
        surface: 'light',
        expectedBg: { r: 244, g: 246, b: 248 },
        theme: 'monochrome',
        screenshotName: 'theme-monochrome-light.png',
      },
    ];

    for (const scenario of surfaceExpectations) {
      await page.getByTestId(`theme-btn-${scenario.theme}`).click();
      await page.getByTestId(`surface-btn-${scenario.surface}`).click();

      await expect(composerSvg).toHaveAttribute('data-theme', scenario.theme);

      // Verify stage surface color + text contrast + symbol contrast ratios
      const colorSample = await page.evaluate(() => {
        const card = document.querySelector<HTMLElement>('[data-testid="catalog-card"]');
        const cardName = card?.querySelector<HTMLElement>('.symbol-card__name');
        const stage = document.querySelector<HTMLElement>('[data-testid="composer-stage"]');
        const svg = stage?.querySelector<SVGSVGElement>('svg[role="img"]');
        const frameEl = svg?.querySelector<SVGElement>(
          '[data-layer="frame"], [data-layer="frame-stroke"]',
        );
        const haloEl = svg?.querySelector<SVGElement>('[data-layer="frame-halo"]');
        const iconEl = svg?.querySelector<SVGElement>(
          '[data-layer="main-icon"] path, [data-layer="main-icon"] line, [data-layer="main-icon"] rect, [data-layer="main-icon"] circle, [data-layer="main-icon"] polygon',
        );

        const stageBg = stage ? getComputedStyle(stage).backgroundColor : '';
        const cardBg = card ? getComputedStyle(card).backgroundColor : '';
        const cardText = cardName ? getComputedStyle(cardName).color : '';
        const frameFill = frameEl ? getComputedStyle(frameEl).fill : '';
        const frameStroke = frameEl ? getComputedStyle(frameEl).stroke : '';
        const haloStroke = haloEl ? getComputedStyle(haloEl).stroke : '';
        const iconStroke = iconEl ? getComputedStyle(iconEl).stroke : '';
        const iconFill = iconEl ? getComputedStyle(iconEl).fill : '';

        return {
          stageBg,
          cardBg,
          cardText,
          frameFill,
          frameStroke,
          haloStroke,
          iconStroke,
          iconFill,
        };
      });

      const parsedStageBg = parseCssColor(colorSample.stageBg);
      const parsedCardBg = parseCssColor(colorSample.cardBg);
      const parsedCardText = parseCssColor(colorSample.cardText);

      expect(parsedStageBg).toEqual(scenario.expectedBg);
      expect(parsedCardBg).toEqual(scenario.expectedBg);
      expect(parsedCardText).not.toBeNull();

      // WCAG AA >= 4.5:1 text legibility on Light, Dark TOC, and Low-Light TOC card surfaces
      if (parsedCardBg && parsedCardText) {
        const textContrast = contrastRatio(parsedCardText, parsedCardBg);
        expect(textContrast).toBeGreaterThanOrEqual(4.5);
      }

      // WCAG 1.4.11 >= 3.0:1 graphical icon contrast against frame fill (or surface background for monochrome)
      const parsedFrameFill = parseCssColor(colorSample.frameFill);
      const parsedFrameStroke = parseCssColor(colorSample.frameStroke);
      const parsedHaloStroke = parseCssColor(colorSample.haloStroke);
      const parsedIconColor =
        parseCssColor(colorSample.iconStroke) ?? parseCssColor(colorSample.iconFill);

      expect(parsedFrameStroke).not.toBeNull();
      expect(parsedIconColor).not.toBeNull();

      const effectiveSymbolBg = parsedFrameFill ?? parsedStageBg;
      expect(effectiveSymbolBg).not.toBeNull();
      if (effectiveSymbolBg && parsedIconColor) {
        const iconContrast = contrastRatio(parsedIconColor, effectiveSymbolBg);
        expect(iconContrast).toBeGreaterThanOrEqual(4.5);
      }
      if (parsedStageBg && parsedFrameStroke) {
        const boundaryCandidates = [contrastRatio(parsedFrameStroke, parsedStageBg)];
        if (parsedFrameFill) {
          boundaryCandidates.push(contrastRatio(parsedFrameFill, parsedStageBg));
        }
        if (parsedHaloStroke) {
          boundaryCandidates.push(contrastRatio(parsedHaloStroke, parsedStageBg));
        }
        expect(Math.max(...boundaryCandidates)).toBeGreaterThanOrEqual(4.5);
      }

      const screenshotPath = testInfo.outputPath(scenario.screenshotName);
      await page.getByTestId('composer-preview').screenshot({ path: screenshotPath });
      await testInfo.attach(scenario.screenshotName, {
        path: screenshotPath,
        contentType: 'image/png',
      });
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('mounts offline MapLibre GL canvas, registers all 13 symbols including Control Measures and extended sets with exact anchor offsets, and switches themes with zero errors', async ({
    page,
  }, testInfo) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);

    await page.goto('/');

    const mapSection = page.getByTestId('maplibre-demo');
    await mapSection.scrollIntoViewIfNeeded();

    await expect(mapSection).toHaveAttribute('data-maplibre-status', 'ready', {
      timeout: 15_000,
    });
    await expect(mapSection).toHaveAttribute('data-registered-images', '13');
    await expect(mapSection).toHaveAttribute('data-maplibre-theme', 'standard');

    const canvas = mapSection.locator('canvas.maplibregl-canvas');
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    expect(box?.width ?? 0).toBeGreaterThan(200);
    expect(box?.height ?? 0).toBeGreaterThan(200);

    // Verify bottom-tip Control Measures compute a negative Y iconOffset while center-anchored markers align at Y = 0
    for (const bottomTipId of [
      'msi-cm-checkpoint',
      'msi-cm-landing-zone',
      'msi-cm-medevac-ccp',
      'msi-cot-waypoint',
    ]) {
      const item = page.getByTestId(`maplibre-legend-${bottomTipId}`);
      await expect(item).toHaveAttribute('data-anchor-mode', 'bottom-tip');
      const offsetY = Number(await item.getAttribute('data-icon-offset-y'));
      expect(
        offsetY,
        `${bottomTipId} bottom-tip Y offset should lift pin tip onto coordinate`,
      ).toBeLessThan(-10);
    }

    for (const centerId of [
      'msi-cm-trp',
      'msi-space-satellite',
      'msi-activity-ied',
      'msi-cyber-dco',
      'msi-friend-infantry',
    ]) {
      const item = page.getByTestId(`maplibre-legend-${centerId}`);
      await expect(item).toHaveAttribute('data-anchor-mode', 'center');
      const offsetY = Number(await item.getAttribute('data-icon-offset-y'));
      expect(offsetY, `${centerId} center Y offset`).toBe(0);
    }

    // Cycle all themes and verify live overwrite re-registration works cleanly with zero WebGL/image-decode errors
    for (const theme of ['low-light', 'high-contrast', 'monochrome', 'standard'] as const) {
      await page.getByTestId(`theme-btn-${theme}`).click();
      await expect(mapSection).toHaveAttribute('data-maplibre-theme', theme, { timeout: 10_000 });
      await expect(mapSection).toHaveAttribute('data-maplibre-status', 'ready');
      await expect(mapSection).toHaveAttribute('data-registered-images', '13');

      if (theme === 'low-light' || theme === 'high-contrast') {
        // Dark-map themes emit crisp contrast halos on unframed Control Measure markers
        const cmHaloCount = await page
          .getByTestId('maplibre-legend-msi-cm-checkpoint')
          .locator('svg[role="img"] [data-layer="control-measure-halo"]')
          .count();
        expect(cmHaloCount, `Control Measure halo present in ${theme} theme`).toBeGreaterThan(0);
      }
    }

    // Cycle surfaces to verify paint property synchronization on the offline MapLibre style
    for (const surface of ['light', 'low-light-toc', 'dark'] as const) {
      await page.getByTestId(`surface-btn-${surface}`).click();
      await expect(mapSection).toHaveAttribute('data-maplibre-status', 'ready');
    }

    const mapScreenshotPath = testInfo.outputPath('maplibre-smoke.png');
    await mapSection.screenshot({ path: mapScreenshotPath });
    await testInfo.attach('maplibre-smoke.png', {
      path: mapScreenshotPath,
      contentType: 'image/png',
    });

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('renders Multi-Scale Readability Lab across 31 stress-test symbols spanning all 11 sets at 20px–64px with set filters and baseline artifact', async ({
    page,
  }, testInfo) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);

    await page.goto('/');
    await expect(page.getByTestId('maplibre-demo')).toHaveAttribute(
      'data-maplibre-status',
      'ready',
      { timeout: 15_000 },
    );

    const lab = page.getByTestId('readability-lab');
    await lab.scrollIntoViewIfNeeded();
    await expect(lab).toBeVisible();

    // 31 stress-test symbols × 5 scales (20, 24, 32, 48, 64) = 155 scale cells & 155 SVGs
    await expect(lab.getByTestId('readability-row')).toHaveCount(31);
    await expect(lab.getByTestId('readability-cell')).toHaveCount(155);
    await expect(lab.locator('svg[role="img"]')).toHaveCount(155);

    // Exercise symbol-set filter pills across all 11 sets + CoT Markers + All
    const expectedLabFilterCounts: ReadonlyArray<readonly [string, number]> = [
      ['01', 2],
      ['02', 1],
      ['05', 2],
      ['10', 13],
      ['15', 1],
      ['20', 1],
      ['25', 4],
      ['30', 1],
      ['35', 1],
      ['40', 2],
      ['60', 2],
      ['cot', 1],
      ['all', 31],
    ];

    for (const [filterId, expectedRows] of expectedLabFilterCounts) {
      await page.getByTestId(`lab-filter-${filterId}`).click();
      await expect(lab).toHaveAttribute('data-lab-filter', filterId);
      await expect(lab.getByTestId('readability-row')).toHaveCount(expectedRows);
    }

    // Verify all 5 scales are rendered for Amphibious Infantry and Control Measure Checkpoint with strictly increasing widths
    const scaleAudit = await page.evaluate(() => {
      const scales = [20, 24, 32, 48, 64];
      for (const caseId of ['amphibious-infantry', 'cm-checkpoint', 'space-satellite']) {
        const widths: number[] = [];
        for (const scale of scales) {
          const svg = document.querySelector<SVGSVGElement>(
            `[data-testid="readability-cell"][data-case-id="${caseId}"][data-scale="${scale}"] svg[role="img"]`,
          );
          if (!svg) return { ok: false, widths, reason: `Missing SVG for ${caseId}@${scale}px` };
          widths.push(Number(svg.getAttribute('width') ?? 0));
        }
        for (let i = 1; i < widths.length; i += 1) {
          if ((widths[i] ?? 0) <= (widths[i - 1] ?? 0)) {
            return {
              ok: false,
              widths,
              reason: `Rendered widths did not increase monotonically for ${caseId}`,
            };
          }
        }
      }
      return { ok: true, widths: [], reason: '' };
    });
    expect(scaleAudit.ok, scaleAudit.reason).toBe(true);

    // Audit every SVG in the Readability Lab for ARIA, non-zero bbox, and unclipped viewBox
    const labSvgAudit = await page.evaluate(() => {
      const svgs = Array.from(
        document.querySelectorAll<SVGSVGElement>('[data-testid="readability-lab"] svg[role="img"]'),
      );
      const failures: string[] = [];

      for (const svg of svgs) {
        const id =
          svg.getAttribute('data-sidc') ?? svg.getAttribute('data-marker') ?? 'unknown-lab-svg';
        const ariaLabel = svg.getAttribute('aria-label') ?? '';
        const title = svg.querySelector('title')?.textContent ?? '';
        if (ariaLabel.trim().length === 0) {
          failures.push(`${id}: missing aria-label`);
          continue;
        }
        if (title.trim().length === 0) {
          failures.push(`${id}: missing <title>`);
          continue;
        }
        const vb = (svg.getAttribute('viewBox') ?? '').trim().split(/\s+/).map(Number);
        const [vbX, vbY, vbW, vbH] = vb;
        if (
          vb.length !== 4 ||
          vbX === undefined ||
          vbY === undefined ||
          vbW === undefined ||
          vbH === undefined ||
          vbW <= 0 ||
          vbH <= 0
        ) {
          failures.push(`${id}: invalid viewBox`);
          continue;
        }
        const bbox = svg.getBBox();
        if (bbox.width <= 0 || bbox.height <= 0) {
          failures.push(`${id}: zero bbox`);
          continue;
        }
        const tol = 1.5;
        if (
          bbox.x < vbX - tol ||
          bbox.y < vbY - tol ||
          bbox.x + bbox.width > vbX + vbW + tol ||
          bbox.y + bbox.height > vbY + vbH + tol
        ) {
          failures.push(`${id}: clipped bbox outside viewBox`);
        }
      }
      return { total: svgs.length, failures };
    });
    expect(labSvgAudit.total).toBe(155);
    expect(labSvgAudit.failures).toEqual([]);

    // Verify Affiliation switcher updates MIL-STD SIDCs across Friend, Hostile, Neutral, Unknown (Core + Extended sets)
    await page.getByTestId('lab-affiliation-hostile').click();
    await expect(lab).toHaveAttribute('data-lab-affiliation', 'hostile');
    await expect(
      lab.locator(
        '[data-testid="readability-cell"][data-case-id="infantry"][data-scale="32"] svg[role="img"]',
      ),
    ).toHaveAttribute('data-sidc', '10061000001211000000');
    await expect(
      lab.locator(
        '[data-testid="readability-cell"][data-case-id="space-satellite"][data-scale="32"] svg[role="img"]',
      ),
    ).toHaveAttribute('data-sidc', '10060500001102000000');

    await page.getByTestId('lab-affiliation-unknown').click();
    await expect(
      lab.locator(
        '[data-testid="readability-cell"][data-case-id="infantry"][data-scale="32"] svg[role="img"]',
      ),
    ).toHaveAttribute('data-sidc', '10011000001211000000');

    await page.getByTestId('lab-affiliation-friend').click();

    // Verify Side-by-Side surface comparison renders Light, Dark TOC, and Night NVG per cell (465 swatches)
    await page.getByTestId('lab-surface-side-by-side').click();
    await expect(lab).toHaveAttribute('data-lab-surface-mode', 'side-by-side');
    await expect(lab.getByTestId('readability-swatch')).toHaveCount(465);
    await expect(lab.locator('[data-swatch-surface="light"]')).toHaveCount(155);
    await expect(lab.locator('[data-swatch-surface="dark"]')).toHaveCount(155);
    await expect(lab.locator('[data-swatch-surface="low-light-toc"]')).toHaveCount(155);

    await page.getByTestId('lab-surface-current').click();
    await expect(lab.getByTestId('readability-swatch')).toHaveCount(155);

    // Verify 2x inspection loupe toggle keeps even tall 48px-64px HQ and Control Measure symbols inside swatch boxes
    await page.getByTestId('lab-zoom-2x').click();
    await expect(lab).toHaveAttribute('data-lab-zoom', '2');
    const loupeOverflow = await page.evaluate(() => {
      const swatches = Array.from(
        document.querySelectorAll<HTMLElement>(
          '[data-testid="readability-lab"] [data-testid="readability-swatch"]',
        ),
      );
      const failures: string[] = [];
      for (const swatch of swatches) {
        const svg = swatch.querySelector<SVGSVGElement>('svg[role="img"]');
        if (!svg) continue;
        const swatchRect = swatch.getBoundingClientRect();
        const svgRect = svg.getBoundingClientRect();
        const tol = 1.5;
        if (
          svgRect.left < swatchRect.left - tol ||
          svgRect.right > swatchRect.right + tol ||
          svgRect.top < swatchRect.top - tol ||
          svgRect.bottom > swatchRect.bottom + tol
        ) {
          const scale = swatch.getAttribute('data-scale') ?? '?';
          const id = svg.getAttribute('data-sidc') ?? svg.getAttribute('data-marker') ?? 'unknown';
          failures.push(`${id}@${scale}px overflowed 2x swatch`);
        }
      }
      return failures;
    });
    expect(loupeOverflow).toEqual([]);

    await page.getByTestId('lab-zoom-1x').click();
    await expect(lab).toHaveAttribute('data-lab-zoom', '1');

    await page.getByTestId('theme-btn-low-light').click();
    await page.getByTestId('mode-btn-css-vars').click();
    const labCssVarMarkup = await lab
      .locator(
        '[data-testid="readability-cell"][data-case-id="amphibious-infantry"][data-scale="24"] svg[role="img"]',
      )
      .evaluate((el) => el.outerHTML);
    expect(labCssVarMarkup).toContain('var(--msi-');

    // Reset to Standard + Resolved + Dark TOC for deterministic multi-scale baseline artifact
    await page.getByTestId('theme-btn-standard').click();
    await page.getByTestId('mode-btn-resolved').click();
    await page.getByTestId('surface-btn-dark').click();

    const baselinePath = testInfo.outputPath('readability-lab-baseline.png');
    await lab.screenshot({ path: baselinePath });
    await testInfo.attach('readability-lab-baseline.png', {
      path: baselinePath,
      contentType: 'image/png',
    });

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('verifies Optical Sizing (On vs Off), Detail LOD (full / auto / compact), preserved ARIA labels, and contrast across 20px–64px including v0.2 sets', async ({
    page,
  }, testInfo) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);

    await page.goto('/');
    await expect(page.getByTestId('maplibre-demo')).toHaveAttribute(
      'data-maplibre-status',
      'ready',
      { timeout: 15_000 },
    );

    const lab = page.getByTestId('readability-lab');
    await lab.scrollIntoViewIfNeeded();
    await expect(lab).toHaveAttribute('data-lab-optical', 'on');
    await expect(lab).toHaveAttribute('data-lab-detail', 'full');

    // Helper measuring actual screen-space frame & icon stroke width (CSS px) via viewBox -> rendered width ratio
    const measureScreenStrokes = async (caseId: string) =>
      page.evaluate((targetCaseId: string) => {
        const scales = [20, 24, 32, 48, 64];
        return scales.map((scale) => {
          const svg = document.querySelector<SVGSVGElement>(
            `[data-testid="readability-cell"][data-case-id="${targetCaseId}"][data-scale="${scale}"] svg[role="img"]`,
          );
          if (!svg) {
            return { scale, framePx: 0, iconPx: 0, frameBase: 0, unclipped: false };
          }
          const vb = (svg.getAttribute('viewBox') ?? '').trim().split(/\s+/).map(Number);
          const vbX = vb[0] ?? 0;
          const vbY = vb[1] ?? 0;
          const vbW = vb[2] ?? 1;
          const vbH = vb[3] ?? 1;
          const renderedW = Number(svg.getAttribute('width') ?? 0);
          const cssPerBase = renderedW / vbW;

          const frameEl = svg.querySelector<SVGElement>(
            '[data-layer="frame"], [data-layer="frame-stroke"], [data-layer="marker-frame"] > *, [data-layer="main-icon"] path:not([data-layer="control-measure-halo"])',
          );
          const iconEl = svg.querySelector<SVGElement>(
            '[data-layer="main-icon"] line, [data-layer="main-icon"] path, [data-layer="marker-icon"] line',
          );

          const frameBase = Number(frameEl?.getAttribute('stroke-width') ?? 0);
          const iconBase = Number(iconEl?.getAttribute('stroke-width') ?? 0);
          const bbox = svg.getBBox();
          const tol = 1.5;
          const unclipped =
            bbox.width > 0 &&
            bbox.height > 0 &&
            bbox.x >= vbX - tol &&
            bbox.y >= vbY - tol &&
            bbox.x + bbox.width <= vbX + vbW + tol &&
            bbox.y + bbox.height <= vbY + vbH + tol;

          return {
            scale,
            frameBase,
            framePx: frameBase * cssPerBase,
            iconPx: iconBase * cssPerBase,
            unclipped,
          };
        });
      }, caseId);

    // 1. Default Optical Sizing: On -> >= 1.25 CSS px frame stroke & >= 0.95 CSS px icon stroke at 20px–24px
    const infantryOpticalOn = await measureScreenStrokes('infantry');
    for (const row of infantryOpticalOn) {
      expect(row.unclipped, `Infantry@${row.scale}px unclipped (Optical On)`).toBe(true);
      expect(row.framePx, `Infantry@${row.scale}px frame CSS px`).toBeGreaterThanOrEqual(1.25);
      expect(row.iconPx, `Infantry@${row.scale}px icon CSS px`).toBeGreaterThanOrEqual(0.95);
    }
    expect(infantryOpticalOn.find((r) => r.scale === 64)?.frameBase).toBe(4);

    // Extended sets (Space, Control Measure, Activities, Cyberspace) also receive optical stroke compensation cleanly
    for (const extCaseId of ['space-satellite', 'cm-checkpoint', 'act-bombing-ied', 'cyber-dco']) {
      const extOpticalOn = await measureScreenStrokes(extCaseId);
      for (const row of extOpticalOn) {
        expect(row.unclipped, `${extCaseId}@${row.scale}px unclipped`).toBe(true);
        expect(
          row.framePx,
          `${extCaseId}@${row.scale}px frame/contour CSS px`,
        ).toBeGreaterThanOrEqual(1.2);
      }
    }

    // CoT non-atom 911 alert marker receives matching optical stroke compensation
    const cotOpticalOn = await measureScreenStrokes('cot-911-alert');
    for (const row of cotOpticalOn) {
      expect(row.unclipped, `CoT 911@${row.scale}px unclipped`).toBe(true);
      expect(row.framePx, `CoT 911@${row.scale}px frame CSS px`).toBeGreaterThanOrEqual(1.25);
    }

    // 2. Toggle Optical Sizing: Off (Raw Linear) -> collapses to 4.0 base units (< 0.7 CSS px at 20–24px) & converges at 64px
    await page.getByTestId('lab-optical-off').click();
    await expect(lab).toHaveAttribute('data-lab-optical', 'off');

    const infantryOpticalOff = await measureScreenStrokes('infantry');
    for (const row of infantryOpticalOff) {
      expect(row.frameBase, `Infantry@${row.scale}px linear base stroke`).toBe(4);
    }
    expect(infantryOpticalOff.find((r) => r.scale === 20)?.framePx ?? 1).toBeLessThan(0.6);
    expect(infantryOpticalOff.find((r) => r.scale === 24)?.framePx ?? 1).toBeLessThan(0.7);
    expect(infantryOpticalOff.find((r) => r.scale === 64)?.framePx).toBeCloseTo(
      infantryOpticalOn.find((r) => r.scale === 64)?.framePx ?? 0,
      2,
    );

    // 3. Compare (Off vs On) side-by-side renders 310 swatches (155 linear + 155 optical)
    await page.getByTestId('lab-optical-compare').click();
    await expect(lab).toHaveAttribute('data-lab-optical', 'compare');
    await expect(lab.getByTestId('readability-swatch')).toHaveCount(310);
    await expect(
      lab.locator('[data-testid="readability-swatch"][data-optical="false"]'),
    ).toHaveCount(155);
    await expect(
      lab.locator('[data-testid="readability-swatch"][data-optical="true"]'),
    ).toHaveCount(155);

    // Capture side-by-side Optical Off vs On artifact on Dark TOC
    const comparePath = testInfo.outputPath('readability-lab-optical-compare.png');
    await lab.screenshot({ path: comparePath });
    await testInfo.attach('readability-lab-optical-compare.png', {
      path: comparePath,
      contentType: 'image/png',
    });

    // Return to Optical Sizing: On for Detail LOD verification
    await page.getByTestId('lab-optical-on').click();
    await expect(lab).toHaveAttribute('data-lab-optical', 'on');

    const inspectLodLayers = async () =>
      page.evaluate(() => {
        const scales = [20, 24, 32, 48, 64];
        const airborne = scales.map((scale) => {
          const svg = document.querySelector<SVGSVGElement>(
            `[data-testid="readability-cell"][data-case-id="airborne-infantry"][data-scale="${scale}"] svg[role="img"]`,
          );
          return {
            scale,
            hasMod2: (svg?.querySelectorAll('[data-layer="modifier-2"]').length ?? 0) > 0,
            ariaLabel: svg?.getAttribute('aria-label') ?? '',
          };
        });
        const spaceComms = scales.map((scale) => {
          const svg = document.querySelector<SVGSVGElement>(
            `[data-testid="readability-cell"][data-case-id="space-comms-sat"][data-scale="${scale}"] svg[role="img"]`,
          );
          return {
            scale,
            hasMod1: (svg?.querySelectorAll('[data-layer="modifier-1"]').length ?? 0) > 0,
            ariaLabel: svg?.getAttribute('aria-label') ?? '',
          };
        });
        const hq = scales.map((scale) => {
          const svg = document.querySelector<SVGSVGElement>(
            `[data-testid="readability-cell"][data-case-id="hq-tf-bn-damaged"][data-scale="${scale}"] svg[role="img"]`,
          );
          return {
            scale,
            hasTf: (svg?.querySelectorAll('[data-layer="task-force-bracket"]').length ?? 0) > 0,
            hasUpperAmp: (svg?.querySelectorAll('[data-layer="amplifier-upper"]').length ?? 0) > 0,
            hasHq: (svg?.querySelectorAll('[data-layer="hq-staff"]').length ?? 0) > 0,
            hasStatus: (svg?.querySelectorAll('[data-layer="status-bar"]').length ?? 0) > 0,
            ariaLabel: svg?.getAttribute('aria-label') ?? '',
          };
        });
        return { airborne, spaceComms, hq };
      });

    // 4. Detail: Full (default) -> all modifiers & exterior amplifiers present at every scale (20px–64px)
    const lodFull = await inspectLodLayers();
    const expectedAirborneAria = lodFull.airborne[4]?.ariaLabel ?? '';
    const expectedSpaceCommsAria = lodFull.spaceComms[4]?.ariaLabel ?? '';
    const expectedHqAria = lodFull.hq[4]?.ariaLabel ?? '';
    expect(expectedAirborneAria.length).toBeGreaterThan(0);
    expect(expectedSpaceCommsAria).toContain('Communication Satellite');
    expect(expectedHqAria).toContain('Battalion');
    for (const row of lodFull.airborne) {
      expect(row.hasMod2, `Airborne@${row.scale}px full has modifier-2`).toBe(true);
      expect(row.ariaLabel).toBe(expectedAirborneAria);
    }
    for (const row of lodFull.spaceComms) {
      expect(row.hasMod1, `SpaceComms@${row.scale}px full has modifier-1`).toBe(true);
      expect(row.ariaLabel).toBe(expectedSpaceCommsAria);
    }
    for (const row of lodFull.hq) {
      expect(row.hasTf, `HQ@${row.scale}px full has task-force-bracket`).toBe(true);
      expect(row.hasUpperAmp, `HQ@${row.scale}px full has amplifier-upper`).toBe(true);
      expect(row.hasHq).toBe(true);
      expect(row.hasStatus).toBe(true);
      expect(row.ariaLabel).toBe(expectedHqAria);
    }

    // 5. Detail: Auto -> omits modifier-1/2 below 32px, omits TF/echelon below 24px, preserves HQ/Status & full ARIA
    await page.getByTestId('lab-detail-auto').click();
    await expect(lab).toHaveAttribute('data-lab-detail', 'auto');
    const lodAuto = await inspectLodLayers();
    for (const row of lodAuto.airborne) {
      expect(row.hasMod2, `Airborne@${row.scale}px auto modifier-2`).toBe(row.scale >= 32);
      expect(row.ariaLabel).toBe(expectedAirborneAria);
    }
    for (const row of lodAuto.spaceComms) {
      expect(row.hasMod1, `SpaceComms@${row.scale}px auto modifier-1`).toBe(row.scale >= 32);
      expect(row.ariaLabel).toBe(expectedSpaceCommsAria);
    }
    for (const row of lodAuto.hq) {
      expect(row.hasTf, `HQ@${row.scale}px auto TF`).toBe(row.scale >= 24);
      expect(row.hasUpperAmp, `HQ@${row.scale}px auto upper amp`).toBe(row.scale >= 24);
      expect(row.hasHq, `HQ@${row.scale}px auto preserves HQ staff`).toBe(true);
      expect(row.hasStatus, `HQ@${row.scale}px auto preserves Status bar`).toBe(true);
      expect(row.ariaLabel).toBe(expectedHqAria);
    }

    // 6. Detail: Compact -> omits modifier-1/2 & TF/echelon at all scales while preserving HQ/Status & full ARIA
    await page.getByTestId('lab-detail-compact').click();
    await expect(lab).toHaveAttribute('data-lab-detail', 'compact');
    const lodCompact = await inspectLodLayers();
    for (const row of lodCompact.airborne) {
      expect(row.hasMod2, `Airborne@${row.scale}px compact omits modifier-2`).toBe(false);
      expect(row.ariaLabel).toBe(expectedAirborneAria);
    }
    for (const row of lodCompact.spaceComms) {
      expect(row.hasMod1, `SpaceComms@${row.scale}px compact omits modifier-1`).toBe(false);
      expect(row.ariaLabel).toBe(expectedSpaceCommsAria);
    }
    for (const row of lodCompact.hq) {
      expect(row.hasTf, `HQ@${row.scale}px compact omits TF`).toBe(false);
      expect(row.hasUpperAmp, `HQ@${row.scale}px compact omits upper amp`).toBe(false);
      expect(row.hasHq, `HQ@${row.scale}px compact preserves HQ staff`).toBe(true);
      expect(row.hasStatus, `HQ@${row.scale}px compact preserves Status bar`).toBe(true);
      expect(row.ariaLabel).toBe(expectedHqAria);
    }

    // 7. Verify Light / Dark / Low-Light / High-Contrast / Monochrome contrast & unclipped viewBoxes at 20px–64px
    await page.getByTestId('lab-detail-full').click();
    const themeSurfaces: ReadonlyArray<{
      readonly theme: 'standard' | 'low-light' | 'high-contrast' | 'monochrome';
      readonly surface: 'light' | 'low-light-toc' | 'dark';
    }> = [
      { theme: 'standard', surface: 'light' },
      { theme: 'low-light', surface: 'low-light-toc' },
      { theme: 'high-contrast', surface: 'dark' },
      { theme: 'monochrome', surface: 'light' },
    ];

    for (const pair of themeSurfaces) {
      await page.getByTestId(`theme-btn-${pair.theme}`).click();
      await page.getByTestId(`surface-btn-${pair.surface}`).click();

      const audit = await page.evaluate(() => {
        const svgs = Array.from(
          document.querySelectorAll<SVGSVGElement>(
            '[data-testid="readability-lab"] svg[role="img"]',
          ),
        );
        const clipped: string[] = [];
        for (const svg of svgs) {
          const vb = (svg.getAttribute('viewBox') ?? '').trim().split(/\s+/).map(Number);
          const [vbX = 0, vbY = 0, vbW = 0, vbH = 0] = vb;
          const bbox = svg.getBBox();
          const tol = 1.5;
          if (
            bbox.width <= 0 ||
            bbox.height <= 0 ||
            bbox.x < vbX - tol ||
            bbox.y < vbY - tol ||
            bbox.x + bbox.width > vbX + vbW + tol ||
            bbox.y + bbox.height > vbY + vbH + tol
          ) {
            clipped.push(svg.getAttribute('data-sidc') ?? svg.getAttribute('data-marker') ?? 'svg');
          }
        }

        const sampleSwatch = document.querySelector<HTMLElement>(
          '[data-testid="readability-cell"][data-case-id="infantry"][data-scale="20"] [data-testid="readability-swatch"]',
        );
        const sampleSvg = sampleSwatch?.querySelector<SVGSVGElement>('svg[role="img"]');
        const frameEl = sampleSvg?.querySelector<SVGElement>('[data-layer="frame"]');
        const iconEl = sampleSvg?.querySelector<SVGElement>('[data-layer="main-icon"] line');
        return {
          total: svgs.length,
          clipped,
          bg: sampleSwatch ? getComputedStyle(sampleSwatch).backgroundColor : '',
          frameFill: frameEl ? getComputedStyle(frameEl).fill : '',
          iconStroke: iconEl ? getComputedStyle(iconEl).stroke : '',
        };
      });

      expect(audit.total).toBe(155);
      expect(audit.clipped).toEqual([]);
      const parsedFill = parseCssColor(audit.frameFill) ?? parseCssColor(audit.bg);
      const parsedIcon = parseCssColor(audit.iconStroke);
      expect(parsedFill).not.toBeNull();
      expect(parsedIcon).not.toBeNull();
      if (parsedFill && parsedIcon) {
        expect(contrastRatio(parsedIcon, parsedFill)).toBeGreaterThanOrEqual(4.5);
      }
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
