/**
 * PNG and SVG export (PLAN.md §6). The SVG is drawn from the chart data, not
 * captured from the page, so it is crisp at any size and looks the same on
 * every device. Exports always use the light palette, which also prints well.
 */
import {
  TRANSFORMATION_TERMS,
  movingStarTerm,
  type Chart,
  type Horoscope,
  type LabelMode,
  type Transformation,
} from '@zwds/core';
import { GRID_POSITION } from './grid';
import {
  bureauLabel,
  branchLabel,
  brightnessLabel,
  hourRange,
  isMajorStar,
  isMalefic,
  lunarDateLabel,
  palaceLabel,
  starLabel,
  stemBranchLabel,
  transformationLabel,
} from './labels';
import {
  badgeMark,
  layerMark,
  overlayByBranch,
  overlayRoleLabel,
  overlayTransformations,
} from './overlay';

const C = {
  paper: '#f7f2e8',
  cell: '#fffcf6',
  centre: '#f7f2e8',
  ink: '#23201b',
  muted: '#6e665a',
  line: '#a89b84',
  rule: '#d6ccb9',
  accent: '#a8352a',
  malefic: '#8a4b3a',
  decade: '#7a4f00',
  annual: '#0b6066',
  lu: '#2e7a4c',
  quan: '#7b3f8c',
  ke: '#2c5c9c',
  ji: '#b23a2b',
} as const;

const T_COLOUR: Record<Transformation, string> = { lu: C.lu, quan: C.quan, ke: C.ke, ji: C.ji };

const FONT = `system-ui, -apple-system, 'Segoe UI', Roboto, 'PingFang TC', 'Noto Sans CJK TC', sans-serif`;

const CELL_W = 300;
const CELL_H = 236;
const MARGIN = 28;
const HEADER = 64;
const FOOTER = 40;
export const EXPORT_WIDTH = MARGIN * 2 + CELL_W * 4;
export const EXPORT_HEIGHT = HEADER + CELL_H * 4 + FOOTER + MARGIN;

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );

/** Rough text width: CJK glyphs are square, Latin about half. Used where nothing can measure. */
export function estimateWidth(s: string, size: number): number {
  let w = 0;
  for (const ch of s) w += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? size : size * 0.56;
  return w;
}

let measureCtx: CanvasRenderingContext2D | null | undefined;

/** Text width in the export font, measured by the browser when it can. */
export function textWidth(s: string, size: number, weight = 400): number {
  if (measureCtx === undefined) {
    measureCtx = null;
    const testEnv = typeof navigator !== 'undefined' && /jsdom/.test(navigator.userAgent);
    if (typeof document !== 'undefined' && !testEnv) {
      try {
        measureCtx = document.createElement('canvas').getContext('2d');
      } catch {
        measureCtx = null;
      }
    }
  }
  if (!measureCtx) return estimateWidth(s, size);
  measureCtx.font = `${weight} ${size}px ${FONT}`;
  return measureCtx.measureText(s).width;
}

function text(
  x: number,
  y: number,
  s: string,
  o: {
    size: number;
    fill?: string;
    weight?: number;
    anchor?: 'start' | 'end' | 'middle';
    spacing?: number;
  },
) {
  return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${o.size}"${o.weight ? ` font-weight="${o.weight}"` : ''} fill="${o.fill ?? C.ink}"${o.anchor && o.anchor !== 'start' ? ` text-anchor="${o.anchor}"` : ''}${o.spacing ? ` letter-spacing="${o.spacing}"` : ''}>${esc(s)}</text>`;
}

/** A small rounded label; returns its markup and width. */
function badge(
  x: number,
  baseline: number,
  label: string,
  colour: string,
  style: 'solid' | 'outline' | 'dashed',
  size = 12,
) {
  const w = textWidth(label, size - 1, 700) + 8;
  const h = size + 4;
  const y = baseline - size + 0.5;
  const rect =
    style === 'solid'
      ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${colour}"/>`
      : `<rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" rx="3" fill="none" stroke="${colour}"${style === 'dashed' ? ' stroke-dasharray="2.5 2"' : ''}/>`;
  const t = text(x + w / 2, baseline - 1, label, {
    size: size - 1,
    weight: 700,
    fill: style === 'solid' ? '#ffffff' : colour,
    anchor: 'middle',
  });
  return { svg: rect + t, width: w };
}

interface Token {
  parts: { svg: (x: number, y: number) => string; width: number }[];
}

/** Lay tokens out left to right, wrapping inside the cell. Returns markup and the next baseline. */
function flow(tokens: Token[], x0: number, y0: number, maxW: number, lineH: number, gap: number) {
  let x = x0;
  let y = y0;
  let out = '';
  for (const t of tokens) {
    const w = t.parts.reduce((a, p) => a + p.width, 0) + (t.parts.length - 1) * 3;
    if (x > x0 && x + w > x0 + maxW) {
      x = x0;
      y += lineH;
    }
    for (const p of t.parts) {
      out += p.svg(x, y);
      x += p.width + 3;
    }
    x += gap - 3;
  }
  return { svg: out, next: y + lineH };
}

export function chartSvg(
  chart: Chart,
  mode: LabelMode,
  opts: { horoscope?: Horoscope | null; title?: string } = {},
): string {
  const h = opts.horoscope ?? null;
  const overlay = h ? overlayByBranch(h) : null;
  const overlayT = h ? overlayTransformations(h) : null;
  const out: string[] = [];

  out.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${EXPORT_WIDTH}" height="${EXPORT_HEIGHT}" viewBox="0 0 ${EXPORT_WIDTH} ${EXPORT_HEIGHT}" font-family="${esc(FONT)}">`,
    `<rect width="100%" height="100%" fill="${C.paper}"/>`,
    text(MARGIN, 42, opts.title ?? 'Zi Wei Dou Shu 紫微斗數', { size: 22, weight: 700 }),
  );
  if (h) {
    out.push(
      text(
        EXPORT_WIDTH - MARGIN,
        42,
        `${h.year} · age ${h.age} · decade ${h.decade.ages.startAge}–${h.decade.ages.endAge}`,
        {
          size: 15,
          fill: C.muted,
          anchor: 'end',
        },
      ),
    );
  }

  const gx = MARGIN;
  const gy = HEADER;
  out.push(
    `<rect x="${gx}" y="${gy}" width="${CELL_W * 4}" height="${CELL_H * 4}" rx="10" fill="${C.line}"/>`,
  );

  for (const p of chart.palaces) {
    const { row, col } = GRID_POSITION[p.branch];
    const x = gx + (col - 1) * CELL_W;
    const y = gy + (row - 1) * CELL_H;
    const ox = x + 12;
    const innerW = CELL_W - 24;
    out.push(
      `<rect x="${x + 0.5}" y="${y + 0.5}" width="${CELL_W - 1}" height="${CELL_H - 1}" fill="${C.cell}"/>`,
    );
    if (overlay?.[p.branch]!.annualRole === 'life') {
      out.push(
        `<rect x="${x + 0.5}" y="${y + 0.5}" width="${CELL_W - 1}" height="3" fill="${C.annual}"/>`,
      );
    }
    if (overlay?.[p.branch]!.decadeRole === 'life') {
      out.push(
        `<rect x="${x + 0.5}" y="${y + 0.5}" width="3" height="${CELL_H - 1}" fill="${C.decade}"/>`,
      );
    }

    const starToken = (s: (typeof p.stars)[number], major: boolean): Token => {
      const size = major ? (mode === 'zh' ? 20 : 17) : mode === 'zh' ? 15 : 13;
      const name = starLabel(s.id, mode);
      const parts: Token['parts'] = [
        {
          width: textWidth(name, size, major ? 700 : 400),
          svg: (tx, ty) =>
            text(tx, ty, name, {
              size,
              weight: major ? 700 : 400,
              fill: isMalefic(s.id) ? C.malefic : C.ink,
            }),
        },
      ];
      if (s.brightness) {
        const b = brightnessLabel(s.brightness, mode);
        parts.push({
          width: textWidth(b, 10),
          svg: (tx, ty) => text(tx, ty, b, { size: 10, fill: C.muted }),
        });
      }
      if (s.transformation) {
        const l = transformationLabel(s.transformation, mode);
        const w = textWidth(l, 11, 700) + 8;
        const t = s.transformation;
        parts.push({ width: w, svg: (tx, ty) => badge(tx, ty, l, T_COLOUR[t], 'solid').svg });
      }
      for (const o of overlayT?.get(s.id) ?? []) {
        const l = `${badgeMark(o.layer, mode)}${mode === 'zh' ? '' : ' '}${transformationLabel(o.transformation, mode)}`;
        const w = textWidth(l, 11, 700) + 8;
        parts.push({
          width: w,
          svg: (tx, ty) =>
            badge(
              tx,
              ty,
              l,
              T_COLOUR[o.transformation],
              o.layer === 'decade' ? 'dashed' : 'outline',
            ).svg,
        });
      }
      return { parts };
    };

    const majors = p.stars.filter((s) => isMajorStar(s.id));
    const minors = p.stars.filter((s) => !isMajorStar(s.id));
    let cursor = y + 28;
    if (majors.length) {
      const r = flow(
        majors.map((s) => starToken(s, true)),
        ox,
        cursor,
        innerW,
        25,
        10,
      );
      out.push(r.svg);
      cursor = r.next;
    } else {
      out.push(text(ox, cursor, '—', { size: 16, fill: C.line }));
      cursor += 25;
    }
    if (minors.length) {
      const r = flow(
        minors.map((s) => starToken(s, false)),
        ox,
        cursor,
        innerW,
        20,
        9,
      );
      out.push(r.svg);
      cursor = r.next;
    }
    const moving = overlay?.[p.branch]!.moving ?? [];
    if (moving.length) {
      const tokens: Token[] = moving.map((m) => {
        const term = movingStarTerm(m.id, m.layer);
        const label =
          mode === 'zh'
            ? term.zhHant
            : `${layerMark(m.layer, mode)} ${mode === 'pinyin' ? term.pinyin.split(' ')[1]! : term.enShort}`;
        const colour = m.layer === 'decade' ? C.decade : C.annual;
        return {
          parts: [
            {
              width: textWidth(label, 12, 600),
              svg: (tx, ty) => text(tx, ty, label, { size: 12, weight: 600, fill: colour }),
            },
          ],
        };
      });
      out.push(flow(tokens, ox, cursor, innerW, 18, 8).svg);
    }

    // Foot: palace name, roles, ages and stem-branch.
    const footY = y + CELL_H - 12;
    const roleY = footY - 20;
    const nameY = overlay ? roleY - 22 : footY - 22;
    out.push(
      `<line x1="${ox}" x2="${x + CELL_W - 12}" y1="${nameY - 22}" y2="${nameY - 22}" stroke="${C.rule}" stroke-dasharray="1.5 2.5"/>`,
    );
    const pname = palaceLabel(p.role, mode);
    out.push(text(ox, nameY, pname, { size: 16, weight: 700, fill: C.accent }));
    if (p.isBodyPalace) {
      out.push(
        badge(
          ox + textWidth(pname, 16, 700) + 8,
          nameY,
          mode === 'zh' ? '身' : 'Body',
          C.accent,
          'outline',
          11,
        ).svg,
      );
    }
    if (overlay) {
      const o = overlay[p.branch]!;
      let rx = ox;
      for (const [layer, role] of [
        ['decade', o.decadeRole],
        ['year', o.annualRole],
      ] as const) {
        const label = `${layerMark(layer, mode)}${mode === 'zh' ? '' : ' '}${overlayRoleLabel(role, mode)}`;
        const colour = layer === 'decade' ? C.decade : C.annual;
        const b = badge(rx, roleY, label, colour, role === 'life' ? 'solid' : 'outline', 12);
        out.push(b.svg);
        rx += b.width + 6;
      }
      if (o.isSmallLimit)
        out.push(
          badge(rx, roleY, mode === 'zh' ? '小限' : 'Small limit', C.muted, 'outline', 12).svg,
        );
    }
    out.push(
      text(ox, footY, `${p.decade.startAge}–${p.decade.endAge}`, { size: 13, fill: C.muted }),
    );
    out.push(
      text(x + CELL_W - 12, footY, stemBranchLabel(p.stem, p.branch, mode), {
        size: 13,
        fill: C.muted,
        anchor: 'end',
      }),
    );
  }

  // Centre.
  const cx = gx + CELL_W;
  const cy = gy + CELL_H;
  out.push(
    `<rect x="${cx + 0.5}" y="${cy + 0.5}" width="${CELL_W * 2 - 1}" height="${CELL_H * 2 - 1}" fill="${C.centre}"/>`,
  );
  const facts: [string, string][] = [
    [
      chart.time ? 'TIME USED' : 'HOUR',
      chart.time ? chart.time.used : `${branchLabel(chart.lunar.hourBranch, 'en')} hour`,
    ],
    ['LUNAR DATE', lunarDateLabel(chart.lunar, mode)],
    [
      'BIRTH HOUR',
      `${branchLabel(chart.lunar.hourBranch, mode)} ${hourRange(chart.lunar.hourBranch)}`,
    ],
    ['BUREAU', bureauLabel(chart.bureau.element, mode)],
    ['LIFE MASTER', starLabel(chart.lifeMaster, mode)],
    ['BODY MASTER', starLabel(chart.bodyMaster, mode)],
  ];
  facts.forEach(([label, value], i) => {
    const fx = cx + 24 + (i % 2) * (CELL_W - 12);
    const fy = cy + 36 + Math.floor(i / 2) * 54;
    out.push(text(fx, fy, label, { size: 11, fill: C.muted, spacing: 1 }));
    out.push(text(fx, fy + 22, value, { size: 17, weight: 650 }));
  });
  const pillarY = cy + 36 + 3 * 54 + 10;
  out.push(text(cx + 24, pillarY, 'FOUR PILLARS', { size: 11, fill: C.muted, spacing: 1 }));
  (['year', 'month', 'day', 'hour'] as const).forEach((k, i) => {
    const px = cx + 24 + 58 + i * ((CELL_W * 2 - 48) / 4);
    out.push(
      text(px, pillarY + 24, k[0]!.toUpperCase() + k.slice(1), {
        size: 12,
        fill: C.muted,
        anchor: 'middle',
      }),
    );
    out.push(
      text(
        px,
        pillarY + 52,
        stemBranchLabel(chart.pillars[k].stem, chart.pillars[k].branch, mode),
        { size: 20, weight: 650, anchor: 'middle' },
      ),
    );
  });
  out.push(
    text(
      cx + 24,
      cy + CELL_H * 2 - 18,
      `${chart.input.gender === 'male' ? 'Male' : 'Female'} · ages are East Asian reckoning (虛歲)`,
      {
        size: 12,
        fill: C.muted,
      },
    ),
  );

  // Legend and footer.
  const ly = gy + CELL_H * 4 + 28;
  let lx = MARGIN;
  for (const t of ['lu', 'quan', 'ke', 'ji'] as const) {
    const b = badge(lx, ly, transformationLabel(t, mode), T_COLOUR[t], 'solid', 12);
    out.push(
      b.svg,
      text(lx + b.width + 6, ly, TRANSFORMATION_TERMS[t].en, { size: 13, fill: C.muted }),
    );
    lx += b.width + 6 + textWidth(TRANSFORMATION_TERMS[t].en, 13) + 18;
  }
  out.push(
    text(EXPORT_WIDTH - MARGIN, ly, 'Zi Wei Dou Shu chart · computed in the browser', {
      size: 12,
      fill: C.muted,
      anchor: 'end',
    }),
  );
  out.push('</svg>');
  return out.join('');
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSvg(svg: string, filename: string) {
  download(new Blob([svg], { type: 'image/svg+xml' }), filename);
}

/** Render the SVG to a PNG at `scale` × its size (2 = sharp on high-density screens). */
export async function svgToPngBlob(svg: string, scale = 2): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = EXPORT_WIDTH * scale;
    canvas.height = EXPORT_HEIGHT * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not available');
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('PNG encoding failed'))),
        'image/png',
      ),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function downloadPng(svg: string, filename: string) {
  download(await svgToPngBlob(svg), filename);
}

/** "zwds-2024-02-20-1000.svg" — no names, so files do not reveal whose chart it is. */
export function exportFilename(chart: Chart, ext: 'svg' | 'png', year?: number | null): string {
  const used =
    chart.time?.used.replace(/[: ]/g, (c) => (c === ' ' ? '-' : '')) ??
    `${chart.lunar.year}-hour${chart.lunar.hourBranch}`;
  return `zwds-${used}${year ? `-y${year}` : ''}.${ext}`;
}
