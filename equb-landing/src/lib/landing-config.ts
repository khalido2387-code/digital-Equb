export type Lang = "en" | "am";

export const SITE_CONFIG = {
  brandName: "Sebsabi",
  brandTaglineEn: "Non-Custodial Equb Operating System",
  brandTaglineAm: "የዕቁብ አስተዳደር ሲስተም በቴሌግራም",
  // Replace with your real Telegram username (without @) and phone
  salesTelegramUsername: "your_telegram_username",
  salesPhone: "+251 9XX XXX XXX",
  botDemoUrl: "https://t.me/YourEqubBot",
  starterMonthlyEtb: 1500,
  businessMonthlyEtb: 2500,
} as const;

export function buildTelegramSalesLink(message: string): string {
  return `https://t.me/${SITE_CONFIG.salesTelegramUsername}?text=${encodeURIComponent(message)}`;
}

export const COPY = {
  en: {
    nav: {
      product: "Product",
      compare: "Why Non-Custodial",
      pricing: "Pricing",
      faq: "FAQ",
      cta: "Book Pilot Setup",
    },
    hero: {
      eyebrow: "Built for Ethiopian Sebsabis · Runs Inside Telegram",
      h1Line1: "Run your Equb cleanly.",
      h1Line2: "Stop chasing calls.",
      sub: "A private ledger, Telebirr & CBE receipt verifier, and automated reminder engine inside Telegram. Your group's money never touches our account—it goes straight to the Sebsabi.",
      primaryCta: "Start 1-Month Free Pilot",
      secondaryCta: "See How It Works",
      trustPoints: [
        "0% payout commission",
        "Zero app downloads",
        "Daily & weekly schedules",
      ],
    },
    compare: {
      eyebrow: "THE TRUST ADVANTAGE",
      title: "Why traditional Sebsabis refuse money-holding apps.",
      sub: "Your members trust you—not a third-party fintech holding millions in pooled cash. Keep full control of the funds while removing 100% of the notebook chaos.",
      colFeature: "Capability",
      colNotebook: "Paper Notebook",
      colCustodial: "Public Equb Apps",
      colUs: SITE_CONFIG.brandName,
      rows: [
        {
          label: "Where the money goes",
          notebook: "Directly to Sebsabi",
          custodial: "Held by app company",
          us: "Directly to Sebsabi (0% held)",
        },
        {
          label: "Payout commission / cut",
          notebook: "0%",
          custodial: "0.5% – 2% per payout",
          us: "0% — flat monthly fee",
        },
        {
          label: "Recycled receipt protection",
          notebook: "Manual checking",
          custodial: "Built-in",
          us: "Auto-blocks duplicate CBE/Telebirr refs",
        },
        {
          label: "Offline elders (cash payers)",
          notebook: "Supported",
          custodial: "Blocked (must install app)",
          us: "Built-in 1-tap Cash Check-In",
        },
        {
          label: "Member installation friction",
          notebook: "None",
          custodial: "50MB Play Store + KYC",
          us: "Opens inside Telegram in 1 tap",
        },
      ],
    },
    bento: {
      eyebrow: "ENGINEERED FOR REAL EQUBS",
      title: "Every cultural rule built in. Nothing unnecessary.",
      sub: "Designed alongside active Addis Ababa merchant and neighborhood Sebsabis—not guessed in a boardroom.",
      c1Title: "Duplicate Receipt Lock",
      c1Desc:
        "The database rejects any Telebirr or CBE transaction reference submitted twice in the same Equb. Pair reference verification with compressed screenshot proof.",
      c2Title: "Daily Pay. Weekly Draw.",
      c2Desc:
        "Run daily, weekly, biweekly, or monthly cycles—or let shopkeepers pay daily while running the Eta draw every Sunday. Reminders auto-adapt to your EAT cutoff time.",
      c3Title: "Private Priority Turns",
      c3Desc:
        "When a member faces a medical or business emergency, they send a private reason directly to the Sebsabi. Approve to award the round without exposing their personal struggle to the group.",
      c4Title: "Upfront Rules & Qitat Gate",
      c4Desc:
        "Every member sees the exact Sebsabi cut, late penalty (Qitat), and non-custodial terms before tapping Join. Timestamped proof ends Round 6 arguments before they start.",
      c5Title: "Offline Cash Members Included",
      c5Desc:
        "Not every elder uses Telegram. Add offline slots to the roster, record their cash payments in 1 tap, and include them fairly in every digital or paper Eta draw.",
    },
    workflow: {
      eyebrow: "20-MINUTE ONBOARDING",
      title: "Live before your next round.",
      steps: [
        {
          num: "01",
          title: "We configure your workspace",
          desc: "Share your contribution amount, schedule, Sebsabi cut, and Qitat rules. We provision your isolated workspace in under 5 minutes.",
        },
        {
          num: "02",
          title: "Members join via 1 Telegram link",
          desc: "Drop your private link in your group chat. Members review your exact rules, tap Agree, and land directly on the Live Transparency Board.",
        },
        {
          num: "03",
          title: "Verify receipts & run fair draws",
          desc: "Automated Amharic & English reminders chase unpaid members. You approve receipts in 1 tap, record the winner & guarantor (Was), and upload payout proof.",
        },
      ],
    },
    pricing: {
      eyebrow: "TRANSPARENT ETB PRICING",
      title: "Flat software pricing. Zero cut from your pot.",
      sub: "Keep every Birr of your group's savings. Test your first month completely free with white-glove setup—pay only if it actually saves you hours every week.",
      calcTitle: "See what it costs per member",
      calcMembersLabel: "Active members in your Equb",
      calcPerMember: "per member / month",
      calcNote: "Less than the price of a single macchiato per member.",
      starterName: "Standard Equb",
      starterTag: "Up to 30 members",
      starterDesc: "Ideal for neighborhood, office, and driver Equbs.",
      starterFeatures: [
        "Isolated private Telegram Mini App workspace",
        "Telebirr, CBE & 1-tap Cash payment tracking",
        "Automated Amharic & English due-date reminders",
        "Duplicate transaction reference blocker",
        "Pre-join Sebsabi cut & Qitat agreement gate",
        "Digital & in-person Eta draw + payout proof",
      ],
      businessName: "Merchant & Multi-Cycle",
      businessTag: "Unlimited members",
      businessDesc: "Built for high-value Merkato, Bole & commercial Equbs.",
      businessFeatures: [
        "Everything in Standard Equb",
        "Unlimited active & offline cash members",
        "Daily-pay / weekly-draw split schedules",
        "Private Priority Turn inbox & Guarantor (Was) logs",
        "In-person / phone onboarding for your roster",
        "Priority Telegram support on draw days",
      ],
      pilotBadge: "1st Month Free Pilot",
      ctaStarter: "Start Standard Pilot on Telegram",
      ctaBusiness: "Start Business Pilot on Telegram",
    },
    faq: {
      eyebrow: "COMMON QUESTIONS",
      title: "Straight answers before you switch.",
      items: [
        {
          q: "Do you hold or transfer our Equb's money?",
          a: "Never. This is strictly a record-keeping, receipt-verification, and notification tool. Members always transfer directly to the Sebsabi's existing CBE or Telebirr account (or pay cash in person).",
        },
        {
          q: "What if 3 or 4 members in our Equb don't use Telegram?",
          a: "Built-in offline member slots solve this cleanly. The Sebsabi adds their name and phone number once, marks their cash payments in 1 tap, and includes them in every draw alongside Telegram members.",
        },
        {
          q: "We prefer drawing names on paper in person. Can we still use this?",
          a: "Yes. Choose 'In-Person Draw' mode to record whoever won the physical paper draw while keeping digital receipt proof, automated reminders, and payout history intact.",
        },
        {
          q: "What happens if we forget to renew our monthly subscription?",
          a: "Your data is never deleted or locked away from members. The workspace gently switches to read-only mode so everyone can still inspect past history until you renew.",
        },
      ],
    },
    finalCta: {
      title: "Ready to retire the paper notebook?",
      sub: "Message us on Telegram with your group size and schedule. We will set up your pilot workspace today—free for your first full month.",
      primary: "Message Us on Telegram",
      secondary: "Call or SMS",
    },
    footer: {
      disclaimer:
        "Software-only ledger and notification platform. All Equb funds are transferred directly between members and their designated Sebsabi.",
    },
  },
  am: {
    nav: {
      product: "ባህሪያት",
      compare: "ለምን እኛ?",
      pricing: "ዋጋ",
      faq: "ጥያቄዎች",
      cta: "ነፃ ሙከራ ጀምር",
    },
    hero: {
      eyebrow: "ለኢትዮጵያ ሰብሳቢዎች የተሰራ · በቴሌግራም ውስጥ የሚሰራ",
      h1Line1: "ዕቁብዎን በዘመናዊ መልክ ያስተዳድሩ።",
      h1Line2: "የስልክ ጭንቀት ያብቃ።",
      sub: "የቴሌብር እና የሲቢኢ ደረሰኝ ማረጋገጫ፣ ራስ-ሰር የክፍያ ማስታወሻ እና ግልጽ የዕቁብ ሰሌዳ በቴሌግራም ውስጥ። የዕቁቡ ገንዘብ ወደ እኛ አካውንት በጭራሽ አይገባም—በቀጥታ ወደ ሰብሳቢው ብቻ ይላካል።",
      primaryCta: "የ1 ወር ነፃ ሙከራ ጀምር",
      secondaryCta: "እንዴት እንደሚሰራ እይ",
      trustPoints: [
        "0% የዕጣ ኮሚሽን",
        "ምንም አፕ ማውረድ የለም",
        "ዕለታዊ እና ሳምንታዊ ዕቁብ",
      ],
    },
    compare: {
      eyebrow: "የመተማመኛ ልዩነት",
      title: "ሰብሳቢዎች ገንዘብ የሚሰበስቡ አፖችን ለምን አይመርጡም?",
      sub: "አባላትዎ የሚያምኑት እርስዎን እንጂ ገንዘብ የሚይዝ ሶስተኛ ወገንን አይደለም። ገንዘቡ ሙሉ በሙሉ በእርስዎ ቁጥጥር ስር ሆኖ የደብተር እና የስልክ ድካምን ሙሉ በሙሉ ያስወግዱ።",
      colFeature: "መስፈርት",
      colNotebook: "የወረቀት ደብተር",
      colCustodial: "ገንዘብ የሚይዙ አፖች",
      colUs: SITE_CONFIG.brandName,
      rows: [
        {
          label: "ገንዘቡ የት ይገባል?",
          notebook: "በቀጥታ ወደ ሰብሳቢው",
          custodial: "በኩባንያው አካውንት",
          us: "በቀጥታ ወደ ሰብሳቢው (0% አንይዝም)",
        },
        {
          label: "ከዕጣው የሚቆረጥ ኮሚሽን",
          notebook: "0%",
          custodial: "0.5% – 2% በየዕጣው",
          us: "0% — ቋሚ ወርሃዊ ክፍያ ብቻ",
        },
        {
          label: "የተደገመ ደረሰኝ መከላከያ",
          notebook: "በአይን ማጣራት",
          custodial: "አለው",
          us: "ተመሳሳይ ሪፈረንስ በራሱ ያግዳል",
        },
        {
          label: "ቴሌግራም የሌላቸው አባላት",
          notebook: "ይቻላል",
          custodial: "አይቻልም",
          us: "በ1 ንክኪ የጥሬ ገንዘብ መመዝገቢያ",
        },
        {
          label: "ለአባላት አጠቃቀም ቀላልነት",
          notebook: "ቀላል",
          custodial: "Play Store + ከባድ ምዝገባ",
          us: "በቴሌግራም ውስጥ በ1 ንክኪ ይከፈታል",
        },
      ],
    },
    bento: {
      eyebrow: "ለትክክለኛ የኢትዮጵያ ዕቁብ የተገነባ",
      title: "ሁሉም የዕቁብ ደንቦች የተካተቱበት።",
      sub: "በአዲስ አበባ ከሚገኙ ነጋዴ እና የሰፈር ሰብሳቢዎች ጋር በመመካከር የተሰራ።",
      c1Title: "የተደገመ ደረሰኝ መቆለፊያ",
      c1Desc:
        "አንድ አባል አሮጌ የቴሌብር ወይም ሲቢኢ ሪፈረንስ ቁጥር ደግሞ ቢልክ ሲስተሙ በራሱ ያግደዋል። ደረሰኙን እና ስክሪንሾቱን በ1 ንክኪ ያረጋግጡ።",
      c2Title: "ዕለታዊ ክፍያ · ሳምንታዊ ዕጣ",
      c2Desc:
        "ዕለታዊ፣ ሳምንታዊ፣ በየ15 ቀን ወይም ወርሃዊ ዕቁብ ያስተዳድሩ—ወይም በየቀኑ እየከፈሉ በየሳምንቱ ዕጣ እንዲወጣ ያድርጉ።",
      c3Title: "ሚስጥራዊ የቅድሚያ ጥያቄ",
      c3Desc:
        "አስቸኳይ ችግር የገጠመው አባል ምክንያቱን ለሰብሳቢው ብቻ በሚስጥር ይልካል። ሌሎች አባላት ሳያዩ ሰብሳቢው አምኖበት ዕጣውን ሊሰጠው ይችላል።",
      c4Title: "ቅድመ-ምዝገባ የደንብ ስምምነት",
      c4Desc:
        "ማንኛውም አባል ከመቀላቀሉ በፊት የሰብሳቢ ድርሻን፣ የዘገየ ቅጣት (Qitat) እና የገንዘብ ደንቦችን አንብቦ በመስማማት ይገባል።",
      c5Title: "ቴሌግራም የሌላቸውንም ያካትታል",
      c5Desc:
        "ቴሌግራም የማይጠቀሙ አባላትን በስም መዝግበው የጥሬ ገንዘብ ክፍያቸውን በ1 ንክኪ እየመዘገቡ በዕጣው ውስጥ ያሳትፏቸው።",
    },
    workflow: {
      eyebrow: "በ20 ደቂቃ ዝግጁ ይሆናል",
      title: "ከሚቀጥለው ዙር በፊት ስራ ይጀምሩ።",
      steps: [
        {
          num: "01",
          title: "የዕቁብዎን ቦታ እናዘጋጃለን",
          desc: "የክፍያ መጠን፣ የጊዜ ሰሌዳ፣ የሰብሳቢ ድርሻ እና የቅጣት ደንብዎን ይንገሩን። በ5 ደቂቃ ውስጥ የግል ሲስተምዎን እንከፍታለን።",
        },
        {
          num: "02",
          title: "አባላት በ1 የቴሌግራም ሊንክ ይገባሉ",
          desc: "የግብዣ ሊንኩን ለግሩፕዎ ይላኩ። አባላት ደንቦቹን አንብበው ሲስማሙ ወዲያው የቀጥታ ሰሌዳውን ማየት ይጀምራሉ።",
        },
        {
          num: "03",
          title: "ደረሰኝ ያረጋግጡ እና ዕጣ ያውጡ",
          desc: "ቦቱ ያልከፈሉ አባላትን በአማርኛ እና በእንግሊዝኛ ያስታውሳል። እርስዎ ደረሰኝ ያጸድቃሉ፣ ዋስ (Was) ይመዘግባሉ፣ የክፍያ ማስረጃ ይልካሉ።",
        },
      ],
    },
    pricing: {
      eyebrow: "ግልጽ የብር ዋጋ",
      title: "ቋሚ ወርሃዊ ክፍያ። ከዕቁብዎ 0% ኮሚሽን።",
      sub: "የመጀመሪያውን 1 ወር ሙሉ በሙሉ በነፃ ይሞክሩ። ጊዜዎን እና ጭንቀትዎን በትክክል ካዳነልዎት ብቻ ከ2ኛው ወር ጀምሮ ይክፈሉ።",
      calcTitle: "ለአንድ አባል የሚደርሰው ወጪ",
      calcMembersLabel: "በዕቁብዎ ውስጥ ያሉ አባላት ብዛት",
      calcPerMember: "ለአንድ አባል / በወር",
      calcNote: "በአዲስ አበባ ከአንድ ማኪያቶ ዋጋ ያነሰ ነው።",
      starterName: "መደበኛ ዕቁብ",
      starterTag: "እስከ 30 አባላት",
      starterDesc: "ለሰፈር፣ ለቢሮ እና ለሹፌሮች ዕቁብ ተስማሚ።",
      starterFeatures: [
        "የግል የተነጠለ የቴሌግራም ሚኒ አፕ",
        "የቴሌብር፣ ሲቢኢ እና የጥሬ ገንዘብ መመዝገቢያ",
        "ራስ-ሰር የአማርኛ እና እንግሊዝኛ ማስታወሻ",
        "የተደገመ ሪፈረንስ ቁጥር መቆለፊያ",
        "ቅድመ-ምዝገባ የሰብሳቢ ድርሻ እና ቅጣት ስምምነት",
        "ዲጂታል ወይም በወረቀት የዕጣ ምዝገባ",
      ],
      businessName: "የነጋዴ እና ትልቅ ዕቁብ",
      businessTag: "ያልተገደበ አባላት",
      businessDesc: "ለመርካቶ፣ ቦሌ እና ትላልቅ የንግድ ዕቁቦች የተሰራ።",
      businessFeatures: [
        "በመደበኛ ዕቁብ ውስጥ ያለው ሁሉ",
        "ያልተገደበ የቴሌግራም እና የጥሬ ገንዘብ አባላት",
        "ዕለታዊ ክፍያ + ሳምንታዊ ዕጣ መርሃ ግብር",
        "ሚስጥራዊ የቅድሚያ ጥያቄ እና የዋስ (Was) መዝገብ",
        "በአካል ወይም በስልክ ሙሉ የአባላት ምዝገባ እገዛ",
        "በዕጣ ቀናት ቀዳሚ የቴሌግራም ድጋፍ",
      ],
      pilotBadge: "1ኛ ወር ነፃ ሙከራ",
      ctaStarter: "መደበኛ ነፃ ሙከራ በቴሌግራም ጀምር",
      ctaBusiness: "የነጋዴ ነፃ ሙከራ በቴሌግራም ጀምር",
    },
    faq: {
      eyebrow: "ተደጋጋሚ ጥያቄዎች",
      title: "ከመጀመርዎ በፊት ግልጽ መልሶች።",
      items: [
        {
          q: "የዕቁባችንን ገንዘብ እናንተ ናችሁ የምትይዙት?",
          a: "በፍጹም። ይህ የመዝገብ፣ የደረሰኝ ማረጋገጫ እና የማስታወሻ ሶፍትዌር ብቻ ነው። አባላት ገንዘባቸውን ሁልጊዜ በቀጥታ ወደ ሰብሳቢው ሲቢኢ ወይም ቴሌብር አካውንት ይልካሉ።",
        },
        {
          q: "በዕቁባችን ውስጥ ቴሌግራም የሌላቸው አባላት ቢኖሩስ?",
          a: "ምንም ችግር የለውም። ሰብሳቢው እነሱን እንደ 'ጥሬ ገንዘብ አባል' መዝግቦ ክፍያቸውን በ1 ንክኪ እያጸደቀ በዕጣው ውስጥ በእኩልነት ማሳተፍ ይችላል።",
        },
        {
          q: "ዕጣውን በአካል በወረቀት ማውጣት የምንፈልግ ከሆነስ?",
          a: "ይቻላል። በአካል የወጣውን አሸናፊ በሲስተሙ ውስጥ በቀላሉ እየመዘገቡ የደረሰኝ ማረጋገጫውን እና ማስታወሻውን በዲጂታል መጠቀም ይችላሉ።",
        },
        {
          q: "ወርሃዊ ክፍያ ቢዘገይ የዕቁባችን መረጃ ይጠፋል?",
          a: "በፍጹም አይጠፋም። እስኪታደስ ድረስ ለማየት ብቻ (Read-Only) ይሆናል እንጂ ሁሉም የቀድሞ ክፍያዎች እና ታሪኮች ለአባላት ክፍት ሆነው ይቆያሉ።",
        },
      ],
    },
    finalCta: {
      title: "የወረቀት ደብተሩን ለመተው ዝግጁ ነዎት?",
      sub: "የዕቁብዎን አባላት ብዛት እና የጊዜ ሰሌዳ በቴሌግራም ይላኩልን። ዛሬውኑ የ1 ወር ነፃ ሙከራዎን እናስጀምርዎታለን።",
      primary: "በቴሌግራም ያግኙን",
      secondary: "ይደውሉ ወይም SMS ይላኩ",
    },
    footer: {
      disclaimer:
        "የመዝገብ እና የማስታወሻ ሶፍትዌር ብቻ። ሁሉም የዕቁብ ገንዘብ በቀጥታ በአባላት እና በተመረጠው ሰብሳቢ መካከል ይተላለፋል።",
    },
  },
} as const;