import { jsPDF } from 'jspdf';
import type { SavedProject } from '../types/spacecraft';
import { calculateBudgetSummary, getLineItemTotal } from './budget';

function formatPdfINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `INR ${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(safe)}`;
}

function pdfSafeText(text: string): string {
  return String(text || '')
    .replace(/₹\s*/g, 'INR ')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF•–—‘’“”…]/g, ' ');
}

async function convertImageUrlToJpegDataUrl(url: string): Promise<string | null> {
  if (typeof document === 'undefined') return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 1200;
        canvas.height = img.naturalHeight || 900;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#F7F5F0';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

async function loadImageAsDataUrl(url: string): Promise<{ dataUrl: string; format: 'JPEG' | 'PNG' } | null> {
  if (!url) return null;
  if (url.startsWith('data:image/')) {
    if (url.startsWith('data:image/png')) {
      return { dataUrl: url, format: 'PNG' };
    }
    if (url.startsWith('data:image/jpeg') || url.startsWith('data:image/jpg')) {
      return { dataUrl: url, format: 'JPEG' };
    }
    // Convert WEBP or other data URL formats to JPEG for jsPDF compatibility
    const converted = await convertImageUrlToJpegDataUrl(url);
    return converted ? { dataUrl: converted, format: 'JPEG' } : null;
  }
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();
    if (blob.type.includes('png') || blob.type.includes('jpeg') || blob.type.includes('jpg')) {
      const format: 'JPEG' | 'PNG' = blob.type.includes('png') ? 'PNG' : 'JPEG';
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read image blob'));
        reader.readAsDataURL(blob);
      });
      return { dataUrl, format };
    }
    // Convert WEBP/other blob types to JPEG via canvas
    const objectUrl = URL.createObjectURL(blob);
    try {
      const converted = await convertImageUrlToJpegDataUrl(objectUrl);
      return converted ? { dataUrl: converted, format: 'JPEG' } : null;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return null;
  }
}

function hexToRgb(hex: string): [number, number, number] {
  const cleaned = hex.replace('#', '');
  if (cleaned.length !== 6) return [116, 125, 100];
  const num = parseInt(cleaned, 16);
  if (Number.isNaN(num)) return [116, 125, 100];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export async function downloadDesignReportPdf(project: SavedProject): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;

  const IVORY: [number, number, number] = [247, 245, 240];
  const CHARCOAL: [number, number, number] = [32, 34, 31];
  const GRAPHITE: [number, number, number] = [75, 79, 72];
  const OLIVE: [number, number, number] = [116, 125, 100];
  const BEIGE: [number, number, number] = [221, 211, 196];

  const paintPageBg = () => {
    doc.setFillColor(...IVORY);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');
  };

  const addFooter = (pageNum: number) => {
    doc.setDrawColor(...BEIGE);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 14, pageWidth - margin, pageHeight - 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...GRAPHITE);
    doc.text(
      `SpaceCraft AI  ·  Reimagine Your Space  ·  ${
        project.sourceType === 'ai' ? 'AI-Generated Proposal' : 'Sample Demonstration Report'
      }`,
      margin,
      pageHeight - 9,
    );
    doc.text(`Page ${pageNum}`, pageWidth - margin, pageHeight - 9, { align: 'right' });
  };

  let y = 20;
  const pageRef = { current: 1 };

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 22) {
      addFooter(pageRef.current);
      doc.addPage();
      paintPageBg();
      pageRef.current += 1;
      y = 20;
    }
  };

  // Page 1: Cover & Visual Comparison
  paintPageBg();
  doc.setFont('times', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...CHARCOAL);
  doc.text('SpaceCraft AI', margin, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...OLIVE);
  doc.text('INTERIOR DESIGN PROPOSAL', pageWidth - margin, y, { align: 'right' });

  y += 4;
  doc.setDrawColor(...BEIGE);
  doc.setLineWidth(0.4);
  doc.line(margin, y, pageWidth - margin, y);

  y += 12;
  doc.setFont('times', 'bold');
  doc.setFontSize(24);
  doc.setTextColor(...CHARCOAL);
  const titleLines = doc.splitTextToSize(pdfSafeText(project.name || 'Untitled Interior Project'), contentWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 9.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...GRAPHITE);
  const dims =
    project.length && project.width
      ? `${project.length} × ${project.width}${project.height ? ` × ${project.height}` : ''} ${project.unit}`
      : 'Not specified';
  const sourceLabel =
    project.sourceType === 'ai' ? 'AI-Generated Design' : 'Sample Demonstration';
  doc.text(
    pdfSafeText(
      `${project.style}  ·  ${project.roomType}  ·  Target: ${formatPdfINR(project.targetBudgetInr)}  ·  ${sourceLabel}`,
    ),
    margin,
    y,
  );
  y += 6;
  doc.text(
    pdfSafeText(`Dimensions: ${dims}  ·  Generated: ${new Date().toLocaleDateString('en-IN')}`),
    margin,
    y,
  );

  // Embedded Before / After Photos
  y += 10;
  const imgBoxW = (contentWidth - 6) / 2;
  const imgBoxH = 62;
  const [beforeData, afterData] = await Promise.all([
    loadImageAsDataUrl(project.originalImage),
    loadImageAsDataUrl(project.redesignedImage),
  ]);

  if (beforeData) {
    doc.addImage(beforeData.dataUrl, beforeData.format, margin, y, imgBoxW, imgBoxH);
  } else {
    doc.setFillColor(...BEIGE);
    doc.rect(margin, y, imgBoxW, imgBoxH, 'F');
    doc.setFontSize(9);
    doc.setTextColor(...GRAPHITE);
    doc.text('No original image provided', margin + 8, y + imgBoxH / 2);
  }

  if (afterData) {
    doc.addImage(afterData.dataUrl, afterData.format, margin + imgBoxW + 6, y, imgBoxW, imgBoxH);
  } else {
    doc.setFillColor(...BEIGE);
    doc.rect(margin + imgBoxW + 6, y, imgBoxW, imgBoxH, 'F');
    doc.setFontSize(9);
    doc.setTextColor(...GRAPHITE);
    doc.text('Design image unavailable', margin + imgBoxW + 14, y + imgBoxH / 2);
  }

  y += imgBoxH + 5;
  doc.setFontSize(8.5);
  doc.setTextColor(...GRAPHITE);
  doc.text('Original Room Photograph', margin, y);
  doc.text(pdfSafeText(`Redesigned — ${project.style}`), margin + imgBoxW + 6, y);

  // Concept & Analysis
  const concept = project.conceptJson;
  y += 12;
  ensureSpace(24);
  doc.setFont('times', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(...CHARCOAL);
  doc.text(pdfSafeText(concept.conceptTitle || 'Design Concept'), margin, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...GRAPHITE);
  const conceptLines = doc.splitTextToSize(pdfSafeText(concept.designConcept || ''), contentWidth);
  for (const line of conceptLines) {
    ensureSpace(5);
    doc.text(line, margin, y);
    y += 4.8;
  }
  y += 6;

  ensureSpace(16);
  doc.setFont('times', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...CHARCOAL);
  doc.text('Spatial Analysis', margin, y);
  y += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...GRAPHITE);
  const analysisLines = doc.splitTextToSize(pdfSafeText(concept.roomAnalysis || ''), contentWidth);
  for (const line of analysisLines) {
    ensureSpace(5);
    doc.text(line, margin, y);
    y += 4.8;
  }
  y += 8;

  // Color Palette Swatches
  if (concept.colorPalette?.length) {
    ensureSpace(34);
    doc.setFont('times', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...CHARCOAL);
    doc.text('Recommended Colour Palette', margin, y);
    y += 6;
    const swatchCount = Math.min(concept.colorPalette.length, 5);
    const swatchW = (contentWidth - (swatchCount - 1) * 4) / swatchCount;
    concept.colorPalette.slice(0, 5).forEach((swatch, idx) => {
      const sx = margin + idx * (swatchW + 4);
      const [r, g, b] = hexToRgb(swatch.hex);
      doc.setFillColor(r, g, b);
      doc.rect(sx, y, swatchW, 14, 'F');
      doc.setDrawColor(...BEIGE);
      doc.rect(sx, y, swatchW, 14, 'S');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...CHARCOAL);
      doc.text(pdfSafeText(swatch.name.slice(0, 20)), sx, y + 18.5);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...GRAPHITE);
      doc.text(swatch.hex.toUpperCase(), sx, y + 22.5);
    });
  }

  addFooter(pageRef.current);

  // Page 2+: Recommendations, Lighting, Layout & Budget
  doc.addPage();
  paintPageBg();
  pageRef.current += 1;
  y = 20;

  doc.setFont('times', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...CHARCOAL);
  doc.text('Furniture & Material Specifications', margin, y);
  y += 8;

  if (concept.furniture?.length) {
    doc.setFont('times', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...OLIVE);
    doc.text('Recommended Furniture', margin, y);
    y += 6;

    for (const item of concept.furniture) {
      ensureSpace(24);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...CHARCOAL);
      doc.text(pdfSafeText(item.name), margin, y);
      doc.text(formatPdfINR(item.estimatedPriceInr), pageWidth - margin, y, { align: 'right' });
      y += 4.5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...GRAPHITE);
      doc.text(pdfSafeText(`${item.material}  ·  ${item.dimensions}`), margin, y);
      y += 4.2;
      const reasonLines = doc.splitTextToSize(
        pdfSafeText(`${item.reason} Alternative: ${item.affordableAlternative}`),
        contentWidth,
      );
      doc.text(reasonLines, margin, y);
      y += reasonLines.length * 4 + 3;
      doc.setDrawColor(...BEIGE);
      doc.line(margin, y - 1, pageWidth - margin, y - 1);
      y += 3;
    }
  }

  y += 4;
  if (concept.materials?.length) {
    ensureSpace(22);
    doc.setFont('times', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...OLIVE);
    doc.text('Material Palette', margin, y);
    y += 6;

    for (const mat of concept.materials) {
      ensureSpace(20);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...CHARCOAL);
      doc.text(pdfSafeText(`${mat.name} (${mat.category})`), margin, y);
      doc.text(formatPdfINR(mat.estimatedPriceInr), pageWidth - margin, y, { align: 'right' });
      y += 4.2;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...GRAPHITE);
      const matLines = doc.splitTextToSize(
        pdfSafeText(`${mat.application} — ${mat.reason} Budget option: ${mat.affordableAlternative}`),
        contentWidth,
      );
      doc.text(matLines, margin, y);
      y += matLines.length * 4 + 3;
    }
  }

  const addBullets = (heading: string, list: string[] = []) => {
    if (!list.length) return;
    ensureSpace(20);
    y += 4;
    doc.setFont('times', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...CHARCOAL);
    doc.text(heading, margin, y);
    y += 5.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...GRAPHITE);
    for (const entry of list) {
      const wrapped = doc.splitTextToSize(pdfSafeText(`•  ${entry}`), contentWidth);
      ensureSpace(wrapped.length * 4.5 + 2);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 4.5 + 1.5;
    }
  };

  addBullets('Layout Improvements', concept.layoutSuggestions);
  addBullets('Lighting Recommendations', concept.lightingRecommendations);
  addBullets('Space Optimization', concept.spaceOptimization);

  // Budget Breakdown Table
  ensureSpace(48);
  y += 8;
  doc.setFont('times', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...CHARCOAL);
  doc.text('Estimated Budget Breakdown (INR)', margin, y);
  y += 7;

  const summary = calculateBudgetSummary(project.budgetItems, project.targetBudgetInr);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...CHARCOAL);
  doc.setFillColor(...BEIGE);
  doc.rect(margin, y - 4, contentWidth, 7, 'F');
  doc.text('Category', margin + 2, y + 0.5);
  doc.text('Item Description', margin + 36, y + 0.5);
  doc.text('Qty', margin + 122, y + 0.5, { align: 'right' });
  doc.text('Estimate (INR)', pageWidth - margin - 2, y + 0.5, { align: 'right' });
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  for (const row of project.budgetItems) {
    ensureSpace(8);
    doc.setTextColor(...GRAPHITE);
    doc.text(pdfSafeText(row.category), margin + 2, y);
    doc.setTextColor(...CHARCOAL);
    doc.text(pdfSafeText(row.name.slice(0, 42)), margin + 36, y);
    doc.text(String(row.quantity), margin + 122, y, { align: 'right' });
    doc.text(formatPdfINR(getLineItemTotal(row)), pageWidth - margin - 2, y, { align: 'right' });
    y += 5.8;
    doc.setDrawColor(...BEIGE);
    doc.setLineWidth(0.2);
    doc.line(margin, y - 3.5, pageWidth - margin, y - 3.5);
  }

  y += 3;
  ensureSpace(20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...CHARCOAL);
  doc.text('Total Estimated Cost', margin + 2, y);
  doc.text(formatPdfINR(summary.totalEstimated), pageWidth - margin - 2, y, { align: 'right' });
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...GRAPHITE);
  doc.text('Target Budget', margin + 2, y);
  doc.text(formatPdfINR(summary.targetBudget), pageWidth - margin - 2, y, { align: 'right' });
  y += 5.5;
  doc.setTextColor(
    summary.isOverBudget ? 145 : 88,
    summary.isOverBudget ? 52 : 98,
    summary.isOverBudget ? 45 : 74,
  );
  doc.text(summary.isOverBudget ? 'Over Budget By' : 'Remaining Budget', margin + 2, y);
  doc.text(formatPdfINR(Math.abs(summary.remaining)), pageWidth - margin - 2, y, { align: 'right' });

  y += 8;
  doc.setFontSize(7.5);
  doc.setTextColor(...GRAPHITE);
  doc.text(
    'Note: All costs are indicative estimates for planning purposes and may vary by city, material grade, and contractor.',
    margin,
    y,
  );

  addFooter(pageRef.current);

  const safeFile = (project.name || 'SpaceCraft-AI-Report')
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  doc.save(`${safeFile || 'SpaceCraft-AI-Report'}.pdf`);
}
