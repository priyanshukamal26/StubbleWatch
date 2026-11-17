// SYLLABUS: Advanced Next.js Features -> Internationalization (Next.js Unit VI)
// Matches FRONTEND_DESIGN §1 requirement: "structure kept i18n-ready for Hindi/Punjabi".

export type SupportedLocale = "en" | "hi" | "pa";

export const LOCALE_LABELS: Record<SupportedLocale, string> = {
  en: "EN",
  hi: "हिं",
  pa: "ਪੰ",
};

interface Messages {
  navMap: string;
  navWorkflow: string;
  navReports: string;
  syncButton: string;
  syncingButton: string;
  activeSectorsTitle: string;
  observedDetectionsTitle: string;
  peakIntensityTitle: string;
  flaggedIncidentsTitle: string;
  reportsPageTitle: string;
  reportsPageSubtitle: string;
  centralCommandView: string;
  districtAuthorityView: string;
  reconciledBadge: string;
  districtColumn: string;
  activeSectorsColumn: string;
  detectionsColumn: string;
  peakFrpColumn: string;
  incidentsTotalColumn: string;
  pendingColumn: string;
  underReviewColumn: string;
  resolvedColumn: string;
  resolutionRateColumn: string;
  signOut: string;
}

const MESSAGES: Record<SupportedLocale, Messages> = {
  en: {
    navMap: "Satellite Map",
    navWorkflow: "Incident Workflow",
    navReports: "Reports",
    syncButton: "Sync FIRMS",
    syncingButton: "Syncing...",
    activeSectorsTitle: "Active Fire Sectors",
    observedDetectionsTitle: "Observed Detections",
    peakIntensityTitle: "Peak Thermal Intensity",
    flaggedIncidentsTitle: "Tracked Incidents",
    reportsPageTitle: "District & Central Command Reports",
    reportsPageSubtitle:
      "Every district report rolls up directly into the Central Command national ledger with zero aggregation mismatch.",
    centralCommandView: "Central Command All-India Summary",
    districtAuthorityView: "District Officer Scoped Ledger",
    reconciledBadge: "100% DB Reconciled",
    districtColumn: "District & Authority",
    activeSectorsColumn: "Active Sectors",
    detectionsColumn: "Detections",
    peakFrpColumn: "Peak FRP",
    incidentsTotalColumn: "Total Cases",
    pendingColumn: "Pending",
    underReviewColumn: "Under Review",
    resolvedColumn: "Resolved",
    resolutionRateColumn: "Resolved %",
    signOut: "Sign Out",
  },
  hi: {
    navMap: "उपग्रह मानचित्र",
    navWorkflow: "घटना कार्यप्रवाह",
    navReports: "रिपोर्ट्स",
    syncButton: "FIRMS सिंक",
    syncingButton: "सिंक हो रहा...",
    activeSectorsTitle: "सक्रिय अग्नि सेक्टर",
    observedDetectionsTitle: "दर्ज उपग्रह पहचान",
    peakIntensityTitle: "शीर्ष तापीय तीव्रता",
    flaggedIncidentsTitle: "ट्रैक की गई घटनाएँ",
    reportsPageTitle: "जिला एवं केंद्रीय कमान रिपोर्ट",
    reportsPageSubtitle:
      "प्रत्येक जिले की रिपोर्ट केंद्रीय कमान के राष्ट्रीय सारांश से पूर्णतः मेल खाती है।",
    centralCommandView: "केंद्रीय कमान अखिल भारतीय सारांश",
    districtAuthorityView: "जिला अधिकारी क्षेत्राधिकार रिपोर्ट",
    reconciledBadge: "डेटाबेस सत्यापित",
    districtColumn: "जिला एवं अधिकारी",
    activeSectorsColumn: "सक्रिय सेक्टर",
    detectionsColumn: "पहचान",
    peakFrpColumn: "शीर्ष FRP",
    incidentsTotalColumn: "कुल मामले",
    pendingColumn: "लंबित",
    underReviewColumn: "समीक्षाधीन",
    resolvedColumn: "निपटारा",
    resolutionRateColumn: "समाधान %",
    signOut: "लॉग आउट",
  },
  pa: {
    navMap: "ਸੈਟੇਲਾਈਟ ਨਕਸ਼ਾ",
    navWorkflow: "ਘਟਨਾ ਕਾਰਵਾਈ",
    navReports: "ਰਿਪੋਰਟਾਂ",
    syncButton: "FIRMS ਸਿੰਕ",
    syncingButton: "ਸਿੰਕ ਜਾਰੀ...",
    activeSectorsTitle: "ਸਰਗਰਮ ਅੱਗ ਸੈਕਟਰ",
    observedDetectionsTitle: "ਦਰਜ ਸੈਟੇਲਾਈਟ ਪਛਾਣ",
    peakIntensityTitle: "ਉੱਚਤਮ ਤਾਪ ਤੀਬਰਤਾ",
    flaggedIncidentsTitle: "ਟਰੈਕ ਕੀਤੇ ਮਾਮਲੇ",
    reportsPageTitle: "ਜ਼ਿਲ੍ਹਾ ਅਤੇ ਕੇਂਦਰੀ ਕਮਾਂਡ ਰਿਪੋਰਟਾਂ",
    reportsPageSubtitle:
      "ਹਰ ਜ਼ਿਲ੍ਹੇ ਦੀ ਰਿਪੋਰਟ ਕੇਂਦਰੀ ਕਮਾਂਡ ਦੇ ਕੁੱਲ ਅੰਕੜਿਆਂ ਨਾਲ ਪੂਰੀ ਤਰ੍ਹਾਂ ਮੇਲ ਖਾਂਦੀ ਹੈ।",
    centralCommandView: "ਕੇਂਦਰੀ ਕਮਾਂਡ ਰਾਸ਼ਟਰੀ ਸਾਰ",
    districtAuthorityView: "ਜ਼ਿਲ੍ਹਾ ਅਧਿਕਾਰੀ ਰਿਪੋਰਟ",
    reconciledBadge: "ਡਾਟਾਬੇਸ ਮੇਲ ਖਾਂਦਾ ਹੈ",
    districtColumn: "ਜ਼ਿਲ੍ਹਾ ਅਤੇ ਅਧਿਕਾਰੀ",
    activeSectorsColumn: "ਸਰਗਰਮ ਸੈਕਟਰ",
    detectionsColumn: "ਪਛਾਣ",
    peakFrpColumn: "ਉੱਚਤਮ FRP",
    incidentsTotalColumn: "ਕੁੱਲ ਮਾਮਲੇ",
    pendingColumn: "ਬਕਾਇਆ",
    underReviewColumn: "ਜਾਂਚ ਅਧੀਨ",
    resolvedColumn: "ਹੱਲ",
    resolutionRateColumn: "ਹੱਲ %",
    signOut: "ਲੌਗ ਆਊਟ",
  },
};

export function getMessages(locale: SupportedLocale = "en"): Messages {
  return MESSAGES[locale] ?? MESSAGES.en;
}
