import ExcelJS from "exceljs";
import { auth } from "@/auth";
import { can } from "@/lib/access";
import { answerLabel, loadSubmissions } from "@/lib/report";
import { interestFilters, salesTrackerRows } from "@/lib/sales-tracker";
import { countryLabel } from "@/lib/countries";
import { formatDate, statusLabel } from "@/lib/labels";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user || !(await can(session.user.role, "reports.read"))) {
    return new Response("Tidak diizinkan", { status: 401 });
  }
  const url = new URL(request.url);
  const status = url.searchParams.get("status") ?? undefined;
  const submissions = await loadSubmissions({
    productId: url.searchParams.get("produk") ?? undefined,
    from: url.searchParams.get("dari") ?? undefined,
    to: url.searchParams.get("sampai") ?? undefined,
    status,
    userId: (await can(session.user.role, "submissions.read.all")) ? undefined : session.user.id,
  });
  const rows = status ? submissions : submissions.filter((item) => item.status !== "draft");
  if (url.searchParams.get("jenis") === "tindak-lanjut") {
    return trackerWorkbook(rows, url.searchParams.get("minat") ?? "");
  }

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Jawaban");
  sheet.addRow(["Kode", "Produk", "Status", "Metode", "Tanggal", "Organisasi", "Kota", "Negara", "Contact", "Jabatan", "Telepon", "Bagian", "Pertanyaan", "Jawaban", "Catatan"]);
  for (const submission of rows) {
    for (const answer of submission.answers) {
      sheet.addRow([
        submission.submissionCode,
        submission.product.code,
        statusLabel[submission.status],
        submission.submissionMethod,
        formatDate(submission.submissionDate),
        submission.respondentOrganization,
        submission.respondentCity,
        countryLabel(submission.respondentCountry),
        submission.respondentName,
        submission.respondentPosition,
        submission.respondentPhone,
        answer.question.section,
        answer.question.questionText,
        answerLabel(answer.question, answer),
        answer.comment,
      ]);
    }
  }
  sheet.getRow(1).font = { bold: true };
  const buffer = await workbook.xlsx.writeBuffer();
  return new Response(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": "attachment; filename=feedwise-jawaban.xlsx",
    },
  });
}

async function trackerWorkbook(submissions: Parameters<typeof salesTrackerRows>[0], interest: string) {
  const minat = interestFilters.some((item) => item.value === interest) ? interest : "";
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Tindak lanjut");
  sheet.addRow(["Kode", "Produk", "Faskes", "Kota", "Contact", "Jabatan", "Peran", "Status minat", "Catatan minat", "Syarat sebelum beli", "Est. unit", "Model"]);
  for (const row of salesTrackerRows(submissions, minat)) {
    sheet.addRow([
      row.code,
      row.product,
      row.organization,
      row.city,
      row.contact,
      row.position,
      row.roles.join(", "),
      row.interestLabel,
      row.interestHint,
      row.requirements.join(", "),
      row.units,
      row.models.join(", "),
    ]);
  }
  sheet.getRow(1).font = { bold: true };
  const buffer = await workbook.xlsx.writeBuffer();
  return new Response(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": "attachment; filename=feedwise-tindak-lanjut.xlsx",
    },
  });
}
