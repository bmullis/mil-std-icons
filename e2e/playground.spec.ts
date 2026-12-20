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
  test('renders all 140 curated entities and 12 CoT markers with valid SVG geometry, ARIA labels, search, and filters', async ({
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

    // 140 MIL-STD curated entities + 12 CoT non-atom markers = 152 catalog cards
    await expect(page.getByTestId('catalog-count')).toContainText('Showing 152 of 152 symbols');
    const cards = page.getByTestId('catalog-card');
    await expect(cards).toHaveCount(152);
    await expect(page.locator('[data-testid="catalog-card"][data-kind="mil-std"]')).toHaveCount(
      140,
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

    expect(svgAudit.total).toBe(152);
    expect(svgAudit.failures).toEqual([]);

    // Verify all 7 symbol set filter pills + CoT Markers pill
    const expectedPillCounts: ReadonlyArray<readonly [string, number]> = [
      ['01', 21],
      ['02', 10],
      ['10', 40],
      ['15', 19],
      ['20', 18],
      ['30', 20],
      ['35', 12],
      ['cot', 12],
      ['all', 152],
    ];

    for (const [pillId, expectedCount] of expectedPillCounts) {
      await page.getByTestId(`filter-pill-${pillId}`).click();
      await expect(page.getByTestId('catalog-card')).toHaveCount(expectedCount);
    }

    // Verify affiliation switcher updates catalog SIDCs (e.g. Hostile, Joker, Faker)
    await page.getByTestId('catalog-affiliation').selectOption('hostile');
    await expect(page.locator('[data-item-id="10:121100"] svg[role="img"]')).toHaveAttribute(
      'data-sidc',
      '10061000001211000000',
    );

    await page.getByTestId('catalog-affiliation').selectOption('faker');
    await expect(page.locator('[data-item-id="10:121100"] svg[role="img"]')).toHaveAttribute(
      'data-sidc',
      '10161000001211000000',
    );

    await page.getByTestId('catalog-affiliation').selectOption('friend');

    // Verify search finds MIL-STD entity by code and CoT marker by type
    await page.getByTestId('catalog-search').fill('b-a-o-tbl');
    await expect(page.getByTestId('catalog-card')).toHaveCount(1);
    await expect(page.getByTestId('catalog-card').first()).toContainText('911 / Emergency Alert');

    // Clicking a catalog card loads it directly into the Composer
    await page.getByTestId('catalog-card').first().click();
    await expect(page.getByTestId('composer-cot-input')).toHaveValue('b-a-o-tbl');
    await expect(page.getByTestId('composer-aria-label')).toContainText('911 / Emergency Alert');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('exercises SIDC & CoT Composer controls, fallback symbols, validation errors, and live ARIA labels', async ({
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

  test('mounts offline MapLibre GL canvas, registers all 6 symbols via addMilStdImage, and switches themes with zero errors', async ({
    page,
  }, testInfo) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);

    await page.goto('/');

    const mapSection = page.getByTestId('maplibre-demo');
    await mapSection.scrollIntoViewIfNeeded();

    await expect(mapSection).toHaveAttribute('data-maplibre-status', 'ready', {
      timeout: 15_000,
    });
    await expect(mapSection).toHaveAttribute('data-registered-images', '6');
    await expect(mapSection).toHaveAttribute('data-maplibre-theme', 'standard');

    const canvas = mapSection.locator('canvas.maplibregl-canvas');
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    expect(box?.width ?? 0).toBeGreaterThan(200);
    expect(box?.height ?? 0).toBeGreaterThan(200);

    // Cycle all themes and verify live overwrite re-registration works cleanly with zero WebGL/image-decode errors
    for (const theme of ['low-light', 'high-contrast', 'monochrome', 'standard'] as const) {
      await page.getByTestId(`theme-btn-${theme}`).click();
      await expect(mapSection).toHaveAttribute('data-maplibre-theme', theme, { timeout: 10_000 });
      await expect(mapSection).toHaveAttribute('data-maplibre-status', 'ready');
      await expect(mapSection).toHaveAttribute('data-registered-images', '6');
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
});
