export type Lang = "am" | "en";

export const dictionary = {
  en: {
    welcomeBack: "Welcome back",
    admin: "Admin",
    managedEqubs: "Equbs You Manage (Sebsabi)",
    myMemberships: "My Equb Memberships",
    sebsabiDashboard: "Sebsabi Dashboard",
    board: "Board",
    openBoard: "Open Board",
    pay: "Pay",
    noEqubsTitle: "No Equbs joined yet",
    noEqubsDesc:
      "Open an invite link from your Sebsabi to review the rules and join your group.",
    onlyManagingNote: "You are only managing Equbs listed above.",
    won: "Won",
    active: "Active",
    members: "members",
    // Bot reminder templates
    reminderDueTitle: "Payment Reminder",
    reminderOverdueTitle: "Overdue Payment Alert",
    reminderCta: "Submit Payment Receipt",
    reminderDueBody: (p: {
      equbName: string;
      roundNumber: number;
      installmentLabel: string;
      amount: string;
      dueEat: string;
    }) =>
      `⏰ <b>${p.equbName} — Round #${p.roundNumber}</b>${p.installmentLabel}\n\n` +
      `Your contribution of <b>${p.amount}</b> is due by <b>${p.dueEat} EAT</b>.\n` +
      `Transfer directly to your Sebsabi and upload your receipt to avoid late penalties (Qitat).`,
    reminderOverdueBody: (p: {
      equbName: string;
      roundNumber: number;
      installmentLabel: string;
      amount: string;
      penaltyNote: string;
    }) =>
      `🚨 <b>Overdue: ${p.equbName} — Round #${p.roundNumber}</b>${p.installmentLabel}\n\n` +
      `Your payment of <b>${p.amount}</b> is past the cutoff time.${p.penaltyNote}\n` +
      `Please submit your receipt now.`,
  },
  am: {
    welcomeBack: "እንኳን ደህና መጡ",
    admin: "አድሚን",
    managedEqubs: "የሚያስተዳድሯቸው ዕቁቦች (ሰብሳቢ)",
    myMemberships: "አባል የሆንኩባቸው ዕቁቦች",
    sebsabiDashboard: "የሰብሳቢ ዳሽቦርድ",
    board: "ሰሌዳ",
    openBoard: "ሰሌዳውን ክፈት",
    pay: "ክፈል",
    noEqubsTitle: "እስካሁን የተቀላቀሉት ዕቁብ የለም",
    noEqubsDesc:
      "ደንቦቹን አንብበው ለመቀላቀል ከሰብሳቢዎ የተላከልዎትን የግብዣ ሊንክ ይክፈቱ።",
    onlyManagingNote: "ከላይ ያሉትን ዕቁቦች ብቻ እያስተዳደሩ ነው።",
    won: "ደርሶታል",
    active: "ንቁ",
    members: "አባላት",
    // Bot reminder templates
    reminderDueTitle: "የክፍያ ማስታወሻ",
    reminderOverdueTitle: "ያለፈበት የክፍያ ማስጠንቀቂያ",
    reminderCta: "የክፍያ ደረሰኝ ላክ",
    reminderDueBody: (p: {
      equbName: string;
      roundNumber: number;
      installmentLabel: string;
      amount: string;
      dueEat: string;
    }) =>
      `⏰ <b>${p.equbName} — ዙር #${p.roundNumber}</b>${p.installmentLabel}\n\n` +
      `የ<b>${p.amount}</b> ክፍያዎ እስከ <b>${p.dueEat} (ኢትዮጵያ ሰዓት)</b> መከፈል አለበት።\n` +
      `ቅጣት (Qitat) እንዳይኖር ክፍያውን ለሰብሳቢዎ ልከው ደረሰኙን ያስገቡ።`,
    reminderOverdueBody: (p: {
      equbName: string;
      roundNumber: number;
      installmentLabel: string;
      amount: string;
      penaltyNote: string;
    }) =>
      `🚨 <b>ጊዜው ያለፈበት ክፍያ: ${p.equbName} — ዙር #${p.roundNumber}</b>${p.installmentLabel}\n\n` +
      `የ<b>${p.amount}</b> ክፍያዎ ከተቀመጠው ሰዓት አልፏል።${p.penaltyNote}\n` +
      `እባክዎ አሁኑኑ ደረሰኝዎን ያስገቡ።`,
  },
} as const;

export function getDictionary(lang: Lang) {
  return dictionary[lang] ?? dictionary.am;
}