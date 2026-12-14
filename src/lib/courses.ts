// Courses that learners can register for. Add a course here and /register/<slug> exists.
// Dates are not kept here: they come from the live workshop calendar (workshops.json). `code` is the course's letter in that file.
// A course with no code or no upcoming dates lets the learner ask to be told the next one.
export type Course = {
  slug: string;
  code?: string;
  title: string;
  length: string;
  mode: string;
  fee?: string;
  summary: string;
  // PayFast payment links. Paste the URL from PayFast. Empty means no button: learners are told payment details will follow.
  payLinks: { label: string; url: string }[];
};

// Paste each PayFast URL into `url`. A slot with an empty url shows no button.
const payLabels: Record<string, Course["payLinks"]> = {
  "transport-logistics": [
    { label: "Pay USD 200 by card", url: "https://payf.st/8tk3b" },
    { label: "Pay USD 160 by card (early booking)", url: "https://payf.st/75fwa" },
  ],
  mining: [
    { label: "Pay USD 350 by card", url: "https://payf.st/3p14c" },
    { label: "Pay USD 280 by card (early booking)", url: "https://payf.st/g452r" },
  ],
};

export const courses: Course[] = [
  {
    slug: "condition-inspection",
    code: "I",
    title: "Condition and Pre-Purchase Inspection of a Vessel",
    length: "4 days",
    mode: "Virtual learning (Teams or Zoom), 09:00 to 16:30 South African time",
    payLinks: [{ label: "Pay by card", url: "" }],
    summary:
      "Prepare for and carry out a pre-purchase inspection to assess a vessel's condition and value. Delivered by Capt. Ashwani Pathak. Learners join the Africa Surveyors WhatsApp network group, and AUK gives them preference for ship inspection work at their locations.",
  },
  {
    slug: "ship-chartering",
    code: "C",
    title: "Ship Chartering",
    length: "5 days",
    mode: "Virtual learning, Monday to Friday",
    fee: "USD 350 per person (USD 280 if booked 30 or more days before the start)",
    payLinks: [
      { label: "Pay USD 350 by card", url: "https://payf.st/mhjg5" },
      { label: "Pay USD 280 by card (early booking)", url: "https://payf.st/7jin5" },
    ],
    summary: "Five-day virtual workshop on ship chartering. Delivered by Capt. Ashwani Pathak.",
  },
  ...[
    ["transport-logistics", "T", "Transport & Logistics including Bulk", "4 to 5 days", "USD 200 per person (USD 160 if booked 30 or more days before the start)"],
    ["mining", "M", "Mining (Pit to Plant)", "4 to 5 days", "USD 350 per person (USD 280 if booked 30 or more days before the start)"],
    ["marketing", "K", "Marketing", "4 to 5 days", "Price published monthly. Book 30 or more days ahead and save 20%."],
    ["ship-pms", "S", "Ship Planned Maintenance (PMS)", "4 to 5 days", "Price published monthly. Book 30 or more days ahead and save 20%."],
    ["mine-pms", "P", "Mine Planned Maintenance (PMS)", "4 to 5 days", "Price published monthly. Book 30 or more days ahead and save 20%."],
    ["mental-wellness", "W", "Mental Wellness & Stress Management", "3 days", "Price published monthly. Book 30 or more days ahead and save 20%."],
    ["entrepreneurship", "R", "Entrepreneurship", "3 days", "Price published monthly. Book 30 or more days ahead and save 20%."],
  ].map(([slug, code, title, length, fee]): Course => ({
    slug,
    code,
    title,
    length,
    mode: "Virtual learning",
    fee,
    payLinks: payLabels[slug] ?? [{ label: "Pay by card", url: "" }],
    summary: "Virtual instructor-led workshop from AUK Marine and Mining. Pick a date below, or ask us to tell you the next one.",
  })),
];

export const getCourse = (slug: string) => courses.find((c) => c.slug === slug);

export const contactModes = ["WhatsApp", "Skype", "Messenger", "Webinar (Teams or Zoom)"] as const;
export const heardFrom = ["Search engine", "LinkedIn", "WhatsApp group", "Colleague or friend", "AUK website", "Other"] as const;
