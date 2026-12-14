// Courses that learners can register for. Add a course here and /register/<slug> exists.
// Keep `dates` current: a course with no dates lets the learner ask to be told the next one.
export type Course = {
  slug: string;
  title: string;
  days: number;
  mode: string;
  fee?: string;
  dates: { value: string; label: string; deadline?: string }[];
  summary: string;
  // PayFast payment links. Paste the URL from PayFast. Empty means no button: learners are told payment details will follow.
  payLinks: { label: string; url: string }[];
};

export const courses: Course[] = [
  {
    slug: "condition-inspection",
    title: "Condition and Pre-Purchase Inspection of a Vessel",
    days: 4,
    mode: "Virtual learning (Teams or Zoom), 09:00 to 16:30 South African time",
    dates: [],
    payLinks: [],
    summary:
      "Prepare for and carry out a pre-purchase inspection to assess a vessel's condition and value. Delivered by Capt. Ashwani Pathak. Learners join the Africa Surveyors WhatsApp network group, and AUK gives them preference for ship inspection work at their locations.",
  },
  {
    slug: "ship-chartering",
    title: "Ship Chartering",
    days: 5,
    mode: "Virtual learning, Monday to Friday",
    fee: "USD 350 per person (USD 280 if booked 30 or more days before the start)",
    payLinks: [
      { label: "Pay USD 350 by card", url: "" },
      { label: "Pay USD 280 by card (early booking)", url: "" },
    ],
    dates: [{ value: "2027-01-18", label: "18 to 22 January 2027", deadline: "19 December 2026" }],
    summary: "Five-day virtual workshop on ship chartering. Delivered by Capt. Ashwani Pathak.",
  },
];

export const getCourse = (slug: string) => courses.find((c) => c.slug === slug);

export const contactModes = ["WhatsApp", "Skype", "Messenger", "Webinar (Teams or Zoom)"] as const;
export const heardFrom = ["Search engine", "LinkedIn", "WhatsApp group", "Colleague or friend", "AUK website", "Other"] as const;
