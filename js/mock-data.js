// ╔══════════════════════════════════════════════════════════════╗
// ║  MOCK DATA: البيانات التجريبية للتطبيق كله                    ║
// ║                                                              ║
// ║  كل مكان عليه علامة ✏️ تقدر تغيّره.                            ║
// ║  غيّر القيمة ← احفظ (Ctrl + S) ← يتحدث التطبيق مع Live Server. ║
// ║                                                              ║
// ║  انتبه:                                                      ║
// ║  • النصوص بين علامتي " " والأرقام بدونها.                     ║
// ║  • لا تحذف الفاصلة , بعد كل عنصر.                             ║
// ║  • أسماء الحقول (مثل name و date) لا تتغير، غيّر القيمة فقط.   ║
// ╚══════════════════════════════════════════════════════════════╝

const MOCK_DATA = {

  // ──────────────────────────────────────────────────────────────
  // 1) المريضة ← أعلى الداشبورد
  // ──────────────────────────────────────────────────────────────
  patient: {
    name: "Fatimah Ahmed", // ✏️ الاسم
    age: 78,               // ✏️ العمر
  },

  // ──────────────────────────────────────────────────────────────
  // 2) مقدم الرعاية ← أعلى يمين الداشبورد
  // ──────────────────────────────────────────────────────────────
  caregiver: {
    initials: "NA",         // ✏️ الحرفان داخل الدائرة
    role: "Caregiver",      // ✏️ النص بجانب الدائرة
    hasNotifications: true, // ✏️ true = نقطة برتقالية على الجرس، false = بدونها
  },

  // ──────────────────────────────────────────────────────────────
  // 3) بنك الذكريات ← العدد في الداشبورد، والصور في الجلسات
  //
  //    الصور نفسها في قوقل درايف، وهنا الرابط فقط.
  //
  //    id    : اسم قصير بالإنجليزي لا يتكرر، تستخدمه الجلسات تحت
  //    title : ✏️ عنوان الذكرى
  //    photo : ✏️ رابط الصورة من درايف (Share ← Anyone with the link)
  // ──────────────────────────────────────────────────────────────
  memories: [
    {
      id: "baby",
      title: "The new baby",
      photo: "https://drive.google.com/file/d/10bHTIna-k0NC95_zX960VoU79dauMa-R/view?usp=sharing",
    },
    {
      id: "khalid",
      title: "Graduation of Khalid",
      photo: "https://drive.google.com/file/d/13eHVkPoLNwu1ieSd0mhiIL_Zv5_dJBuw/view?usp=sharing",
    },
    {
      id: "son",
      title: "My son at Eid",
      photo: "https://drive.google.com/file/d/1XM8yvh81XGmCG282yjtXvsdYOQlL3NFm/view?usp=sharing",
    },
    {
      id: "granddaughter",
      title: "Granddaughter graduates",
      photo: "https://drive.google.com/file/d/1qgackzg8usiEs7cq9UNk3kXzEIceaM-l/view?usp=sharing",
    },
    // ✏️ أضف ذكرى جديدة هنا
  ],

  // ──────────────────────────────────────────────────────────────
  // 4) الجلسات السابقة ← الرسم البياني + Recent sessions + التفاصيل
  //
  //    كل جلسة = نقطة في الرسم البياني. النسب والأعداد تُحسب وحدها.
  //
  //    id        : لا يتكرر
  //    date      : ✏️ سنة-شهر-يوم، واسم اليوم يُحسب وحده
  //    time      : ✏️ بنظام 24 ساعة، مثل "13:15"
  //    minutes   : ✏️ مدة الجلسة بالدقائق
  //    reactions : ✏️ [ id الذكرى ، "positive" أو "negative" ، ثواني العرض ]
  //
  //    جرّب: غيّر "negative" إلى "positive" في أول جلسة واحفظ،
  //    وراح ترتفع آخر نقطة في الرسم البياني.
  // ──────────────────────────────────────────────────────────────
  sessions: [
    // ✏️ أضف جلسة جديدة هنا (الترتيب غير مهم، التطبيق يرتبها بالتاريخ)
    {
      id: "s9", date: "2027-02-12", time: "10:30", minutes: 15, // 75%
      reactions: [
        ["baby", "positive", 240],
        ["khalid", "positive", 195],
        ["son", "negative", 270],
        ["granddaughter", "positive", 195],
      ],
    },
    {
      id: "s8", date: "2027-02-05", time: "11:00", minutes: 12, // 75%
      reactions: [
        ["son", "positive", 195],
        ["baby", "positive", 150],
        ["granddaughter", "positive", 225],
        ["khalid", "negative", 150],
      ],
    },
    {
      id: "s7", date: "2027-01-29", time: "09:40", minutes: 10, // 50%
      reactions: [
        ["khalid", "positive", 165],
        ["granddaughter", "negative", 120],
        ["baby", "positive", 195],
        ["son", "negative", 120],
      ],
    },
    {
      id: "s6", date: "2027-01-22", time: "10:15", minutes: 9, // 75%
      reactions: [
        ["baby", "positive", 150],
        ["son", "positive", 105],
        ["khalid", "negative", 180],
        ["granddaughter", "positive", 105],
      ],
    },
    {
      id: "s5", date: "2027-01-15", time: "10:00", minutes: 11, // 50%
      reactions: [
        ["granddaughter", "negative", 180],
        ["baby", "positive", 135],
        ["son", "positive", 210],
        ["khalid", "negative", 135],
      ],
    },
    {
      id: "s4", date: "2027-01-01", time: "11:20", minutes: 8, // 25%
      reactions: [
        ["son", "negative", 135],
        ["khalid", "negative", 90],
        ["baby", "positive", 165],
        ["granddaughter", "negative", 90],
      ],
    },
    {
      id: "s3", date: "2026-12-18", time: "09:30", minutes: 9, // 50%
      reactions: [
        ["baby", "positive", 150],
        ["granddaughter", "positive", 105],
        ["khalid", "negative", 180],
        ["son", "negative", 105],
      ],
    },
    {
      id: "s2", date: "2026-12-04", time: "10:45", minutes: 10, // 25%
      reactions: [
        ["khalid", "negative", 165],
        ["baby", "positive", 120],
        ["son", "negative", 195],
        ["granddaughter", "negative", 120],
      ],
    },
    {
      id: "s1", date: "2026-11-20", time: "10:00", minutes: 12, // 25%
      reactions: [
        ["son", "negative", 195],
        ["baby", "positive", 150],
        ["granddaughter", "negative", 225],
        ["khalid", "negative", 150],
      ],
    },
  ],

  // ──────────────────────────────────────────────────────────────
  // 5) فترات الرسم البياني ← القائمة أعلى الرسم
  // ──────────────────────────────────────────────────────────────
  trendPeriods: [
    { label: "Last 7 days", days: 7 }, // ✏️ label = النص، days = عدد الأيام
    { label: "Last 30 days", days: 30 },
    { label: "Last 90 days", days: 90 },
  ],
  defaultTrendDays: 30, // ✏️ الفترة المختارة عند فتح التطبيق (7 أو 30 أو 90)

  // ──────────────────────────────────────────────────────────────
  // 6) الجلسة المباشرة ← من زر Start session
  // ──────────────────────────────────────────────────────────────
  liveSession: {
    date: "2027-02-12",    // ✏️ تاريخ الجلسة الجديدة، أو "auto" لتاريخ اليوم الحقيقي
    totalSeconds: 60,      // ✏️ مدة الجلسة بالثواني: 60 = دقيقة، يعني 15 ثانية لكل صورة (15 * 60 = ربع ساعة مثل فيقما)
    startAtSeconds: 0,     // ✏️ من أي ثانية يبدأ العداد (لازم يكون أقل من totalSeconds)
    speed: 1,              // ✏️ 1 = وقت حقيقي، 30 = أسرع 30 مرة للتجربة

    randomReactions: true, // ✏️ true = نتيجة مختلفة كل جلسة، false = النتائج المكتوبة تحت
    positiveChance: 0.7,   // ✏️ احتمال التفاعل الإيجابي: 0.7 = 70% (يعمل مع true فقط)

    // ✏️ الصور بالترتيب اللي تظهر فيه
    reactions: [
      ["baby", "positive"],
      ["khalid", "positive"],
      ["son", "negative"],
      ["granddaughter", "positive"],
    ],
  },

  // ✏️ true  = الجلسات اللي تسويها في التطبيق تبقى بعد تحديث الصفحة (محفوظة في متصفحك)
  //    false = تنمسح كلها. لمسحها والبدء من جديد: اكتب false واحفظ، ثم رجّعها true
  keepNewSessions: true,

  // ──────────────────────────────────────────────────────────────
  // 7) شاشة فحص الكاميرا
  // ──────────────────────────────────────────────────────────────
  cameraCheck: {
    readyAfterSeconds: 4, // ✏️ كم ثانية قبل ما يصير زر البدء جاهز
    checks: [
      // ✏️ good = النص إذا كان جاهز، adjusting = النص قبل ما يجهز
      { label: "Face in the frame", good: "Centred" },
      { label: "Distance",          good: "Good distance" },
      { label: "Lighting",          good: "Bright enough", adjusting: "Too dim, turn on a light" },
      { label: "Holding still",     good: "Steady",        adjusting: "Hold still for a moment" },
    ],
    tips: [ // ✏️ النصائح
      "Sit facing a window or a lamp",
      "Keep the tablet on a stand",
      "Nothing should cover the face",
    ],
  },
};
