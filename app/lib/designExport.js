// app/lib/designExport.js
import { jsPDF } from 'jspdf';

/**
 * Helper to convert hex or rgb string to { r, g, b }
 */
function hexToRgb(hex) {
  if (!hex || hex === 'transparent') return { r: 255, g: 255, b: 255 };
  if (hex.startsWith('rgba') || hex.startsWith('rgb')) {
    const parts = hex.match(/\d+/g);
    if (parts && parts.length >= 3) {
      return { r: parseInt(parts[0]), g: parseInt(parts[1]), b: parseInt(parts[2]) };
    }
  }
  let cleanHex = hex.replace('#', '');
  if (cleanHex.length === 3) {
    cleanHex = cleanHex.split('').map((c) => c + c).join('');
  }
  if (cleanHex.length !== 6) return { r: 0, g: 0, b: 0 };
  return {
    r: parseInt(cleanHex.substring(0, 2), 16),
    g: parseInt(cleanHex.substring(2, 4), 16),
    b: parseInt(cleanHex.substring(4, 6), 16)
  };
}

/**
 * Render design on 300 DPI canvas matching exact HTML Studio positions for text, logos & background
 */
async function createDesignCanvas(elements = [], background = '#ffffff', width = 620, height = 350) {
  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch (e) {}
  }

  const canvas = document.createElement('canvas');
  const scale = 3; // 300 DPI print quality
  const targetW = Math.round(width || 620);
  const targetH = Math.round(height || 350);
  canvas.width = targetW * scale;
  canvas.height = targetH * scale;
  const ctx = canvas.getContext('2d');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Fill background (Color or Image)
  if (background && background !== 'transparent' && !background.startsWith('http') && !background.startsWith('data:') && !background.startsWith('blob:')) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // Draw background image if URL
  if (background && (background.startsWith('http') || background.startsWith('data:') || background.startsWith('blob:'))) {
    try {
      const bgImg = new Image();
      bgImg.crossOrigin = 'anonymous';
      await new Promise((resolve) => {
        bgImg.onload = resolve;
        bgImg.onerror = resolve;
        bgImg.src = background;
      });
      if (bgImg.width > 0) {
        ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);
      }
    } catch (e) {}
  }

  // 2. Draw all elements (Text, Logos/Images, Shapes with exact positions & alignment)
  for (const el of elements) {
    const x = (el.x || 0) * scale;
    const y = (el.y || 0) * scale;
    const w = (el.width || 100) * scale;
    const h = (el.height || 40) * scale;

    ctx.save();

    if (el.type === 'text') {
      const fontSize = (el.fontSize || 16) * scale;
      const fontFamily = el.fontFamily || 'Fira Sans';
      const fontWeight = el.bold ? 'bold' : 'normal';
      const fontStyle = el.italic ? 'italic' : 'normal';

      ctx.font = `${fontStyle} ${fontWeight} ${fontSize}px ${fontFamily}, sans-serif`;
      ctx.fillStyle = el.color || '#0f172a';
      ctx.textBaseline = 'top';

      let textX = x;
      const align = (el.align || 'left').toLowerCase();
      if (align === 'center') {
        textX = x + w / 2;
        ctx.textAlign = 'center';
      } else if (align === 'right') {
        textX = x + w;
        ctx.textAlign = 'right';
      } else {
        textX = x;
        ctx.textAlign = 'left';
      }

      if (el.effect === 'shadow') {
        ctx.shadowColor = el.shadowColor || 'rgba(0,0,0,0.4)';
        ctx.shadowBlur = (el.shadowBlur || 10) * scale;
        ctx.shadowOffsetX = (el.shadowDistance || 5) * scale;
        ctx.shadowOffsetY = (el.shadowDistance || 5) * scale;
      }

      const lines = String(el.text || '').split('\n');
      const lineHeight = fontSize * 1.25;

      lines.forEach((line, lineIdx) => {
        ctx.fillText(line, textX, y + lineIdx * lineHeight);
      });
    } else if ((el.type === 'image' || el.type === 'svg') && (el.url || el.svgContent)) {
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        await new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = resolve;
          if (el.url) {
            img.src = el.url;
          } else if (el.svgContent) {
            const blob = new Blob([el.svgContent], { type: 'image/svg+xml;charset=utf-8' });
            img.src = URL.createObjectURL(blob);
          } else {
            resolve();
          }
        });

        if (img.width > 0 && img.height > 0) {
          let drawX = x;
          let drawY = y;
          let drawW = w;
          let drawH = h;
          const imgAspect = img.width / img.height;
          const boxAspect = w / h;
          if (imgAspect > boxAspect) {
            drawH = w / imgAspect;
            drawY = y + (h - drawH) / 2;
          } else {
            drawW = h * imgAspect;
            drawX = x + (w - drawW) / 2;
          }
          ctx.drawImage(img, drawX, drawY, drawW, drawH);
        }
      } catch (e) {}
    } else if (el.shapeType === 'circle') {
      ctx.fillStyle = el.fill || '#000000';
      ctx.beginPath();
      const radius = Math.min(w, h) / 2;
      ctx.arc(x + radius, y + radius, radius, 0, Math.PI * 2);
      ctx.fill();
    } else if (el.shapeType === 'triangle') {
      ctx.fillStyle = el.fill || '#000000';
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = el.fill || '#000000';
      ctx.fillRect(x, y, w, h);
    }

    ctx.restore();
  }

  return { canvas, width: targetW, height: targetH };
}

/**
 * Generate Canva-Editable PDF containing native editable text, shapes, and image elements
 */
export async function downloadDesignAsPDF(elements = [], background = '#ffffff', width = 620, height = 350, filename = 'design.pdf') {
  const targetW = Math.round(width || 620);
  const targetH = Math.round(height || 350);

  const pdf = new jsPDF({
    orientation: targetW > targetH ? 'landscape' : 'portrait',
    unit: 'px',
    format: [targetW, targetH]
  });

  // 1. Fill Background Layer
  if (background && background !== 'transparent' && !background.startsWith('http') && !background.startsWith('data:') && !background.startsWith('blob:')) {
    const bgRgb = hexToRgb(background);
    pdf.setFillColor(bgRgb.r, bgRgb.g, bgRgb.b);
    pdf.rect(0, 0, targetW, targetH, 'F');
  } else {
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, targetW, targetH, 'F');
  }

  // Draw background image if URL
  if (background && (background.startsWith('http') || background.startsWith('data:') || background.startsWith('blob:'))) {
    try {
      const bgImg = new Image();
      bgImg.crossOrigin = 'anonymous';
      await new Promise((resolve) => {
        bgImg.onload = resolve;
        bgImg.onerror = resolve;
        bgImg.src = background;
      });
      if (bgImg.width > 0) {
        const bgCanvas = document.createElement('canvas');
        bgCanvas.width = bgImg.width;
        bgCanvas.height = bgImg.height;
        const bgCtx = bgCanvas.getContext('2d');
        bgCtx.drawImage(bgImg, 0, 0);
        pdf.addImage(bgCanvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, targetW, targetH);
      }
    } catch (e) {}
  }

  // 2. Add elements as native PDF objects (Canva editable text & graphics)
  for (const el of elements) {
    const x = el.x || 0;
    const y = el.y || 0;
    const w = el.width || 100;
    const h = el.height || 40;

    if (el.type === 'text') {
      const fontSize = el.fontSize || 16;
      const textRgb = hexToRgb(el.color || '#0f172a');
      pdf.setTextColor(textRgb.r, textRgb.g, textRgb.b);
      pdf.setFontSize(fontSize);

      if (el.bold && el.italic) {
        pdf.setFont('helvetica', 'bolditalic');
      } else if (el.bold) {
        pdf.setFont('helvetica', 'bold');
      } else if (el.italic) {
        pdf.setFont('helvetica', 'italic');
      } else {
        pdf.setFont('helvetica', 'normal');
      }

      let textX = x;
      const align = (el.align || 'left').toLowerCase();
      if (align === 'center') {
        textX = x + w / 2;
      } else if (align === 'right') {
        textX = x + w;
      }

      const lines = String(el.text || '').split('\n');

      lines.forEach((line, lineIdx) => {
        pdf.text(line, textX, y + (lineIdx + 1) * fontSize * 0.85, {
          align: align === 'center' ? 'center' : align === 'right' ? 'right' : 'left'
        });
      });
    } else if ((el.type === 'image' || el.type === 'svg') && (el.url || el.svgContent)) {
      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        await new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = resolve;
          if (el.url) {
            img.src = el.url;
          } else if (el.svgContent) {
            const blob = new Blob([el.svgContent], { type: 'image/svg+xml;charset=utf-8' });
            img.src = URL.createObjectURL(blob);
          } else {
            resolve();
          }
        });

        if (img.width > 0 && img.height > 0) {
          const imgCanvas = document.createElement('canvas');
          imgCanvas.width = img.width;
          imgCanvas.height = img.height;
          const imgCtx = imgCanvas.getContext('2d');
          imgCtx.drawImage(img, 0, 0);

          let drawX = x;
          let drawY = y;
          let drawW = w;
          let drawH = h;
          const imgAspect = img.width / img.height;
          const boxAspect = w / h;
          if (imgAspect > boxAspect) {
            drawH = w / imgAspect;
            drawY = y + (h - drawH) / 2;
          } else {
            drawW = h * imgAspect;
            drawX = x + (w - drawW) / 2;
          }

          pdf.addImage(imgCanvas.toDataURL('image/png'), 'PNG', drawX, drawY, drawW, drawH);
        }
      } catch (e) {}
    } else {
      const fillRgb = hexToRgb(el.fill || '#000000');
      pdf.setFillColor(fillRgb.r, fillRgb.g, fillRgb.b);
      if (el.shapeType === 'circle') {
        const radius = Math.min(w, h) / 2;
        pdf.circle(x + radius, y + radius, radius, 'F');
      } else {
        pdf.rect(x, y, w, h, 'F');
      }
    }
  }

  pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

/**
 * Convert customer uploaded photo / artwork URL into a PDF document and download
 */
export async function downloadPhotoAsPDF(imageUrl, filename = 'photo.pdf') {
  if (!imageUrl) return;
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = imageUrl;
    });

    const w = img.width || 600;
    const h = img.height || 400;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);

    const imgData = canvas.toDataURL('image/jpeg', 0.98);
    const pdf = new jsPDF({
      orientation: w > h ? 'landscape' : 'portrait',
      unit: 'px',
      format: [w, h]
    });

    pdf.addImage(imgData, 'JPEG', 0, 0, w, h);
    pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
  } catch (e) {
    downloadPhotoAsJPG(imageUrl, filename.replace(/\.pdf$/, '.jpg'));
  }
}

/**
 * Render design on high-resolution 300 DPI canvas and download as JPG format with exact positions
 */
export async function downloadDesignAsJPG(elements = [], background = '#ffffff', width = 620, height = 350, filename = 'design.jpg') {
  const { canvas } = await createDesignCanvas(elements, background, width, height);
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.endsWith('.jpg') || filename.endsWith('.jpeg') ? filename : `${filename}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 'image/jpeg', 0.95);
}

/**
 * Trigger high-resolution JPG download for customer uploaded photo / artwork URL
 */
export async function downloadPhotoAsJPG(imageUrl, filename = 'photo.jpg') {
  if (!imageUrl) return;
  try {
    const response = await fetch(imageUrl);
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.endsWith('.jpg') || filename.endsWith('.jpeg') ? filename : `${filename}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch (e) {
    const a = document.createElement('a');
    a.href = imageUrl;
    a.target = '_blank';
    a.download = filename;
    a.click();
  }
}
