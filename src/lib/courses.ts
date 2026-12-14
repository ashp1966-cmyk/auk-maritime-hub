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
  details?: Details;
};

// Shown in the "Course details" box on the registration form.
export type Details = {
  outcomes: string[];
  days: { title: string; topics: string }[];
  audience: string[];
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

const details: Record<string, Details> = {
  "ship-chartering": {
    outcomes: [
      "Read a chartering market and match a vessel to a cargo or an enquiry",
      "Take an enquiry through offer, counter-offer, subjects and a clean fixture",
      "Explain and apply the main charter party clauses",
      "Estimate a voyage on a time-charter-equivalent basis, and calculate laytime and demurrage",
      "Run a fixture after delivery: hire, bunkers, off-hire, amendments and close-out",
      "Apply vetting, dry bulk quality, compliance and sanctions checks before you commit",
    ],
    days: [
      { title: "Foundations and the fixing process", topics: "Markets, vessels and people; charter types and parties; from enquiry to fixture" },
      { title: "Contracts and numbers", topics: "Charter party clauses; voyage estimating and time-charter equivalent; laytime and demurrage" },
      { title: "Running the fixture", topics: "Time charter in service; bunkers, options, amendments and statements; contracts of affreightment" },
      { title: "Markets, risk and the capstone", topics: "Tankers, desk and vetting; dry bulk, RightShip and containers; compliance, sanctions and risk" },
    ],
    audience: [
      "Junior chartering, operations and commercial staff",
      "Cargo owners, traders, miners and logistics staff who arrange sea freight",
      "Port, agency, insurance and finance staff who deal with charterers and owners",
      "Maritime graduates and officers moving ashore",
    ],
  },
  mining: {
    outcomes: [
      "Follow ore from the deposit to the product and explain what each step adds, costs and limits",
      "Read a resource and reserve statement and turn it into a simple mine plan",
      "Match drilling, blasting, loading and hauling to the plant feed, and read cost per tonne",
      "Compare processing routes, such as dense media separation and wash plants",
      "Build a cash flow, read NPV, IRR and payback, and test price, grade and cost changes",
      "Plan maintenance, read KPIs, and think about closure and compliance from the start",
    ],
    days: [
      { title: "The deposit and the mine plan", topics: "Mine life cycle and value chain; resource, reserve and mine planning; drilling and blasting" },
      { title: "Moving the rock", topics: "Loading and hauling; crushing, screening and stockpiles; mine-to-plant balance and bottlenecks" },
      { title: "The plant", topics: "Beneficiation routes; recovery, yield and product grade; water, tailings and product handling" },
      { title: "Money, upkeep and the capstone", topics: "Costs, cash flow and project value; maintenance and KPIs; closure, compliance and risk" },
    ],
    audience: [
      "Junior mining, planning and operations staff at mines, contractors and junior miners",
      "Traders, lenders, investors and logistics staff who finance, buy or move mineral products",
      "Engineers, geologists, environmental, finance and community staff who work with a mine",
      "Graduates and technicians moving into mining",
    ],
  },
  "transport-logistics": {
    outcomes: [
      "Price a shipment through the Incoterm chain and quote it with landed cost",
      "Run a shipment: consolidations, documents, tracking, duties and VAT",
      "Receive, store and release cargo with storage charges, and plan reorders",
      "Work out the profit on each shipment from accounts",
      "Move bulk loads from mine to port with a mass balance",
      "Load a ship, calculate laytime and demurrage, and read cost per tonne",
    ],
    days: [
      { title: "Foundations and the quote", topics: "The supply chain and its parties; Incoterms and landed cost; quotes, rates and the quote register" },
      { title: "Moving the cargo", topics: "Shipments and consolidations; documents and tracking; customs and compliance" },
      { title: "Storage, planning and accounts", topics: "Warehousing and inventory; demand and reorder planning; accounts and profit per shipment" },
      { title: "Bulk and the capstone", topics: "Bulk loads and haulage; port storage and stevedoring; laytime, demurrage and cost per tonne" },
    ],
    audience: [
      "Junior logistics, operations and customer service staff at forwarders, carriers and shippers",
      "Importers, exporters, traders and miners who buy or arrange transport",
      "Port, terminal, warehouse, customs and finance staff who deal with freight",
      "Graduates and career changers moving into supply chain",
    ],
  },
};
for (const c of courses) c.details = details[c.slug];

export const getCourse = (slug: string) => courses.find((c) => c.slug === slug);

export const contactModes = ["WhatsApp", "Skype", "Messenger", "Webinar (Teams or Zoom)"] as const;
export const heardFrom = ["Search engine", "LinkedIn", "WhatsApp group", "Colleague or friend", "AUK website", "Other"] as const;
