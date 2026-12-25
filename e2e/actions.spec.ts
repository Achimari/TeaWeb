// The four buttons under the set: Tea timer, Join the line, Last five and Add stickers, each its own plain button with
// the table showing between them. The wrapper (.stage > .actions) stays a full-width, transparent layout box, checked
// in stoneware.spec.ts; here are the buttons' own bounds, their states, the first-turn hint under the definition and
// the 200% text case.
import { expect, type Page } from '@playwright/test';
import { api, becomeAdmin, register, test } from './fixtures';

const LABELS = ['Tea timer', 'Join the line', 'Last five', 'Add stickers'];
const read = (page: Page) => page.evaluate(() => {
  const r = (n: Element) => { const b = n.getBoundingClientRect(); return { left: b.left, top: b.top, right: b.right, bottom: b.bottom, width: b.width, height: b.height }; };
  const wrapper = document.querySelector('.stage > .actions')!, css = getComputedStyle(wrapper);
  const buttons = [...document.querySelectorAll<HTMLElement>('.stage > .actions .hotspots > li > button')];
  return {
    labels: buttons.map((b) => b.querySelector('.hotspot-label')!.textContent), opener: document.querySelectorAll('.stickers-open').length,
    lastHoldsOpener: Boolean(document.querySelector('.hotspots > li:last-child > .stickers-open')),
    buttons: buttons.map(r), cells: buttons.map((b) => r(b.parentElement!)), wrapper: r(wrapper), frame: r(document.querySelector('.turntable')!),
    fill: css.backgroundColor, rule: css.borderTopWidth, cueInActions: Boolean(wrapper.querySelector('.turn-cue')),
    colours: buttons.map((b) => [getComputedStyle(b).backgroundColor, getComputedStyle(b).color]),
    clipped: buttons.filter((b) => b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1).map((b) => b.textContent),
    sideways: document.documentElement.scrollWidth - innerWidth, viewport: innerHeight,
  };
});
async function load(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height }); await page.goto('/');
  await page.waitForSelector('.stage[data-status="ready"]'); await page.evaluate(() => document.fonts.ready);
  return read(page);
}
const rows = (boxes: { top: number }[]) => new Set(boxes.map((b) => Math.round(b.top))).size;
const near = (actual: number, expected: number, what: string, within = 1.5) => expect(Math.abs(actual - expected), `${what}: ${actual.toFixed(1)} vs ${expected.toFixed(1)}`).toBeLessThanOrEqual(within);

for (const [width, height] of [[1440, 900], [1100, 700], [820, 1180], [390, 844], [320, 568], [667, 375], [747, 900], [748, 900], [1054, 700], [1055, 700]] as const)
  test(`at ${width}×${height} four plain buttons sit under the set`, async ({ page }) => {
    const found = await load(page, width, height), { buttons, wrapper } = found;
    expect(found.labels).toEqual(LABELS); expect(found.opener).toBe(1); expect(found.lastHoldsOpener).toBe(true);
    expect(found.fill, 'no band: the table shows through').toBe('rgba(0, 0, 0, 0)'); expect(found.rule).toBe('0px'); expect(found.cueInActions).toBe(false);
    for (const b of buttons) { expect(b.width).toBeGreaterThanOrEqual(44); expect(b.height).toBeGreaterThanOrEqual(44); expect(b.left).toBeGreaterThanOrEqual(wrapper.left - 0.5); expect(b.right).toBeLessThanOrEqual(wrapper.right + 0.5); }
    expect(found.clipped).toEqual([]); expect(found.sideways).toBe(0);
    // Each button fills its own cell, and every button is one height.
    found.cells.forEach((c, i) => { near(buttons[i].width, c.width, `${LABELS[i]} fills its cell`, 0.5); near(buttons[i].height, buttons[0].height, `${LABELS[i]} height`, 0.5); });
    // The three teas warm white with dark text; Add stickers cobalt with white.
    const [light, , , cobalt] = found.colours;
    expect(light).toEqual(['rgb(251, 250, 247)', 'rgb(24, 24, 28)']); expect(cobalt).toEqual(['rgb(38, 59, 132)', 'rgb(255, 255, 255)']);
    const gaps = buttons.slice(1).map((b, i) => b.left - buttons[i].right);
    if (height < 560) {
      // A phone on its side: all four on one line in the scene's width, in the first view.
      expect(rows(buttons)).toBe(1); for (const g of gaps) near(g, 6, 'gap', 0.5);
      expect(buttons[3].bottom, 'in the first view').toBeLessThanOrEqual(found.viewport);
    } else if (width < 748) {
      // A phone: a full-width two-by-two grid, equal columns, 8px gaps, row by row in source order.
      expect(rows(buttons)).toBe(2); near(buttons[0].top, buttons[1].top, 'first row'); near(buttons[2].top, buttons[3].top, 'second row');
      near(buttons[0].left, wrapper.left, 'grid starts at the scene edge', 0.5); near(buttons[1].right, wrapper.right, 'and ends at it', 0.5);
      near(buttons[1].left - buttons[0].right, 8, 'column gap', 0.5); near(buttons[2].top - buttons[0].bottom, 8, 'row gap', 0.5);
      near(buttons[0].width, (wrapper.width - 8) / 2, 'equal columns', 0.5); near(buttons[0].height, 44, 'one line, 44px', 0.5);
    } else {
      // A compact centred row with content-sized columns and 10px gaps, the wood showing on both sides.
      expect(rows(buttons)).toBe(1); for (const g of gaps) near(g, 10, 'gap', 0.5);
      const left = buttons[0].left, right = buttons[3].right;
      near((left + right) / 2, (found.frame.left + found.frame.right) / 2, 'centred under the set', 1);
      expect(left, 'the wood shows to the left').toBeGreaterThan(wrapper.left + 8); expect(right, 'and to the right').toBeLessThan(wrapper.right - 8);
      if (width >= 1280) expect(right - left, 'not stretched across a desktop scene').toBeLessThan(0.7 * wrapper.width);
    }
  });

// A running clock and the member's place, together, wherever there is least room: nothing is clipped, the row grows
// rather than spill, and a ticking clock never moves the buttons beside it.
for (const [width, height] of [[1440, 900], [390, 844], [320, 568], [667, 375]] as const)
  test(`at ${width}×${height} a running timer and a place in line fit beside their labels`, async ({ page }) => {
    await page.setViewportSize({ width, height }); await page.goto('/'); await page.waitForSelector('.stage[data-status="ready"]');
    await becomeAdmin(page);
    expect((await api(page, 'POST', '/api/timer', { tea: 'Black' })).status).toBe(200);
    expect((await api(page, 'POST', '/api/queue', {})).status).toBe(200);
    await expect(page.locator('.hotspot-spout .hotspot-badge')).toHaveText(/^\d:\d\d$/);
    await expect(page.locator('.hotspot-body .hotspot-badge')).toHaveText('1st');
    const clock = await page.locator('.hotspot-spout .hotspot-badge').evaluate((n) => ({ colour: getComputedStyle(n).color, digits: getComputedStyle(n).fontVariantNumeric }));
    expect(clock).toEqual({ colour: 'rgb(38, 59, 132)', digits: 'tabular-nums' });
    const before = await read(page); expect(before.clipped).toEqual([]); expect(before.sideways).toBe(0);
    for (const b of before.buttons) expect(b.height).toBeGreaterThanOrEqual(44);
    await expect(page.locator('.hotspot-spout .hotspot-badge')).not.toHaveText((await page.locator('.hotspot-spout .hotspot-badge').textContent())!, { timeout: 3000 });
    const after = await read(page);
    after.buttons.forEach((b, i) => { near(b.left, before.buttons[i].left, `${LABELS[i]} stays put as the clock ticks`, 0.5); near(b.width, before.buttons[i].width, `${LABELS[i]} width`, 0.5); });
  });

test('an empty state takes no room: the label is centred in its button', async ({ page }) => {
  await load(page, 1440, 900);
  const off = await page.locator('.hotspot-spout').evaluate((b) => { const r = b.getBoundingClientRect(), l = b.querySelector('.hotspot-label')!.getBoundingClientRect(); return (l.left - r.left) - (r.right - l.right); });
  expect(Math.abs(off)).toBeLessThanOrEqual(1);
  expect(await page.locator('.hotspot-state').count()).toBe(0);
});

test('hover and an open panel change the fill, never an underline; focus has a ring of its own', async ({ page }) => {
  await load(page, 1440, 900);
  const look = async (s: string) => { await page.waitForTimeout(200); return page.locator(s).evaluate((n) => { const c = getComputedStyle(n), l = getComputedStyle(n.querySelector('.hotspot-label')!); return { fill: c.backgroundColor, edge: c.borderTopColor, underline: l.textDecorationLine, outline: c.outlineStyle }; }); };
  const rest = await look('.hotspot-body'); expect(rest.underline).toBe('none');
  await page.locator('.hotspot-body').hover();
  const hovered = await look('.hotspot-body'); expect(hovered.underline).toBe('none'); expect([hovered.fill, hovered.edge]).not.toEqual([rest.fill, rest.edge]);
  await page.locator('.hotspot-body').click(); await expect(page.getByRole('dialog', { name: 'Join the line' })).toBeVisible(); await page.mouse.move(5, 5);
  const open = await look('.hotspot-body'); expect([open.fill, open.edge]).not.toEqual([rest.fill, rest.edge]);
  await page.keyboard.press('Escape'); await expect(page.locator('.hotspot-body')).toBeFocused();
  expect((await look('.hotspot-body')).outline).toBe('solid');
  await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
  await expect(page.locator('.stickers-open')).toBeFocused(); expect((await look('.stickers-open')).outline).toBe('solid');
});

test('scrolling over the buttons never turns the pot', async ({ page }) => {
  await load(page, 1440, 900);
  const yaw = await page.locator('.stage').getAttribute('data-yaw');
  const box = (await page.locator('.hotspot-body').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.wheel(0, 240); await page.waitForTimeout(400);
  expect(await page.locator('.stage').getAttribute('data-yaw')).toBe(yaw);
});

// The first-turn hint: one quiet line on the paper under the definition, retired by the first turn without moving the
// definition, the buttons or the set. Where the screen is short the buttons come first: the hint stays in the
// turntable's accessible name.
for (const [width, height, shown] of [[1440, 900, true], [1100, 700, true], [820, 1180, true], [390, 844, true], [390, 750, false], [667, 375, false], [320, 568, false]] as const)
  test(`at ${width}×${height} the turning hint is ${shown ? 'under the definition until the first turn' : 'left to the turntable’s name'}`, async ({ page }) => {
    await load(page, width, height);
    const where = () => page.evaluate(() => {
      const r = (s: string) => document.querySelector(s)!.getBoundingClientRect(), cue = document.querySelector<HTMLElement>('.turn-cue')!;
      return { cue: r('.turn-cue'), text: r('.definition'), entry: r('.entry'), stage: r('.stage'), buttons: [...document.querySelectorAll('.hotspots button')].map((b) => Math.round(b.getBoundingClientRect().top)), visible: cue.offsetWidth > 0 && Number(getComputedStyle(cue).opacity) > 0.9, hidden: cue.getAttribute('aria-hidden'), set: document.querySelector('.stage')!.getAttribute('data-set') };
    });
    await expect.poll(async () => (await where()).visible).toBe(shown);
    const before = await where();
    expect(before.hidden).toBe('true');
    expect(await page.locator('.turntable').getAttribute('aria-label')).toMatch(/turn/i);
    expect(before.visible).toBe(shown);
    if (!shown) return;
    expect(before.cue.top, 'under the definition').toBeGreaterThanOrEqual(before.text.bottom); expect(before.cue.left).toBeGreaterThanOrEqual(before.text.left - 0.5);
    expect(before.cue.bottom, 'on the paper, clear of the torn edge').toBeLessThanOrEqual(width >= 1055 ? Infinity : before.stage.top - 4);
    await page.locator('.turntable').focus(); await page.keyboard.press('ArrowRight');
    await expect(page.locator('.turn-cue')).toHaveCSS('opacity', '0');
    await expect(page.locator('.stage[data-moving], .stage[data-turning]')).toHaveCount(0);
    const after = await where();
    expect(after.text).toEqual(before.text); expect(after.buttons).toEqual(before.buttons);
  });

test('at 200% text the buttons stay whole and inside the page', async ({ page }) => {
  for (const [width, height] of [[1440, 900], [390, 844], [667, 375]] as const) {
    await load(page, width, height); await page.addStyleTag({ content: 'html { font-size: 200% }' });
    await expect.poll(async () => (await read(page)).sideways).toBe(0);
    const found = await read(page); expect(found.clipped, `${width}×${height}`).toEqual([]);
    for (const b of found.buttons) { expect(b.height).toBeGreaterThanOrEqual(44); expect(b.right).toBeLessThanOrEqual(found.wrapper.right + 0.5); expect(b.left).toBeGreaterThanOrEqual(found.wrapper.left - 0.5); }
  }
});

test('a member’s place shows in the line button after signing in', async ({ page }) => {
  await load(page, 390, 844); await register(page);
  await page.getByRole('button', { name: /^join the line/i }).click();
  await page.getByRole('dialog', { name: 'Join the line' }).getByRole('button', { name: /^join as/i }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.hotspot-body .hotspot-badge')).toHaveText('1st');
  expect((await read(page)).clipped).toEqual([]);
});
