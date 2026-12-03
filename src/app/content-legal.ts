// The source of the legal wording. After any change, bump legalVersion in src/lib/legal.ts so that users
// are asked to accept again.
export type LegalBlock = { heading: string } | { text: string } | { list: string[] };

export const privacyPolicy: LegalBlock[] = [
  {
    "text": "AUK Maritime Hub privacy policy. Last updated: 3 December 2026. This policy explains how AUK Marine and Mining (Pty) Ltd (\"AUK\", \"we\") handles personal information on the AUK Maritime Hub at maritimehub.auk-maritime.com (the \"Hub\"), in line with the Protection of Personal Information Act 4 of 2013 (POPIA)."
  },
  {
    "heading": "1. Who we are"
  },
  {
    "text": "AUK Marine and Mining (Pty) Ltd, registration number 2012/099242/07, 104 Bellairs Manor, 120 Bellairs Drive, North Riding, Johannesburg, South Africa, is the responsible party. Our Information Officer can be reached at info@auk-maritime.com. The main AUK website has its own privacy policy; this policy covers the Hub only."
  },
  {
    "heading": "2. What the Hub does"
  },
  {
    "text": "The Hub is a marketplace where buyers request maritime, port and related services and approved suppliers list their services and quote. AUK vets suppliers and passes requests, quotes and messages between users. Contracts and payments are agreed directly between buyer and supplier, outside the Hub."
  },
  {
    "heading": "3. Information we collect"
  },
  {
    "list": [
      "Visitors: the public pages and supplier directory can be browsed without an account. We collect basic technical data (such as IP address and browser type) through our hosting provider to run and secure the site.",
      "Account holders: name, work email address, organisation name and whether the organisation is a buyer or a supplier.",
      "Suppliers: company profile (services, categories, ports and countries covered, and website), the email address of the account holder, and vetting documents: company registration, tax or VAT number, insurance and two trade references. Certificates are optional.",
      "Buyers: requests for quote, including the service needed, port, dates and details you choose to give.",
      "Quotes and messages: quotes submitted by suppliers and messages between buyers, suppliers and AUK.",
      "Activity records: an audit log of key actions on the Hub, including whether notification emails were sent."
    ]
  },
  {
    "text": "Please do not include personal information in requests and messages that the transaction does not need, and never send identity or passport numbers, bank card details or bank account numbers through the Hub."
  },
  {
    "heading": "4. Why we use it"
  },
  {
    "list": [
      "To create and secure accounts, and to sign you in.",
      "To vet suppliers and assign a tier (Listed, Verified or AUK-Verified).",
      "To show approved supplier profiles in the public directory.",
      "To route requests for quote to matching suppliers and to deliver quotes and messages.",
      "To send service emails, such as a new request, a new quote or a new message.",
      "To prevent fraud and misuse, keep records, and meet legal obligations.",
      "To read message threads and documents where needed for vetting, support, dispute handling or safety. AUK administrators can read these."
    ]
  },
  {
    "text": "Our lawful basis is your consent, the performance of our agreement with you, our legitimate interest in running a safe marketplace, and legal obligations."
  },
  {
    "heading": "5. What is public and what is private"
  },
  {
    "list": [
      "Public: an approved supplier's profile and directory listing. Suppliers choose what goes on their profile.",
      "Visible to AUK administrators only: vetting documents, audit log, and message threads.",
      "Visible to the parties involved: a buyer sees quotes for their own requests. A supplier sees only requests that match their categories, or that name them. Suppliers never see each other's quotes. Targeted requests are visible only to the invited suppliers."
    ]
  },
  {
    "heading": "6. Who we share it with"
  },
  {
    "text": "We do not sell personal information. We share it only with:"
  },
  {
    "list": [
      "the other party to a request, quote or message, to the extent needed;",
      "service providers who process data for us under written terms: Clerk (sign-in), Neon (database hosting), Vercel (website and file storage) and Resend (email delivery);",
      "professional advisers, regulators and authorities where the law requires."
    ]
  },
  {
    "heading": "7. Transfers outside South Africa"
  },
  {
    "text": "Some providers store or process data outside South Africa, including in the European Union (our database is hosted in Frankfurt) and possibly the United States. Where this happens we rely on providers that are bound by agreements or laws giving a level of protection substantially similar to POPIA, or on your consent. Users outside South Africa may also have rights under their own local law."
  },
  {
    "heading": "8. How long we keep it"
  },
  {
    "list": [
      "Account and profile data: while the account is active and for up to 12 months after the account closes.",
      "Vetting documents: while the supplier is listed and for up to 12 months after the supplier is delisted.",
      "Requests, quotes and messages: for up to 24 months after the request closes, after which we delete or anonymise them.",
      "Audit log: for up to 36 months."
    ]
  },
  {
    "text": "We also delete or anonymise information on request, unless the law requires us to keep it. We may keep records longer where the law requires."
  },
  {
    "heading": "9. How we protect it"
  },
  {
    "text": "We use access controls, encrypted connections, a private file store for vetting documents and role-based access, so users see only what they are entitled to see. No system is perfectly secure. If a security compromise affects your information, we will notify you and the Information Regulator as POPIA requires."
  },
  {
    "heading": "10. Your rights"
  },
  {
    "text": "You may ask us to confirm what we hold about you, to access, correct or delete it, to object to its use, and to withdraw consent. You may also complain to the Information Regulator (South Africa) at https://inforegulator.org.za. Contact our Information Officer to make a request. We may need to verify your identity first."
  },
  {
    "heading": "11. Cookies"
  },
  {
    "text": "The Hub uses cookies and similar technology that are needed to sign you in and keep the service secure."
  },
  {
    "heading": "12. Children"
  },
  {
    "text": "The Hub is for businesses and is not intended for anyone under 18. We do not knowingly collect information from children."
  },
  {
    "heading": "13. Changes"
  },
  {
    "text": "We may update this policy. We will post the new version here with its date. If a change is material, we will ask you to accept the new version when you next sign in."
  }
];

export const termsOfUse: LegalBlock[] = [
  {
    "text": "AUK Maritime Hub terms of use. Last updated: 3 December 2026. By creating an account or using the Hub at maritimehub.auk-maritime.com you agree to these terms and to the privacy policy."
  },
  {
    "heading": "1. What the Hub is"
  },
  {
    "text": "The Hub is an introduction and request platform run by AUK Marine and Mining (Pty) Ltd (\"AUK\"). It helps buyers find suppliers and request quotes. AUK is not a party to any contract between a buyer and a supplier, does not handle payments and does not guarantee any supplier, quote or outcome."
  },
  {
    "heading": "2. Who may use it"
  },
  {
    "text": "The Hub is for businesses and their authorised representatives, aged 18 or over. You confirm that you have authority to act for the organisation you register. Each user may belong to one organisation. Browsing the public pages and supplier directory needs no account."
  },
  {
    "heading": "3. Accounts"
  },
  {
    "text": "Keep your sign-in details secure. You are responsible for activity under your account. Tell us promptly if you suspect misuse. Information you give must be accurate and kept up to date."
  },
  {
    "heading": "4. Suppliers"
  },
  {
    "list": [
      "A supplier account is reviewed by AUK before it is listed. We may approve, refuse, suspend or remove a supplier at our discretion.",
      "Suppliers must provide the vetting documents we ask for: company registration, tax or VAT number, insurance and two trade references. Documents must be genuine and current.",
      "Tiers (Listed, Verified, AUK-Verified) describe the checks AUK has done, set out at maritimehub.auk-maritime.com/tiers. A tier is not a guarantee of quality, safety, solvency or fitness for a job. Buyers should make their own checks.",
      "Suppliers must keep their profile accurate and hold the licences, certificates and insurance needed for the services they offer.",
      "AUK also lists its own services on the Hub. Where AUK is a supplier, it is treated like any other supplier and is shown as AUK."
    ]
  },
  {
    "heading": "5. Buyers and requests for quote"
  },
  {
    "list": [
      "A request can be open (visible to matching suppliers) or targeted (visible only to the suppliers you invite).",
      "Give accurate details and do not use requests to gather quotes you do not intend to consider, or to harvest supplier information.",
      "Suppliers cannot see each other's quotes. AUK administrators may see requests, quotes and messages."
    ]
  },
  {
    "heading": "6. Contracts and payment"
  },
  {
    "text": "Any agreement is made directly between buyer and supplier, outside the Hub, on their own terms. AUK is not responsible for performance, quality, delivery, payment, disputes or losses between them. The Hub charges no fees at this time."
  },
  {
    "heading": "7. Acceptable use"
  },
  {
    "text": "You must not:"
  },
  {
    "list": [
      "post false, misleading, unlawful or infringing content;",
      "send spam, circumvent the Hub to avoid its process, or contact users for unrelated marketing;",
      "upload malware, scrape the Hub, probe its security or interfere with its operation;",
      "impersonate another person or organisation;",
      "send identity numbers, passport numbers or bank card or account numbers through the Hub."
    ]
  },
  {
    "heading": "8. Content you provide"
  },
  {
    "text": "You keep ownership of your content. You give AUK a non-exclusive licence to store, display and transmit it as needed to run the Hub, including showing a supplier's profile in the public directory. You confirm you have the right to provide it."
  },
  {
    "heading": "9. Our rights"
  },
  {
    "text": "The Hub, its design and AUK's brand belong to AUK or its licensors. We may remove content, suspend accounts or change or stop the Hub, with notice where practical."
  },
  {
    "heading": "10. Disclaimers and liability"
  },
  {
    "text": "The Hub is provided \"as is\" and \"as available\". To the fullest extent the law allows, AUK is not liable for indirect or consequential loss, loss of profit or business, or for acts or omissions of buyers or suppliers. Nothing in these terms excludes liability that cannot be excluded by law, including under the Consumer Protection Act where it applies."
  },
  {
    "heading": "11. Indemnity"
  },
  {
    "text": "You will cover AUK against claims and losses arising from your breach of these terms or unlawful use of the Hub."
  },
  {
    "heading": "12. Ending your account"
  },
  {
    "text": "You may close your account at any time by contacting us. We may suspend or end an account for breach of these terms or for safety or legal reasons. Clauses that by nature continue will survive."
  },
  {
    "heading": "13. Changes"
  },
  {
    "text": "We may update these terms. Continued use after a change means you accept it. If a change is material, we will ask you to accept the new version when you next sign in."
  },
  {
    "heading": "14. Governing law"
  },
  {
    "text": "These terms are governed by the law of the Republic of South Africa. The courts of Johannesburg have jurisdiction, subject to any mandatory rights you have under your local law."
  },
  {
    "heading": "15. Contact"
  },
  {
    "text": "AUK Marine and Mining (Pty) Ltd, 104 Bellairs Manor, 120 Bellairs Drive, North Riding, Johannesburg. Email: info@auk-maritime.com."
  }
];

export const signUpConsent =
  "I have read and accept the [Terms of use] and the [Privacy policy]. I understand that AUK Marine and Mining (Pty) Ltd will process my personal information to run my account and the Hub, as set out in the policy.";
export const documentsConsent =
  "I consent to AUK Marine and Mining (Pty) Ltd collecting and reviewing the company, tax, insurance and reference documents I upload, and to AUK administrators reading them to vet my organisation. They are stored privately and are not shown on my public profile. I confirm that the people named as trade references have agreed to be contacted, and that I have the right to give their details.";
export const listingConsent =
  "I understand that my organisation's profile, including the services, categories, ports and website I choose to publish, will be visible to anyone on the public supplier directory once approved.";
export const messagingNotice =
  "My request, quotes and messages are stored on the Hub and passed to the other party. AUK administrators may read them for support, safety and dispute handling. I will not include personal information that the request does not need.";
export const collectionNotice =
  "AUK Marine and Mining (Pty) Ltd collects this information to operate the AUK Maritime Hub. Some of our service providers process data outside South Africa. You may access, correct or delete your information, or withdraw consent, by contacting our Information Officer at info@auk-maritime.com. You may complain to the Information Regulator at inforegulator.org.za.";
export const emailFooterNotice =
  "You received this email because you have an account on the AUK Maritime Hub. To change what we send you, contact info@auk-maritime.com.";
