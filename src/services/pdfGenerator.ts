/**
 * Minimal pure-TypeScript PDF 1.4 generator for KANO LIBRARY academic demonstration.
 * Produces real, valid multi-page PDF documents stored in IndexedDB so every seeded
 * digital resource opens cleanly in the built-in PDF.js canvas reader.
 */

function escapePdfText(input: string): string {
  // Normalize non-ASCII to readable ASCII fallback for Helvetica Type1 encoding
  const ascii = input
    .normalize('NFKD')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
  return ascii;
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (!word) continue;
    if ((current + ' ' + word).trim().length <= maxChars) {
      current = (current + ' ' + word).trim();
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export interface DemoPdfOptions {
  title: string;
  author: string;
  publisher: string;
  year: number;
  ddc: string;
  isbn: string;
  abstract: string;
  subjects: string[];
  language: string;
}

export function generateDemoPdfBlob(opts: DemoPdfOptions): { blob: Blob; pageCount: number } {
  const pagesContent: string[] = [];

  // Page 1: Title & Bibliographic Metadata Page
  const p1Lines: string[] = [];
  p1Lines.push('0.973 0.945 0.863 rg 0 0 595 842 re f'); // Warm Cream background
  p1Lines.push('0.400 0.545 0.290 rg 54 760 487 4 re f'); // Olive Green rule
  p1Lines.push('0.353 0.275 0.212 rg'); // Earth Brown ink

  p1Lines.push('BT /F2 11 Tf 54 780 Td (KANO LIBRARY - DIGITAL REPOSITORY EDITION) Tj ET');

  const titleLines = wrapText(opts.title, 34);
  let y = 700;
  for (const line of titleLines) {
    p1Lines.push(`BT /F2 22 Tf 54 ${y} Td (${escapePdfText(line)}) Tj ET`);
    y -= 28;
  }

  y -= 10;
  p1Lines.push(`BT /F1 13 Tf 54 ${y} Td (${escapePdfText(opts.author)}) Tj ET`);
  y -= 26;
  p1Lines.push(`0.875 0.831 0.722 rg 54 ${y} 487 1 re f`);
  p1Lines.push('0.353 0.275 0.212 rg');
  y -= 28;

  const metaPairs = [
    `Publisher: ${opts.publisher} (${opts.year})`,
    `Classification (DDC): ${opts.ddc}`,
    `ISBN / Identifier: ${opts.isbn}`,
    `Language: ${opts.language}`,
    `Subjects: ${opts.subjects.join(' ; ')}`,
  ];
  for (const m of metaPairs) {
    for (const ml of wrapText(m, 72)) {
      p1Lines.push(`BT /F1 10.5 Tf 54 ${y} Td (${escapePdfText(ml)}) Tj ET`);
      y -= 16;
    }
  }

  y -= 18;
  p1Lines.push('0.400 0.545 0.290 rg');
  p1Lines.push(`BT /F2 12 Tf 54 ${y} Td (ABSTRACT & CURATORIAL NOTE) Tj ET`);
  p1Lines.push('0.353 0.275 0.212 rg');
  y -= 20;

  for (const line of wrapText(opts.abstract, 76)) {
    if (y < 100) break;
    p1Lines.push(`BT /F1 11 Tf 54 ${y} Td (${escapePdfText(line)}) Tj ET`);
    y -= 17;
  }

  p1Lines.push('BT /F1 9 Tf 54 48 Td (Kano Library Academic Demonstration Document  |  Page 1 of 3) Tj ET');
  pagesContent.push(p1Lines.join('\n'));

  // Page 2: Chapter 1 - Foundational Framework
  const p2Lines: string[] = [];
  p2Lines.push('0.988 0.976 0.941 rg 0 0 595 842 re f');
  p2Lines.push('0.353 0.275 0.212 rg');
  p2Lines.push(`BT /F1 9 Tf 54 795 Td (${escapePdfText(opts.title.slice(0, 68))}) Tj ET`);
  p2Lines.push('0.875 0.831 0.722 rg 54 785 487 1 re f');
  p2Lines.push('0.400 0.545 0.290 rg');
  p2Lines.push('BT /F2 16 Tf 54 748 Td (Chapter 1: Conceptual Foundations & Context) Tj ET');
  p2Lines.push('0.353 0.275 0.212 rg');

  const bodyP2 = [
    `This scholarly digital edition of "${opts.title}" by ${opts.author} is cataloged under Dewey Decimal Classification ${opts.ddc} within the Kano Library institutional repository. Organized access to structured knowledge enables students, researchers, and educators to trace primary literature and interdisciplinary discourse systematically.`,
    `In contemporary academic libraries, bibliographic control bridges physical holdings and digital discovery. By combining standardized authority records, subject headings (${opts.subjects.join(', ')}), and persistent digital preservation, readers gain reliable context for citation and further inquiry.`,
    `Readers engaging with this chapter are encouraged to examine how primary methods evolve across editions and institutional traditions. Particular attention is given to transparent methodology, verifiable sources, and equitable knowledge stewardship across Indonesian and international scholarship.`,
    `Key Study Questions:`,
    `1. How do the core concepts in ${opts.subjects[0] || 'this discipline'} shape contemporary research practices?`,
    `2. Which bibliographic frameworks ensure long-term discoverability of scholarly resources?`,
    `3. How can open academic repositories strengthen collaborative learning communities?`,
  ];

  let y2 = 712;
  for (const para of bodyP2) {
    for (const line of wrapText(para, 76)) {
      if (y2 < 84) break;
      p2Lines.push(`BT /F1 11 Tf 54 ${y2} Td (${escapePdfText(line)}) Tj ET`);
      y2 -= 17;
    }
    y2 -= 10;
  }
  p2Lines.push('BT /F1 9 Tf 54 48 Td (Kano Library Digital Collection  |  Page 2 of 3) Tj ET');
  pagesContent.push(p2Lines.join('\n'));

  // Page 3: Chapter 2 - Analytical Synthesis & References
  const p3Lines: string[] = [];
  p3Lines.push('0.988 0.976 0.941 rg 0 0 595 842 re f');
  p3Lines.push('0.353 0.275 0.212 rg');
  p3Lines.push(`BT /F1 9 Tf 54 795 Td (${escapePdfText(opts.title.slice(0, 68))}) Tj ET`);
  p3Lines.push('0.875 0.831 0.722 rg 54 785 487 1 re f');
  p3Lines.push('0.400 0.545 0.290 rg');
  p3Lines.push('BT /F2 16 Tf 54 748 Td (Chapter 2: Synthesis, Citation & Further Reading) Tj ET');
  p3Lines.push('0.353 0.275 0.212 rg');

  const bodyP3 = [
    `Building upon the foundations introduced earlier, this section synthesizes practical applications and critical perspectives drawn from ${opts.publisher} (${opts.year}). Across academic environments, sustainable information literacy depends on clear provenance, verified authorship, and curated metadata.`,
    `Recommended Citation (APA Style):`,
    `${opts.author} (${opts.year}). ${opts.title}. ${opts.publisher}. ISBN ${opts.isbn}. Retrieved from Kano Library Digital Collection (DDC ${opts.ddc}).`,
    `Institutional Archival Statement:`,
    `This file is generated locally inside the Kano Library browser-based IndexedDB repository to demonstrate full digital collection management, access permission enforcement, and online PDF reading workflows without external cloud dependencies.`,
  ];

  let y3 = 712;
  for (const para of bodyP3) {
    for (const line of wrapText(para, 76)) {
      if (y3 < 84) break;
      p3Lines.push(`BT /F1 11 Tf 54 ${y3} Td (${escapePdfText(line)}) Tj ET`);
      y3 -= 17;
    }
    y3 -= 12;
  }
  p3Lines.push('BT /F1 9 Tf 54 48 Td (Kano Library Digital Collection  |  Page 3 of 3) Tj ET');
  pagesContent.push(p3Lines.join('\n'));

  // Assemble PDF objects
  const objects: string[] = [];
  // 1: Catalog
  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj');
  // 2: Pages (kids are 5, 7, 9)
  const pageObjIds = pagesContent.map((_, i) => 5 + i * 2);
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pagesContent.length} >>\nendobj`
  );
  // 3: Font Helvetica
  objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj');
  // 4: Font Helvetica-Bold
  objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj');

  pagesContent.forEach((stream, idx) => {
    const pageId = 5 + idx * 2;
    const contentId = pageId + 1;
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj`
    );
    objects.push(
      `${contentId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj`
    );
  });

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj + '\n';
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const bytes = new TextEncoder().encode(pdf);
  return {
    blob: new Blob([bytes], { type: 'application/pdf' }),
    pageCount: pagesContent.length,
  };
}
