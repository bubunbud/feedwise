import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const questions: Record<string, { text: string; description?: string; note?: string; options?: Record<string, string> }> = {
  "Q-SEE-VIA": {
    text: "How you saw the product",
    options: {
      demo: "Demo at our facility",
      event: "Event / exhibition",
      brosur: "Brochure / flyer only",
      hands_on: "Tried the unit (hands-on)",
    },
  },
  "Q-MODEL": {
    text: "Model you saw",
    options: {
      desk: "Desk",
      wall: "Wall",
      mobile: "Mobile (trolley)",
      belum: "Have not seen it in person",
    },
  },
  "Q-ROLE": {
    text: "Your role in the purchase",
    options: {
      keputusan: "Final decision maker",
      rekomendasi: "Recommend / influence",
      procurement: "Procurement",
      user: "User only",
    },
  },
  "Q-ACCURACY": { text: "Confidence in the measurement result", description: "Your impression only; not a clinical test" },
  "Q-SPEED": { text: "Measurement speed", description: "Select N/A if you did not have time to try it." },
  "Q-DISPLAY": { text: "Display and readability", description: "Clarity from a distance" },
  "Q-CUFF-FIT": { text: "Cuff size and changing the cuff", description: "How well it fits and how easy it is to change" },
  "Q-BUILD": { text: "Build quality and mounting", description: "Desk / wall / trolley, as shown" },
  "Q-POWER": { text: "Battery and power", description: "Only if you can assess it" },
  "Q-EMR": { text: "App and EMR connectivity", description: "Only if you tried it" },
  "Q-EASE": { text: "Ease of use", description: "Buttons, menu, memory, and the steps of use" },
  "Q-CURRENT": { text: "Similar device you use now (brand / model)" },
  "Q-COMPARE": {
    text: "Compared with what you use, this product looks",
    options: {
      lebih_baik: "Better",
      sama: "About the same",
      lebih_buruk: "Worse",
      belum_yakin: "Not sure yet",
    },
  },
  "Q-CUFF-SIZE": {
    text: "Cuff sizes you need",
    description: "You can select more than one",
    options: { infant: "Infant", child: "Child", adult: "Adult", large: "Large adult" },
  },
  "Q-PRIORITY": {
    text: "Most important to you",
    options: {
      akurasi: "Accuracy",
      display: "Display",
      baterai: "Battery",
      mobilitas: "Mobility",
      bluetooth: "Bluetooth / data",
      bersih: "Easy to clean",
      harga: "Price",
      garansi: "Warranty and service",
      sertifikasi: "Certification",
      tkdn: "Local content (TKDN)",
    },
  },
  "Q-BEFORE": {
    text: "Before buying, you need",
    options: {
      registrasi: "Registration / certificate",
      penawaran: "Price quotation",
      trial: "Trial unit",
      demo: "A demonstration",
      referensi: "Customer references",
      lainnya: "Other",
    },
  },
  "Q-UNITS": { text: "Number of units needed per year" },
  "Q-PRICE": { text: "Price you consider reasonable per unit", description: "In rupiah" },
  "Q-LIKE": { text: "What you like most" },
  "Q-IMPROVE": { text: "What should be improved, or your concerns" },
  "Q-INTEREST": {
    text: "Level of interest",
    note: "Stating interest is not a purchase commitment.",
    options: {
      sangat_tertarik: "Very interested: please send me a quotation",
      tertarik: "Interested: I need more information",
      mungkin: "Maybe later",
      tidak: "Not interested",
    },
  },
  "Q-CONTACT-OK": { text: "ABN may contact me about this product" },
  "Q-COMMENT-USE": {
    text: "Permission to use my comment",
    description: "If nothing is selected, the answer is treated as No.",
    options: { nama: "With my name and organization", anonim: "Anonymous", tidak: "No" },
  },
};

const textOverrides: Record<string, { from: string; to: string }> = {
  "Q-CURRENT": {
    from: "BP monitor yang Anda gunakan saat ini (brand / model)",
    to: "Blood pressure monitor you use now (brand / model)",
  },
  "Q-COMPARE": {
    from: "Dibandingkan yang Anda gunakan, PRO-50 terlihat",
    to: "Compared with what you use, the PRO-50 looks",
  },
};

const noteOverrides: Record<string, { from: string; to: string }> = {
  "Q-SPEED": {
    from: "ABN PRO-50 menggunakan metode pengukuran ascending, yang mungkin terasa lambat di awal, namun sebenarnya selesai lebih cepat dari sphygmomanometer tipe descending yang sejenis.",
    to: "The ABN PRO-50 uses an ascending measurement method. It may feel slow at the start, but it actually finishes sooner than a similar descending sphygmomanometer.",
  },
};

async function main() {
  for (const [code, copy] of Object.entries(questions)) {
    const question = await prisma.question.findFirst({ where: { code, deletedAt: null }, include: { options: true } });
    if (!question) continue;
    await prisma.question.update({
      where: { id: question.id },
      data: {
        questionTextEn: question.questionTextEn ?? copy.text,
        descriptionEn: question.descriptionEn ?? copy.description ?? null,
        noteEn: question.noteEn ?? copy.note ?? null,
      },
    });
    for (const option of question.options) {
      const english = copy.options?.[option.optionValue];
      if (!english || option.optionTextEn) continue;
      await prisma.questionOption.update({ where: { id: option.id }, data: { optionTextEn: english } });
    }
    const textOverride = textOverrides[code];
    if (textOverride) {
      await prisma.productQuestion.updateMany({
        where: { questionId: question.id, questionTextOverride: textOverride.from, questionTextOverrideEn: null },
        data: { questionTextOverrideEn: textOverride.to },
      });
    }
    const noteOverride = noteOverrides[code];
    if (noteOverride) {
      await prisma.productQuestion.updateMany({
        where: { questionId: question.id, noteOverride: noteOverride.from, noteOverrideEn: null },
        data: { noteOverrideEn: noteOverride.to },
      });
    }
  }

  const products = await prisma.product.findMany({ where: { deletedAt: null, descriptionEn: null } });
  for (const product of products) {
    const match = product.description.match(/^Terima kasih telah menggunakan (.+)\. Form ini mengumpulkan kesan pertama dan market feedback Anda\. Form ini bukan uji klinis atau validasi\.$/);
    if (!match) continue;
    await prisma.product.update({
      where: { id: product.id },
      data: {
        descriptionEn: `Thank you for using ${match[1]}. This form collects your first impression and market feedback. It is not a clinical trial or a validation.`,
      },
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
