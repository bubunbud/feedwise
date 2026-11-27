import { PrismaClient, QuestionType } from "@prisma/client";
import bcrypt from "bcryptjs";
import { defaultPermissions, roles } from "../src/lib/rbac";

const prisma = new PrismaClient();

type OptionSeed = { text: string; value: string; other?: boolean };
type QuestionSeed = {
  code: string;
  section: string;
  questionText: string;
  description?: string;
  note?: string;
  type: QuestionType;
  isRequired?: boolean;
  orderHint: number;
  rating?: boolean;
  max?: number;
  fallback?: string;
  options?: OptionSeed[];
  textOverride?: string;
  noteOverride?: string;
};

const questions: QuestionSeed[] = [
  {
    code: "Q-SEE-VIA",
    section: "Data Anda",
    questionText: "Melihat produk melalui",
    type: "multiple_choice",
    orderHint: 10,
    options: [
      ["Demo di fasilitas kami", "demo"],
      ["Event / pameran", "event"],
      ["Hanya brosur / flyer", "brosur"],
      ["Mencoba unit (hands-on)", "hands_on"],
    ].map(([text, value]) => ({ text, value })),
  },
  {
    code: "Q-MODEL",
    section: "Data Anda",
    questionText: "Model yang dilihat",
    type: "multiple_choice",
    orderHint: 20,
    options: [
      ["Desk", "desk"],
      ["Wall", "wall"],
      ["Mobile (trolley)", "mobile"],
      ["Belum melihat langsung", "belum"],
    ].map(([text, value]) => ({ text, value })),
  },
  {
    code: "Q-ROLE",
    section: "Data Anda",
    questionText: "Peran Anda dalam pembelian",
    type: "multiple_choice",
    orderHint: 30,
    options: [
      ["Pengambil keputusan akhir", "keputusan"],
      ["Merekomendasikan / memengaruhi", "rekomendasi"],
      ["Procurement", "procurement"],
      ["Hanya user", "user"],
    ].map(([text, value]) => ({ text, value })),
  },
  rating("Q-ACCURACY", "Keyakinan terhadap hasil pengukuran", "Hanya kesan Anda; bukan uji klinis", 40),
  {
    ...rating("Q-SPEED", "Kecepatan pengukuran", "Centang N/A jika Anda tidak sempat mencobanya.", 50),
    noteOverride:
      "ABN PRO-50 menggunakan metode pengukuran ascending, yang mungkin terasa lambat di awal, namun sebenarnya selesai lebih cepat dari sphygmomanometer tipe descending yang sejenis.",
  },
  rating("Q-DISPLAY", "Display dan keterbacaan", "Kejelasan dari jarak jauh", 60),
  rating("Q-CUFF-FIT", "Ukuran cuff dan penggantian cuff", "Kesesuaian ukuran dan kemudahan mengganti", 70),
  rating("Q-BUILD", "Build quality dan mounting", "Desk / wall / trolley, sesuai yang diperlihatkan", 80),
  rating("Q-POWER", "Baterai dan daya", "Hanya jika Anda dapat menilainya", 90),
  rating("Q-EMR", "Aplikasi dan konektivitas ke EMR", "Hanya jika Anda mencobanya", 100),
  rating("Q-EASE", "Kemudahan penggunaan", "Tombol, menu, memory, dan alur pemakaian", 110),
  {
    code: "Q-CURRENT",
    section: "Kebutuhan Anda",
    questionText: "Perangkat sejenis yang Anda gunakan saat ini (brand / model)",
    textOverride: "BP monitor yang Anda gunakan saat ini (brand / model)",
    type: "text_field",
    orderHint: 120,
  },
  {
    code: "Q-COMPARE",
    section: "Kebutuhan Anda",
    questionText: "Dibandingkan yang Anda gunakan, produk ini terlihat",
    textOverride: "Dibandingkan yang Anda gunakan, PRO-50 terlihat",
    type: "single_choice",
    orderHint: 130,
    options: [
      ["Lebih baik", "lebih_baik"],
      ["Kurang lebih sama", "sama"],
      ["Lebih buruk", "lebih_buruk"],
      ["Belum yakin", "belum_yakin"],
    ].map(([text, value]) => ({ text, value })),
  },
  {
    code: "Q-CUFF-SIZE",
    section: "Kebutuhan Anda",
    questionText: "Ukuran cuff yang Anda butuhkan",
    description: "Bisa pilih lebih dari satu",
    type: "multiple_choice",
    orderHint: 140,
    options: [
      ["Infant", "infant"],
      ["Child", "child"],
      ["Adult", "adult"],
      ["Large Adult", "large"],
    ].map(([text, value]) => ({ text, value })),
  },
  {
    code: "Q-PRIORITY",
    section: "Kebutuhan Anda",
    questionText: "Paling penting bagi Anda",
    type: "multiple_choice",
    max: 3,
    orderHint: 150,
    options: [
      ["Akurasi", "akurasi"],
      ["Display", "display"],
      ["Baterai", "baterai"],
      ["Mobilitas", "mobilitas"],
      ["Bluetooth / data", "bluetooth"],
      ["Mudah dibersihkan", "bersih"],
      ["Harga", "harga"],
      ["Garansi dan servis", "garansi"],
      ["Sertifikasi", "sertifikasi"],
      ["TKDN", "tkdn"],
    ].map(([text, value]) => ({ text, value })),
  },
  {
    code: "Q-BEFORE",
    section: "Kebutuhan Anda",
    questionText: "Sebelum membeli, Anda memerlukan",
    type: "multiple_choice",
    orderHint: 160,
    options: [
      ["Registrasi / sertifikat", "registrasi"],
      ["Penawaran harga", "penawaran"],
      ["Unit trial", "trial"],
      ["Didemokan", "demo"],
      ["Referensi customer", "referensi"],
      ["Lainnya", "lainnya"],
    ].map(([text, value]) => ({ text, value, other: value === "lainnya" })),
  },
  {
    code: "Q-UNITS",
    section: "Kebutuhan Anda",
    questionText: "Jumlah unit yang dibutuhkan per tahun",
    type: "text_field",
    orderHint: 170,
  },
  {
    code: "Q-PRICE",
    section: "Kebutuhan Anda",
    questionText: "Harga yang menurut Anda wajar per unit",
    description: "Dalam rupiah",
    type: "text_field",
    orderHint: 180,
  },
  {
    code: "Q-LIKE",
    section: "Komentar Anda",
    questionText: "Yang paling Anda sukai",
    type: "text_area",
    orderHint: 190,
  },
  {
    code: "Q-IMPROVE",
    section: "Komentar Anda",
    questionText: "Yang perlu diperbaiki, atau kekhawatiran Anda",
    type: "text_area",
    orderHint: 200,
  },
  {
    code: "Q-INTEREST",
    section: "Ketertarikan Anda",
    questionText: "Tingkat ketertarikan",
    note: "Menyatakan ketertarikan bukan merupakan komitmen pembelian.",
    type: "single_choice",
    orderHint: 210,
    options: [
      ["Sangat tertarik: mohon kirimkan quotation/penawaran kepada saya", "sangat_tertarik"],
      ["Tertarik: saya memerlukan informasi lebih lanjut", "tertarik"],
      ["Mungkin nanti", "mungkin"],
      ["Tidak tertarik", "tidak"],
    ].map(([text, value]) => ({ text, value, other: value === "tidak" })),
  },
  {
    code: "Q-CONTACT-OK",
    section: "Ketertarikan Anda",
    questionText: "ABN dapat menghubungi saya terkait produk ini",
    type: "checkbox",
    orderHint: 220,
  },
  {
    code: "Q-COMMENT-USE",
    section: "Ketertarikan Anda",
    questionText: "Izin penggunaan komentar saya",
    description: "Jika tidak ada yang dipilih, jawabannya dianggap Tidak.",
    type: "single_choice",
    fallback: "tidak",
    orderHint: 230,
    options: [
      ["Dengan nama dan organisasi saya", "nama"],
      ["Anonim", "anonim"],
      ["Tidak", "tidak"],
    ].map(([text, value]) => ({ text, value })),
  },
];

function rating(code: string, questionText: string, description: string, orderHint: number): QuestionSeed {
  return {
    code,
    section: "Kesan Anda",
    questionText,
    description,
    type: "rating",
    orderHint,
    rating: true,
  };
}

async function main() {
  const passwordHash = await bcrypt.hash("Promafeb#2026", 10);
  const users = [
    ["Super Admin", "superadmin@abn.test", "super_admin"],
    ["Admin Produk", "admin@abn.test", "admin"],
    ["Sales Lapangan", "sales@abn.test", "sales"],
    ["Pembaca Laporan", "pembaca@abn.test", "viewer"],
  ] as const;

  const createdUsers = [];
  for (const [name, email, role] of users) {
    createdUsers.push(
      await prisma.user.upsert({
        where: { email },
        update: { name, role, passwordHash, isActive: true, deletedAt: null },
        create: { name, email, role, passwordHash },
      }),
    );
  }
  const admin = createdUsers[1];

  const savedQuestions = [];
  for (const item of questions) {
    const question = await prisma.question.upsert({
      where: { code: item.code },
      update: {
        section: item.section,
        questionText: item.questionText,
        description: item.description ?? null,
        note: item.note ?? null,
        type: item.type,
        isRequired: item.isRequired ?? false,
        orderHint: item.orderHint,
        ratingMin: item.rating ? 1 : null,
        ratingMax: item.rating ? 5 : null,
        ratingHasNa: Boolean(item.rating),
        ratingHasComment: Boolean(item.rating),
        choiceMaxSelect: item.max ?? null,
        emptyFallback: item.fallback ?? null,
        deletedAt: null,
      },
      create: {
        code: item.code,
        section: item.section,
        questionText: item.questionText,
        description: item.description ?? null,
        note: item.note ?? null,
        type: item.type,
        isRequired: item.isRequired ?? false,
        orderHint: item.orderHint,
        ratingMin: item.rating ? 1 : null,
        ratingMax: item.rating ? 5 : null,
        ratingHasNa: Boolean(item.rating),
        ratingHasComment: Boolean(item.rating),
        choiceMaxSelect: item.max ?? null,
        emptyFallback: item.fallback ?? null,
        createdById: admin.id,
      },
    });
    await prisma.questionOption.deleteMany({ where: { questionId: question.id } });
    if (item.options?.length) {
      await prisma.questionOption.createMany({
        data: item.options.map((option, index) => ({
          questionId: question.id,
          optionText: option.text,
          optionValue: option.value,
          hasTextInput: Boolean(option.other),
          order: index + 1,
        })),
      });
    }
    savedQuestions.push({ question, item });
  }

  const product = await prisma.product.upsert({
    where: { code: "ABN-PRO-50" },
    update: {
      name: "ABN PRO-50 Digital Blood Pressure Monitor",
      category: "Tensimeter",
      description:
        "Terima kasih telah menggunakan ABN PRO-50. Form ini mengumpulkan kesan pertama dan market feedback Anda. Form ini bukan uji klinis atau validasi.",
      isActive: true,
      deletedAt: null,
    },
    create: {
      code: "ABN-PRO-50",
      name: "ABN PRO-50 Digital Blood Pressure Monitor",
      category: "Tensimeter",
      description:
        "Terima kasih telah menggunakan ABN PRO-50. Form ini mengumpulkan kesan pertama dan market feedback Anda. Form ini bukan uji klinis atau validasi.",
      isActive: true,
      createdById: admin.id,
    },
  });

  await prisma.productQuestion.deleteMany({ where: { productId: product.id } });
  await prisma.productQuestion.createMany({
    data: savedQuestions.map(({ question, item }, index) => ({
      productId: product.id,
      questionId: question.id,
      order: index + 1,
      isRequired: item.isRequired ?? false,
      questionTextOverride: item.textOverride ?? null,
      noteOverride: item.noteOverride ?? null,
    })),
  });

  const permissionCount = await prisma.rolePermission.count();
  if (permissionCount === 0) {
    await prisma.rolePermission.createMany({
      data: roles.flatMap((role) => defaultPermissions(role).map((permission) => ({ role, permission }))),
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
