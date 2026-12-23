import {
  extractMonogram,
  getFontCss,
  getInvitationHeading,
  getReadableAccent,
  isDarkColor,
  isScriptFont,
  parseDisplayDate,
  type InvitationData,
  type TemplateDefinition,
} from '../types/invitation';

const CANVAS_W = 1080;
const CANVAS_H = 1920;

const CINEMA_TEMPLATE_IDS = new Set([
  'bosphorus-cinema-wedding',
  'villa-candlelight-wedding',
  'starry-lantern-wedding',
  'cinema-gala-birthday',
  'custom-cinema-shimmer',
]);

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  focusY = 0.5
): void {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = x;
  let offsetY = y;

  if (imgRatio > boxRatio) {
    drawH = h;
    drawW = h * imgRatio;
    offsetX = x - (drawW - w) / 2;
  } else {
    drawW = w;
    drawH = w / imgRatio;
    offsetY = y - (drawH - h) * focusY;
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  ctx.restore();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  spacing: number
): void {
  const chars = Array.from(text);
  const totalWidth =
    chars.reduce((sum, ch) => sum + ctx.measureText(ch).width, 0) +
    Math.max(0, chars.length - 1) * spacing;
  let cursor = x - totalWidth / 2;
  ctx.textAlign = 'left';
  for (const ch of chars) {
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + spacing;
  }
  ctx.textAlign = 'center';
}

export async function renderInvitationPngBlob(
  template: TemplateDefinition,
  data: InvitationData
): Promise<Blob> {
  if ('fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if webfont loading times out
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Görsel oluşturulamadı.');

  const isCinema = CINEMA_TEMPLATE_IDS.has(template.id);
  const bg = data.backgroundColor || template.defaults.backgroundColor || '#FAF6EE';
  const darkBg = isCinema || isDarkColor(bg);
  const accent = data.themeColor || template.defaults.themeColor || '#A5875A';
  const displayFont = getFontCss(data.fontFamily);
  const sansFont = '"Plus Jakarta Sans", system-ui, sans-serif';
  const heading = getInvitationHeading(data.eventType).toLocaleUpperCase('tr-TR');
  const { day, rest: monthYear } = parseDisplayDate(data.date);
  const img = await loadImage(data.customPhoto || template.thumbnail);

  if (isCinema) {
    // Full-bleed editorial 9:16 cinema poster
    ctx.fillStyle = template.id === 'bosphorus-cinema-wedding' ? '#1C1814' : '#0E0D10';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    if (img) {
      drawImageCover(
        ctx,
        img,
        0,
        0,
        CANVAS_W,
        CANVAS_H,
        template.id === 'bosphorus-cinema-wedding' ? 0.42 : 0.48
      );
    }

    const isBosphorus = template.id === 'bosphorus-cinema-wedding';
    const scrim = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    if (isBosphorus) {
      scrim.addColorStop(0, 'rgba(250, 244, 232, 0.56)');
      scrim.addColorStop(0.36, 'rgba(250, 244, 232, 0.08)');
      scrim.addColorStop(0.62, 'rgba(22, 18, 14, 0.48)');
      scrim.addColorStop(1, 'rgba(18, 14, 11, 0.90)');
    } else {
      scrim.addColorStop(0, 'rgba(10, 12, 18, 0.72)');
      scrim.addColorStop(0.4, 'rgba(10, 12, 18, 0.25)');
      scrim.addColorStop(0.68, 'rgba(14, 11, 10, 0.76)');
      scrim.addColorStop(1, 'rgba(10, 8, 8, 0.94)');
    }
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle hairline gold cinema border
    ctx.strokeStyle = isBosphorus ? 'rgba(255, 244, 222, 0.42)' : 'rgba(238, 212, 155, 0.38)';
    ctx.lineWidth = 2;
    ctx.strokeRect(58, 58, CANVAS_W - 116, CANVAS_H - 116);

    // Top title nestled in open sky / upper arch
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isBosphorus ? '#5C462C' : '#F2D8A0';
    ctx.font = `600 24px ${sansFont}`;
    drawTrackedText(ctx, heading, CANVAS_W / 2, 230, 6);

    const namesSize = isScriptFont(data.fontFamily) ? 128 : 108;
    ctx.fillStyle = isBosphorus ? '#261F17' : '#FFF9EE';
    ctx.font = `400 ${namesSize}px ${displayFont}`;
    if (!isBosphorus) {
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 24;
    }
    const nameLines = wrapText(ctx, data.names || 'Davetiye', CANVAS_W - 180);
    nameLines.slice(0, 2).forEach((line, idx) => {
      ctx.fillText(line, CANVAS_W / 2, 345 + idx * (namesSize * 1.08));
    });
    ctx.shadowBlur = 0;

    // Divider below title
    const divY = 345 + Math.min(nameLines.length, 2) * (namesSize * 0.72) + 28;
    ctx.fillStyle = isBosphorus ? 'rgba(92,70,44,0.55)' : 'rgba(242,216,160,0.65)';
    ctx.fillRect(CANVAS_W / 2 - 70, divY, 140, 2);

    // Bottom credits area
    ctx.fillStyle = 'rgba(255, 249, 238, 0.94)';
    ctx.font = `400 36px ${sansFont}`;
    const subLines = wrapText(ctx, data.subtitle, CANVAS_W - 220).slice(0, 3);
    const subStartY = 1410 - (subLines.length - 1) * 24;
    subLines.forEach((line, idx) => {
      ctx.fillText(line, CANVAS_W / 2, subStartY + idx * 54);
    });

    // Hairline date strip
    const stripTop = 1560;
    const stripBottom = 1690;
    ctx.strokeStyle = 'rgba(241, 218, 168, 0.48)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(150, stripTop);
    ctx.lineTo(CANVAS_W - 150, stripTop);
    ctx.moveTo(150, stripBottom);
    ctx.lineTo(CANVAS_W - 150, stripBottom);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 246, 229, 0.88)';
    ctx.font = `500 26px ${sansFont}`;
    ctx.textAlign = 'left';
    ctx.fillText((monthYear || data.date).toLocaleUpperCase('tr-TR'), 170, (stripTop + stripBottom) / 2);

    ctx.fillStyle = '#F3DA9E';
    ctx.font = `400 84px ${displayFont}`;
    ctx.textAlign = 'center';
    ctx.fillText(day || '•', CANVAS_W / 2, (stripTop + stripBottom) / 2 + 4);

    ctx.fillStyle = '#FFF9EE';
    ctx.font = `600 26px ${sansFont}`;
    ctx.textAlign = 'right';
    ctx.fillText(data.time || '', CANVAS_W - 170, (stripTop + stripBottom) / 2);

    // Venue
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 249, 238, 0.92)';
    ctx.font = `500 30px ${sansFont}`;
    const venueLines = wrapText(ctx, data.venue, CANVAS_W - 220).slice(0, 2);
    venueLines.forEach((line, idx) => {
      ctx.fillText(line, CANVAS_W / 2, 1756 + idx * 42);
    });
  } else {
    // Refined cotton-paper / editorial poster layout for illustrated templates
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle paper grain dots
    ctx.fillStyle = darkBg ? 'rgba(255,255,255,0.03)' : 'rgba(110,95,75,0.045)';
    for (let y = 24; y < CANVAS_H; y += 36) {
      for (let x = 24; x < CANVAS_W; x += 36) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    const readableAccent = getReadableAccent(accent, bg);
    const ink = darkBg ? '#FAF5EB' : '#2A231C';

    // Double fine stationery frame
    ctx.strokeStyle = darkBg ? 'rgba(240,218,170,0.32)' : 'rgba(42,35,28,0.16)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(56, 56, CANVAS_W - 112, CANVAS_H - 112);
    ctx.strokeStyle = readableAccent;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(72, 72, CANVAS_W - 144, CANVAS_H - 144);
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Top monogram crest for Monogramlı Zarf exports
    const isMonogram = template.id === 'custom-monogram-envelope';
    if (isMonogram) {
      const monogram = extractMonogram(data.names);
      ctx.save();
      ctx.strokeStyle = readableAccent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(CANVAS_W / 2, 148, 46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = readableAccent;
      ctx.font = `500 ${monogram.length >= 3 ? 34 : 40}px ${displayFont}`;
      ctx.fillText(monogram, CANVAS_W / 2, 150);
      ctx.restore();
    }

    // Top heading
    ctx.fillStyle = readableAccent;
    ctx.font = `600 24px ${sansFont}`;
    drawTrackedText(ctx, heading, CANVAS_W / 2, isMonogram ? 236 : 185, 6);

    // Names
    const namesSize = isScriptFont(data.fontFamily) ? 122 : 98;
    ctx.fillStyle = ink;
    ctx.font = `400 ${namesSize}px ${displayFont}`;
    const nameLines = wrapText(ctx, data.names || 'Davetiye', CANVAS_W - 200);
    nameLines.slice(0, 2).forEach((line, idx) => {
      ctx.fillText(line, CANVAS_W / 2, 300 + idx * (namesSize * 1.06));
    });

    const artTop = nameLines.length > 1 ? 500 : 420;
    const artW = 760;
    const artH = 760;
    const artX = (CANVAS_W - artW) / 2;

    // Ivory mat card for illustration
    ctx.save();
    ctx.shadowColor = 'rgba(29, 28, 26, 0.14)';
    ctx.shadowBlur = 42;
    ctx.shadowOffsetY = 18;
    drawRoundedRect(ctx, artX - 20, artTop - 20, artW + 40, artH + 40, 28);
    ctx.fillStyle = darkBg ? '#FAF8F4' : '#FFFFFF';
    ctx.fill();
    ctx.restore();

    if (img) {
      ctx.save();
      drawRoundedRect(ctx, artX, artTop, artW, artH, 18);
      ctx.clip();
      const focusY = template.id === 'puppy-chick-birthday' ? 0.72 : 0.45;
      drawImageCover(ctx, img, artX, artTop, artW, artH, focusY);
      ctx.restore();
    }

    // Subtitle
    const subY = artTop + artH + 108;
    ctx.fillStyle = darkBg ? 'rgba(250,245,235,0.86)' : 'rgba(42,35,28,0.82)';
    ctx.font = `400 34px ${sansFont}`;
    const subLines = wrapText(ctx, data.subtitle, CANVAS_W - 240).slice(0, 3);
    subLines.forEach((line, idx) => {
      ctx.fillText(line, CANVAS_W / 2, subY + idx * 50);
    });

    // Date / Day / Time band
    const stripTop = 1520;
    const stripBottom = 1656;
    ctx.strokeStyle = darkBg ? 'rgba(255,255,255,0.22)' : 'rgba(42,35,28,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(150, stripTop);
    ctx.lineTo(CANVAS_W - 150, stripTop);
    ctx.moveTo(150, stripBottom);
    ctx.lineTo(CANVAS_W - 150, stripBottom);
    ctx.stroke();

    ctx.fillStyle = darkBg ? 'rgba(250,245,235,0.82)' : 'rgba(42,35,28,0.75)';
    ctx.font = `500 26px ${sansFont}`;
    ctx.textAlign = 'left';
    ctx.fillText((monthYear || data.date).toLocaleUpperCase('tr-TR'), 166, (stripTop + stripBottom) / 2);

    ctx.fillStyle = readableAccent;
    ctx.font = `400 84px ${displayFont}`;
    ctx.textAlign = 'center';
    ctx.fillText(day || '•', CANVAS_W / 2, (stripTop + stripBottom) / 2 + 4);

    ctx.fillStyle = ink;
    ctx.font = `600 26px ${sansFont}`;
    ctx.textAlign = 'right';
    ctx.fillText(data.time || '', CANVAS_W - 166, (stripTop + stripBottom) / 2);

    // Venue
    ctx.textAlign = 'center';
    ctx.fillStyle = darkBg ? 'rgba(250,245,235,0.9)' : 'rgba(42,35,28,0.88)';
    ctx.font = `500 30px ${sansFont}`;
    const venueLines = wrapText(ctx, data.venue, CANVAS_W - 220).slice(0, 2);
    venueLines.forEach((line, idx) => {
      ctx.fillText(line, CANVAS_W / 2, 1730 + idx * 42);
    });
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('PNG dosyası oluşturulamadı.'));
      },
      'image/png',
      1
    );
  });
}
