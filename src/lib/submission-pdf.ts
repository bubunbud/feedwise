import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import type { FormQuestion } from "@/lib/form";
import { orderedSections, questionsInSection } from "@/lib/form";
import { countryLabel } from "@/lib/countries";
import { storageRoot } from "@/lib/storage";

const PAGE_W = 595;
const PAGE_H = 842;
const MARGIN = 36;
const CONTENT_W = PAGE_W - MARGIN * 2;
const NAVY = rgb(0.07, 0.19, 0.42);
const INK = rgb(0.1, 0.12, 0.16);
const MUTED = rgb(0.35, 0.4, 0.48);
const LINE = rgb(0.72, 0.76, 0.82);
const CREAM = rgb(1, 0.96, 0.86);
const CREAM_LINE = rgb(0.86, 0.8, 0.55);

type StoredAnswer = {
  questionId: string;
  answerText: string | null;
  answerNumber: { toNumber?: () => number } | number | null;
  answerBoolean: boolean | null;
  answerDate: Date | null;
  answerJson: unknown;
  isNa: boolean;
  comment: string | null;
};

type StoredAttachment = {
  fileType: string;
  filePath: string;
  mimeType: string;
};

export type SubmissionPdfInput = {
  submissionCode: string;
  submissionDate: Date;
  signatureDate: Date | null;
  respondentName: string;
  respondentOrganization: string | null;
  respondentCity: string | null;
  respondentCountry: string | null;
  respondentPosition: string | null;
  respondentPhone: string | null;
  product: { code: string; name: string; description: string };
  questions: FormQuestion[];
  answers: StoredAnswer[];
  attachments: StoredAttachment[];
};

function pdfSafe(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\u0000-\u00FF]/g, "");
}

export async function buildSubmissionPdf(input: SubmissionPdfInput) {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const doc = new FormSheet(pdf, regular, bold);
  const answers = new Map(input.answers.map((answer) => [answer.questionId, answer]));

  doc.centered(input.product.name, 15, bold, NAVY);
  doc.gap(4);
  doc.centered("Form Perkenalan Produk & Market Feedback", 11, bold, INK);
  doc.gap(3);
  doc.centered("Produsen: PT. Sugih Instrumendo Abadi, Indonesia (brand ABN)", 9, regular, MUTED);
  doc.gap(2);
  doc.centered(`${input.submissionCode}   ·   ${formatSlashDate(input.submissionDate)}`, 9, regular, MUTED);
  doc.gap(10);
  doc.banner(input.product.description);
  doc.gap(12);

  const sections = orderedSections(input.questions).filter((section) => section !== "Tanda tangan");
  sections.forEach((section, index) => {
    const questions = questionsInSection(input.questions, section);
    doc.beginSection(`${index + 1}. ${section}`, questions[0], questions[0] ? answers.get(questions[0].questionId) : undefined);
    if (section === "Data Anda") {
      doc.identityGrid(input);
      doc.gap(6);
    }
    if (questions.length && questions.every((question) => question.type === "rating")) {
      doc.paragraph("Beri nilai dari 1 (buruk) sampai 5 (sangat baik). Centang N/A jika Anda tidak dapat menilainya.", 8.5, MUTED);
      doc.gap(4);
      doc.ratingTable(questions, answers);
    } else {
      doc.questionBlocks(questions, answers);
    }
    doc.gap(10);
  });

  const signatureSlot = doc.signatureTable(input);
  await doc.placeSignatures(input, signatureSlot);
  doc.stampPages(input.product.code);
  return pdf.save();
}

class FormSheet {
  private page: PDFPage;
  private top = PAGE_H - MARGIN;

  constructor(
    private pdf: PDFDocument,
    private regular: PDFFont,
    private bold: PDFFont,
  ) {
    this.page = pdf.addPage([PAGE_W, PAGE_H]);
  }

  gap(amount: number) {
    this.top -= amount;
  }

  centered(text: string, size: number, font: PDFFont, color: ReturnType<typeof rgb>) {
    for (const line of wrap(pdfText(text), font, size, CONTENT_W)) {
      this.ensure(size + 3);
      const width = font.widthOfTextAtSize(line, size);
      this.page.drawText(line, { x: (PAGE_W - width) / 2, y: this.top - size, size, font, color });
      this.top -= size + 3;
    }
  }

  paragraph(text: string, size: number, color: ReturnType<typeof rgb>, width = CONTENT_W) {
    for (const line of wrap(pdfText(text), this.regular, size, width)) {
      this.ensure(size + 3);
      this.page.drawText(line, { x: MARGIN, y: this.top - size, size, font: this.regular, color });
      this.top -= size + 3;
    }
  }

  beginSection(title: string, first: FormQuestion | undefined, answer: StoredAnswer | undefined) {
    const follow = first?.type === "rating" ? 96 : first ? Math.min(this.questionHeight(first, answer), 140) : 36;
    this.keepTogether(28 + follow);
    this.sectionTitle(title);
  }

  sectionTitle(title: string) {
    this.ensure(22);
    this.page.drawText(pdfText(title), { x: MARGIN, y: this.top - 13, size: 12, font: this.bold, color: NAVY });
    this.top -= 16;
    this.page.drawLine({
      start: { x: MARGIN, y: this.top },
      end: { x: PAGE_W - MARGIN, y: this.top },
      thickness: 0.8,
      color: NAVY,
    });
    this.top -= 8;
  }

  banner(text: string) {
    const lines = wrap(pdfText(text), this.regular, 9, CONTENT_W - 16);
    const height = lines.length * 12 + 12;
    this.ensure(height);
    this.page.drawRectangle({
      x: MARGIN,
      y: this.top - height,
      width: CONTENT_W,
      height,
      color: CREAM,
      borderColor: CREAM_LINE,
      borderWidth: 0.6,
    });
    let cursor = this.top - 8;
    for (const line of lines) {
      this.page.drawText(line, { x: MARGIN + 8, y: cursor - 9, size: 9, font: this.regular, color: INK });
      cursor -= 12;
    }
    this.top -= height;
  }

  identityGrid(input: SubmissionPdfInput) {
    const rows = [
      ["RS / Faskes / Organisasi", input.respondentOrganization ?? "", "Negara", pdfSafe(countryLabel(input.respondentCountry))],
      ["Kota", input.respondentCity ?? "", "Contact person", input.respondentName || ""],
      ["Jabatan / departemen", input.respondentPosition ?? "", "Telepon / email", input.respondentPhone ?? ""],
      ["Tanggal", formatSlashDate(input.submissionDate), "", ""],
    ];
    const widths = [CONTENT_W * 0.24, CONTENT_W * 0.3, CONTENT_W * 0.2, CONTENT_W * 0.26];
    for (const row of rows) this.cells(row.map((text, index) => ({ text, bold: index % 2 === 0, width: widths[index] })), 22);
  }

  questionBlocks(questions: FormQuestion[], answers: Map<string, StoredAnswer>) {
    for (let index = 0; index < questions.length; index += 1) {
      const question = questions[index];
      const next = questions[index + 1];
      if ((question.type === "text_area" || question.type === "text_field") && next && next.type === question.type) {
        this.pairedText(question, next, answers);
        index += 1;
        continue;
      }
      this.questionBlock(question, answers.get(question.questionId));
      this.gap(5);
    }
  }

  ratingTable(questions: FormQuestion[], answers: Map<string, StoredAnswer>) {
    const showNa = questions.some((question) => question.ratingHasNa);
    const showComment = questions.some((question) => question.ratingHasComment);
    const colW = 22;
    const scoreCount = showNa ? 6 : 5;
    const commentW = showComment ? 124 : 0;
    const scoresW = scoreCount * colW;
    const labelW = CONTENT_W - scoresW - commentW;
    const headers = ["1", "2", "3", "4", "5", ...(showNa ? ["N/A"] : [])];
    this.ratingHeader(labelW, headers, colW, commentW);
    for (const question of questions) {
      const answer = answers.get(question.questionId);
      const value = ratingValue(answer);
      const note = [question.description, question.note].filter(Boolean).join(" — ");
      const titleLines = wrap(pdfText(question.text), this.bold, 8.5, labelW - 12);
      const noteLines = note ? wrap(pdfText(note), this.regular, 7.5, labelW - 12) : [];
      const comment = answer?.comment ?? "";
      const commentLines = showComment ? wrap(pdfText(comment), this.regular, 7.5, commentW - 10) : [];
      const textBlock = titleLines.length * 11 + noteLines.length * 9;
      const commentBlock = commentLines.length * 9;
      const height = Math.max(28, textBlock + 12, commentBlock + 12);
      if (this.top - height < 48) {
        this.addPage();
        this.ratingHeader(labelW, headers, colW, commentW);
      }
      this.outlineRow(height);
      this.columnLine(MARGIN + labelW, height);
      if (commentW) this.columnLine(MARGIN + labelW + scoresW, height);
      let textTop = this.top - (height - textBlock) / 2;
      for (const line of titleLines) {
        this.page.drawText(line, { x: MARGIN + 6, y: textTop - 8.5, size: 8.5, font: this.bold, color: INK });
        textTop -= 11;
      }
      for (const line of noteLines) {
        this.page.drawText(line, { x: MARGIN + 6, y: textTop - 7.5, size: 7.5, font: this.regular, color: MUTED });
        textTop -= 9;
      }
      headers.forEach((header, index) => {
        const checked = header === "N/A" ? Boolean(answer?.isNa) : value === Number(header);
        const x = MARGIN + labelW + index * colW + (colW - 9) / 2;
        this.mark(x, this.top - height / 2, checked);
      });
      if (showComment) {
        let commentTop = this.top - (height - commentBlock) / 2;
        for (const line of commentLines) {
          this.page.drawText(line, {
            x: MARGIN + labelW + scoresW + 5,
            y: commentTop - 7.5,
            size: 7.5,
            font: this.regular,
            color: INK,
          });
          commentTop -= 9;
        }
      }
      this.top -= height;
    }
  }

  signatureTable(input: SubmissionPdfInput) {
    this.ensure(96);
    const widths = [CONTENT_W * 0.46, CONTENT_W * 0.24, CONTENT_W * 0.3];
    const labels = ["Nama dan tanda tangan", "Tanggal", "Cap resmi (opsional)"];
    const header = 16;
    this.ensure(header);
    this.outlineRow(header);
    let headerX = MARGIN;
    labels.forEach((label, index) => {
      if (index > 0) this.columnLine(headerX, header);
      this.drawCentered(pdfText(label), headerX, widths[index], this.top - 11, 8, this.bold, MUTED);
      headerX += widths[index];
    });
    this.top -= header;
    const height = 78;
    this.ensure(height);
    this.outlineRow(height);
    let x = MARGIN;
    widths.forEach((width, index) => {
      if (index > 0) this.columnLine(x, height);
      x += width;
    });
    const nameLines = wrap(pdfText(input.respondentName || ""), this.regular, 8, widths[0] - 8).slice(0, 2);
    const valueY = this.top - height + 10;
    nameLines.forEach((line, index) => {
      this.drawCentered(line, MARGIN, widths[0], valueY + (nameLines.length - 1 - index) * 10, 8, this.regular, INK);
    });
    this.drawCentered(pdfText(formatSlashDate(input.signatureDate)), MARGIN + widths[0], widths[1], valueY, 8, this.regular, INK);
    this.top -= height;
    return { widths, top: this.top + height };
  }

  async placeSignatures(input: SubmissionPdfInput, slot: { widths: number[]; top: number }) {
    const signature = input.attachments.find((file) => file.fileType === "signature");
    const stamp = input.attachments.find((file) => file.fileType === "stamp");
    const signImage = signature ? await this.embed(signature) : null;
    const stampImage = stamp ? await this.embed(stamp) : null;
    if (signImage) this.fitImage(signImage, MARGIN + 4, slot.top - 54, slot.widths[0] - 8, 40, "center");
    if (stampImage) this.fitImage(stampImage, MARGIN + slot.widths[0] + slot.widths[1] + 4, slot.top - 70, slot.widths[2] - 8, 62, "center");
  }

  stampPages(code: string) {
    const pages = this.pdf.getPages();
    pages.forEach((page, index) => {
      const label = pdfText(`PT. Sugih Instrumendo Abadi   ·   ${code}   ·   ${index + 1}/${pages.length}`);
      const width = this.regular.widthOfTextAtSize(label, 8);
      page.drawText(label, { x: (PAGE_W - width) / 2, y: 22, size: 8, font: this.regular, color: MUTED });
    });
  }

  private ratingHeader(labelW: number, headers: string[], colW: number, commentW: number) {
    const height = 20;
    this.ensure(height);
    this.page.drawRectangle({
      x: MARGIN,
      y: this.top - height,
      width: CONTENT_W,
      height,
      color: rgb(0.94, 0.96, 0.98),
      borderColor: LINE,
      borderWidth: 0.4,
    });
    this.columnLine(MARGIN + labelW, height);
    if (commentW) this.columnLine(MARGIN + labelW + headers.length * colW, height);
    this.page.drawText("Yang Anda lihat atau coba", { x: MARGIN + 6, y: this.top - 13, size: 8, font: this.bold, color: NAVY });
    headers.forEach((header, index) => {
      const x = MARGIN + labelW + index * colW;
      const width = this.bold.widthOfTextAtSize(header, 8);
      this.page.drawText(header, { x: x + (colW - width) / 2, y: this.top - 13, size: 8, font: this.bold, color: NAVY });
    });
    if (commentW) {
      this.page.drawText("Catatan", {
        x: MARGIN + labelW + headers.length * colW + 5,
        y: this.top - 13,
        size: 8,
        font: this.bold,
        color: NAVY,
      });
    }
    this.top -= height;
  }

  private questionBlock(question: FormQuestion, answer: StoredAnswer | undefined) {
    const hint = questionHint(question);
    this.keepTogether(this.questionHeight(question, answer));
    if (question.type === "checkbox") {
      this.choiceLine(pdfText(question.text), Boolean(answer?.answerBoolean), CONTENT_W, this.regular, 9);
      if (hint) this.paragraph(hint, 8, MUTED);
      return;
    }
    this.paragraph(question.text, 9, INK);
    if (hint) {
      this.paragraph(hint, 8, MUTED);
    }
    this.gap(3);
    if (question.type === "single_choice" || question.type === "multiple_choice") {
      this.options(question, answer);
      return;
    }
    const value =
      question.type === "date"
        ? answer?.answerDate
          ? formatSlashDate(answer.answerDate)
          : ""
        : (answer?.answerText ?? "");
    this.answerBox(value, question.type === "text_area" ? 42 : 18, CONTENT_W);
  }

  private pairedText(left: FormQuestion, right: FormQuestion, answers: Map<string, StoredAnswer>) {
    const gap = 8;
    const width = (CONTENT_W - gap) / 2;
    const leftValue = answers.get(left.questionId)?.answerText ?? "";
    const rightValue = answers.get(right.questionId)?.answerText ?? "";
    const leftLines = wrap(pdfText(leftValue), this.regular, 8, width - 8);
    const rightLines = wrap(pdfText(rightValue), this.regular, 8, width - 8);
    const body = Math.max(left.type === "text_area" ? 48 : 20, leftLines.length * 10 + 8, rightLines.length * 10 + 8);
    const height = 16 + body;
    this.ensure(height);
    this.labeledBox(left.text, leftValue, MARGIN, width, body);
    this.labeledBox(right.text, rightValue, MARGIN + width + gap, width, body);
    this.top -= height;
  }

  private labeledBox(label: string, value: string, x: number, width: number, body: number) {
    this.page.drawText(pdfText(label), { x, y: this.top - 10, size: 8, font: this.bold, color: INK });
    this.page.drawRectangle({
      x,
      y: this.top - 16 - body,
      width,
      height: body,
      borderColor: LINE,
      borderWidth: 0.5,
    });
    let cursor = this.top - 16 - 4;
    for (const line of wrap(pdfText(value), this.regular, 8, width - 8)) {
      if (cursor - 8 < this.top - 16 - body) break;
      this.page.drawText(line, { x: x + 4, y: cursor - 8, size: 8, font: this.regular, color: INK });
      cursor -= 10;
    }
  }

  private options(question: FormQuestion, answer: StoredAnswer | undefined) {
    const layout = this.choiceLayout(question, answer);
    if (layout.mode === "stack") {
      layout.labels.forEach((label, index) => {
        this.choiceLine(label, layout.selected.has(question.options[index].optionValue), CONTENT_W, this.regular, 9);
      });
      return;
    }
    for (let index = 0; index < layout.labels.length; index += 1) {
      const column = index % layout.columns;
      if (column === 0) this.ensure(layout.rowH);
      const x = MARGIN + column * layout.colW;
      const center = this.top - layout.rowH / 2;
      this.mark(x, center, layout.selected.has(question.options[index].optionValue));
      this.page.drawText(layout.labels[index], {
        x: x + 14,
        y: center - 3,
        size: 8.5,
        font: this.regular,
        color: INK,
      });
      if (column === layout.columns - 1 || index === layout.labels.length - 1) this.top -= layout.rowH;
    }
  }

  private choiceLayout(question: FormQuestion, answer: StoredAnswer | undefined) {
    const { selected, other } = choiceState(question, answer);
    const labels = question.options.map((option) => {
      const extra = option.hasTextInput && selected.has(option.optionValue) && other ? `: ${other}` : "";
      return pdfText(`${option.optionText}${extra}`);
    });
    const textSize = 8.5;
    const widest = Math.max(0, ...labels.map((label) => this.regular.widthOfTextAtSize(label, textSize)));
    const stacked = labels.some((label) => label.length > 42) || widest > CONTENT_W * 0.42;
    if (stacked) return { mode: "stack" as const, labels, selected, columns: 1, colW: CONTENT_W, rowH: 16 };
    let columns = Math.max(1, Math.min(labels.length, Math.floor((CONTENT_W + 8) / (widest + 22))));
    while (columns > 2 && labels.length % columns === 1) columns -= 1;
    return { mode: "grid" as const, labels, selected, columns, colW: CONTENT_W / columns, rowH: 16 };
  }

  private choiceLine(label: string, checked: boolean, width: number, font: PDFFont, size: number) {
    const lines = wrap(label, font, size, width - 18);
    const height = Math.max(16, lines.length * 12 + 4);
    this.ensure(height);
    const baseline = this.top - 4 - size;
    this.mark(MARGIN, baseline + size * 0.35, checked);
    let cursor = this.top - 4;
    for (const line of lines) {
      this.page.drawText(line, { x: MARGIN + 14, y: cursor - size, size, font, color: INK });
      cursor -= 12;
    }
    this.top -= height;
  }

  private questionHeight(question: FormQuestion, answer: StoredAnswer | undefined) {
    const hint = questionHint(question);
    if (question.type === "checkbox") return 20 + (hint ? 12 : 0);
    let height = wrap(pdfText(question.text), this.regular, 9, CONTENT_W).length * 12 + 6;
    if (hint) height += wrap(pdfText(hint), this.regular, 8, CONTENT_W).length * 11;
    if (question.type === "single_choice" || question.type === "multiple_choice") {
      const layout = this.choiceLayout(question, answer);
      if (layout.mode === "stack") {
        height += layout.labels.reduce((sum, label) => {
          const lines = wrap(label, this.regular, 9, CONTENT_W - 18).length;
          return sum + Math.max(16, lines * 12 + 4);
        }, 0);
      } else {
        height += Math.ceil(layout.labels.length / layout.columns) * layout.rowH;
      }
      return height + 4;
    }
    return height + (question.type === "text_area" ? 46 : 22);
  }

  private keepTogether(height: number) {
    if (height <= PAGE_H - MARGIN - 80 && this.top - height < 64) this.addPage();
  }

  private answerBox(value: string, height: number, width: number) {
    const lines = wrap(pdfText(value), this.regular, 9, width - 8);
    const boxHeight = Math.max(height, lines.length * 11 + 8);
    this.ensure(boxHeight);
    this.page.drawRectangle({
      x: MARGIN,
      y: this.top - boxHeight,
      width,
      height: boxHeight,
      borderColor: LINE,
      borderWidth: 0.5,
    });
    let cursor = this.top - 4;
    for (const line of lines) {
      this.page.drawText(line, { x: MARGIN + 4, y: cursor - 9, size: 9, font: this.regular, color: INK });
      cursor -= 11;
    }
    this.top -= boxHeight;
  }

  private cells(cells: { text: string; bold: boolean; width: number }[], height: number) {
    this.ensure(height);
    this.outlineRow(height);
    let x = MARGIN;
    cells.forEach((cell, index) => {
      if (index > 0) {
        this.page.drawLine({
          start: { x, y: this.top },
          end: { x, y: this.top - height },
          thickness: 0.4,
          color: LINE,
        });
      }
      const font = cell.bold ? this.bold : this.regular;
      const line = wrap(pdfText(cell.text), font, 8, cell.width - 8)[0] ?? "";
      this.page.drawText(line, { x: x + 4, y: this.top - 14, size: 8, font, color: cell.bold ? MUTED : INK });
      x += cell.width;
    });
    this.top -= height;
  }

  private outlineRow(height: number) {
    this.page.drawRectangle({
      x: MARGIN,
      y: this.top - height,
      width: CONTENT_W,
      height,
      borderColor: LINE,
      borderWidth: 0.5,
    });
  }

  private columnLine(x: number, height: number) {
    this.page.drawLine({
      start: { x, y: this.top },
      end: { x, y: this.top - height },
      thickness: 0.4,
      color: LINE,
    });
  }

  private mark(x: number, centerY: number, checked: boolean) {
    const size = 9;
    const bottom = centerY - size / 2;
    this.page.drawRectangle({
      x,
      y: bottom,
      width: size,
      height: size,
      borderColor: NAVY,
      borderWidth: 0.8,
    });
    if (!checked) return;
    const inset = 2.1;
    this.page.drawLine({
      start: { x: x + inset, y: bottom + inset },
      end: { x: x + size - inset, y: bottom + size - inset },
      thickness: 1.15,
      color: NAVY,
    });
    this.page.drawLine({
      start: { x: x + inset, y: bottom + size - inset },
      end: { x: x + size - inset, y: bottom + inset },
      thickness: 1.15,
      color: NAVY,
    });
  }

  private async embed(file: StoredAttachment): Promise<PDFImage | null> {
    try {
      const root = path.resolve(storageRoot);
      const target = path.resolve(root, file.filePath);
      if (!target.startsWith(root)) return null;
      const bytes = await readFile(target);
      if (file.mimeType === "image/png") return this.pdf.embedPng(bytes);
      if (file.mimeType === "image/jpeg") return this.pdf.embedJpg(bytes);
      return null;
    } catch {
      return null;
    }
  }

  private drawCentered(text: string, columnX: number, columnW: number, y: number, size: number, font: PDFFont, color: ReturnType<typeof rgb>) {
    const width = font.widthOfTextAtSize(text, size);
    const x = width >= columnW - 8 ? columnX + 4 : columnX + (columnW - width) / 2;
    this.page.drawText(text, { x, y, size, font, color });
  }

  private fitImage(image: PDFImage, x: number, bottom: number, maxW: number, maxH: number, align: "left" | "center" = "left") {
    const scale = Math.min(maxW / image.width, maxH / image.height, 1);
    const width = image.width * scale;
    this.page.drawImage(image, {
      x: align === "center" ? x + (maxW - width) / 2 : x,
      y: bottom,
      width,
      height: image.height * scale,
    });
  }

  private ensure(height: number) {
    if (this.top - height < 64) this.addPage();
  }

  private addPage() {
    this.page = this.pdf.addPage([PAGE_W, PAGE_H]);
    this.top = PAGE_H - MARGIN;
  }
}

function questionHint(question: FormQuestion) {
  const parts = [question.description, question.note].filter(Boolean);
  if (question.choiceMaxSelect && !parts.some((part) => part?.includes(String(question.choiceMaxSelect)))) {
    parts.push(`Maksimal ${question.choiceMaxSelect} pilihan`);
  }
  return parts.join(" ");
}

function choiceState(question: FormQuestion, answer: StoredAnswer | undefined) {
  const selected = new Set<string>();
  let other = "";
  if (!answer) return { selected, other };
  if (question.type === "single_choice" && answer.answerText) {
    selected.add(answer.answerText);
    other = answer.comment ?? "";
  }
  if (question.type === "multiple_choice") {
    const json = answer.answerJson as { values?: string[]; other?: string | null } | null;
    for (const value of json?.values ?? []) selected.add(value);
    other = json?.other ?? "";
  }
  return { selected, other };
}

function ratingValue(answer: StoredAnswer | undefined) {
  if (!answer || answer.isNa || answer.answerNumber == null) return null;
  const value = typeof answer.answerNumber === "number" ? answer.answerNumber : answer.answerNumber.toNumber?.();
  return value == null ? null : value;
}

function formatSlashDate(value: Date | null) {
  if (!value) return "";
  const date = new Date(value);
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${day} / ${month} / ${date.getUTCFullYear()}`;
}

function pdfText(value: string) {
  return value
    .replace(/\u2013|\u2014/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ")
    .replace(/[^\n\r\t\x20-\xFF]/g, "");
}

function wrap(value: string, font: PDFFont, size: number, width: number) {
  const words = value.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > width && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}
