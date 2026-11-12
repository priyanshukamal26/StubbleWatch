// North India Regional Gazetteer & District Locator
// Maps geographic coordinates and 50km grid cells to corresponding district, tehsil, and city names.
// Covers Punjab, Haryana, Delhi-NCR, Western Uttar Pradesh, Northern Rajasthan, and border zones.
// Architecture reference: docs/ARCHITECTURE.md §3

export interface LocationInfo {
  district: string;
  city: string;
  state: string;
  label: string;      // e.g. "Sangrur (Dhuri Tehsil), Punjab"
  shortLabel: string; // e.g. "Sangrur, PB"
  subLabel: string;   // e.g. "Dhuri Tehsil • Sangrur District • Punjab Belt"
  parcelName: string; // e.g. "Dhuri Agro Corridor #91"
  isWithinNorthIndiaRoi: boolean;
}

interface Landmark {
  name: string;
  district: string;
  state: string;
  stateCode: string;
  subRegion: string;
  lat: number;
  lng: number;
}

// Bounding box for North India Stubble Monitoring Grid
export const NORTH_INDIA_GRID_BOUNDS = {
  minLat: 26.5,
  maxLat: 33.5,
  minLng: 72.5,
  maxLng: 81.5,
};

export function isWithinNorthIndiaGrid(lat: number, lng: number): boolean {
  return (
    lat >= NORTH_INDIA_GRID_BOUNDS.minLat &&
    lat <= NORTH_INDIA_GRID_BOUNDS.maxLat &&
    lng >= NORTH_INDIA_GRID_BOUNDS.minLng &&
    lng <= NORTH_INDIA_GRID_BOUNDS.maxLng
  );
}

const LANDMARKS: Landmark[] = [
  // --- PUNJAB ---
  { name: "Sangrur", district: "Sangrur", state: "Punjab", stateCode: "PB", subRegion: "Dhuri Tehsil", lat: 30.2458, lng: 75.8421 },
  { name: "Dhuri", district: "Sangrur", state: "Punjab", stateCode: "PB", subRegion: "Sangrur Central", lat: 30.3700, lng: 75.8700 },
  { name: "Sunam", district: "Sangrur", state: "Punjab", stateCode: "PB", subRegion: "Sunam Tehsil", lat: 30.1300, lng: 75.8000 },
  { name: "Ludhiana", district: "Ludhiana", state: "Punjab", stateCode: "PB", subRegion: "Ludhiana Central", lat: 30.9010, lng: 75.8573 },
  { name: "Jagraon", district: "Ludhiana", state: "Punjab", stateCode: "PB", subRegion: "Jagraon Tehsil", lat: 30.7800, lng: 75.4800 },
  { name: "Khanna", district: "Ludhiana", state: "Punjab", stateCode: "PB", subRegion: "Khanna Sub-Division", lat: 30.7100, lng: 76.2200 },
  { name: "Patiala", district: "Patiala", state: "Punjab", stateCode: "PB", subRegion: "Patiala Urban", lat: 30.3398, lng: 76.3869 },
  { name: "Nabha", district: "Patiala", state: "Punjab", stateCode: "PB", subRegion: "Nabha Tehsil", lat: 30.3700, lng: 76.1500 },
  { name: "Rajpura", district: "Patiala", state: "Punjab", stateCode: "PB", subRegion: "Rajpura Sub-Division", lat: 30.4800, lng: 76.6000 },
  { name: "Samana", district: "Patiala", state: "Punjab", stateCode: "PB", subRegion: "Samana Tehsil", lat: 30.1500, lng: 76.1900 },
  { name: "Bathinda", district: "Bathinda", state: "Punjab", stateCode: "PB", subRegion: "Bathinda Urban", lat: 30.2110, lng: 74.9455 },
  { name: "Rampura Phul", district: "Bathinda", state: "Punjab", stateCode: "PB", subRegion: "Phul Tehsil", lat: 30.3100, lng: 75.2400 },
  { name: "Talwandi Sabo", district: "Bathinda", state: "Punjab", stateCode: "PB", subRegion: "Talwandi Sabo", lat: 29.9800, lng: 75.0900 },
  { name: "Amritsar", district: "Amritsar", state: "Punjab", stateCode: "PB", subRegion: "Amritsar Urban", lat: 31.6340, lng: 74.8723 },
  { name: "Jandiala Guru", district: "Amritsar", state: "Punjab", stateCode: "PB", subRegion: "Amritsar Rural", lat: 31.5600, lng: 75.0200 },
  { name: "Tarn Taran", district: "Tarn Taran", state: "Punjab", stateCode: "PB", subRegion: "Majha Agro Basin", lat: 31.4500, lng: 74.9300 },
  { name: "Patti", district: "Tarn Taran", state: "Punjab", stateCode: "PB", subRegion: "Patti Tehsil", lat: 31.2800, lng: 74.8600 },
  { name: "Jalandhar", district: "Jalandhar", state: "Punjab", stateCode: "PB", subRegion: "Doaba Central", lat: 31.3260, lng: 75.5762 },
  { name: "Nakodar", district: "Jalandhar", state: "Punjab", stateCode: "PB", subRegion: "Nakodar Tehsil", lat: 31.1300, lng: 75.4700 },
  { name: "Phillaur", district: "Jalandhar", state: "Punjab", stateCode: "PB", subRegion: "Phillaur Tehsil", lat: 31.0200, lng: 75.7900 },
  { name: "Kapurthala", district: "Kapurthala", state: "Punjab", stateCode: "PB", subRegion: "Kapurthala Central", lat: 31.3800, lng: 75.3800 },
  { name: "Sultanpur Lodhi", district: "Kapurthala", state: "Punjab", stateCode: "PB", subRegion: "Sultanpur Lodhi", lat: 31.2100, lng: 75.2000 },
  { name: "Firozpur", district: "Firozpur", state: "Punjab", stateCode: "PB", subRegion: "Border Malwa Range", lat: 30.9200, lng: 74.6100 },
  { name: "Zira", district: "Firozpur", state: "Punjab", stateCode: "PB", subRegion: "Zira Tehsil", lat: 30.9700, lng: 74.9800 },
  { name: "Moga", district: "Moga", state: "Punjab", stateCode: "PB", subRegion: "Moga Agro Core", lat: 30.8200, lng: 75.1700 },
  { name: "Nihal Singh Wala", district: "Moga", state: "Punjab", stateCode: "PB", subRegion: "Nihal Singh Wala", lat: 30.5900, lng: 75.2800 },
  { name: "Faridkot", district: "Faridkot", state: "Punjab", stateCode: "PB", subRegion: "Faridkot Central", lat: 30.6800, lng: 74.7600 },
  { name: "Kotkapura", district: "Faridkot", state: "Punjab", stateCode: "PB", subRegion: "Kotkapura Block", lat: 30.5800, lng: 74.8300 },
  { name: "Fazilka", district: "Fazilka", state: "Punjab", stateCode: "PB", subRegion: "Fazilka Range", lat: 30.4000, lng: 74.0300 },
  { name: "Abohar", district: "Fazilka", state: "Punjab", stateCode: "PB", subRegion: "Abohar Agro Belt", lat: 30.1400, lng: 74.2000 },
  { name: "Muktsar", district: "Sri Muktsar Sahib", state: "Punjab", stateCode: "PB", subRegion: "Malwa Southwest", lat: 30.4800, lng: 74.5200 },
  { name: "Malout", district: "Sri Muktsar Sahib", state: "Punjab", stateCode: "PB", subRegion: "Malout Tehsil", lat: 30.1900, lng: 74.4900 },
  { name: "Barnala", district: "Barnala", state: "Punjab", stateCode: "PB", subRegion: "Barnala Central", lat: 30.3800, lng: 75.5500 },
  { name: "Mehal Kalan", district: "Barnala", state: "Punjab", stateCode: "PB", subRegion: "Mehal Kalan Block", lat: 30.5400, lng: 75.6200 },
  { name: "Mansa", district: "Mansa", state: "Punjab", stateCode: "PB", subRegion: "Mansa Rural Core", lat: 29.9900, lng: 75.3900 },
  { name: "Budhlada", district: "Mansa", state: "Punjab", stateCode: "PB", subRegion: "Budhlada Tehsil", lat: 29.9300, lng: 75.5600 },
  { name: "Malerkotla", district: "Malerkotla", state: "Punjab", stateCode: "PB", subRegion: "Malerkotla Division", lat: 30.5300, lng: 75.8800 },
  { name: "Fatehgarh Sahib", district: "Fatehgarh Sahib", state: "Punjab", stateCode: "PB", subRegion: "Sirhind Corridor", lat: 30.6500, lng: 76.4000 },
  { name: "Hoshiarpur", district: "Hoshiarpur", state: "Punjab", stateCode: "PB", subRegion: "Shivalik Foot", lat: 31.5300, lng: 75.9200 },
  { name: "Dasuya", district: "Hoshiarpur", state: "Punjab", stateCode: "PB", subRegion: "Dasuya Tehsil", lat: 31.8100, lng: 75.6600 },
  { name: "Gurdaspur", district: "Gurdaspur", state: "Punjab", stateCode: "PB", subRegion: "Ravi Basin", lat: 32.0400, lng: 75.4000 },
  { name: "Batala", district: "Gurdaspur", state: "Punjab", stateCode: "PB", subRegion: "Batala Tehsil", lat: 31.8200, lng: 75.2000 },
  { name: "Pathankot", district: "Pathankot", state: "Punjab", stateCode: "PB", subRegion: "Foothill Frontier", lat: 32.2700, lng: 75.6500 },
  { name: "Rupnagar", district: "Rupnagar", state: "Punjab", stateCode: "PB", subRegion: "Sutlej Valley", lat: 30.9700, lng: 76.5300 },
  { name: "Mohali", district: "SAS Nagar", state: "Punjab", stateCode: "PB", subRegion: "Chandigarh Periphery", lat: 30.7000, lng: 76.7200 },
  { name: "Nawanshahr", district: "SBS Nagar", state: "Punjab", stateCode: "PB", subRegion: "Doaba East", lat: 31.1300, lng: 76.1200 },

  // --- HARYANA ---
  { name: "Karnal", district: "Karnal", state: "Haryana", stateCode: "HR", subRegion: "GT Road Rice Belt", lat: 29.6857, lng: 76.9905 },
  { name: "Assandh", district: "Karnal", state: "Haryana", stateCode: "HR", subRegion: "Assandh Block", lat: 29.5200, lng: 76.6000 },
  { name: "Kurukshetra", district: "Kurukshetra", state: "Haryana", stateCode: "HR", subRegion: "Kurukshetra Plain", lat: 29.9700, lng: 76.8800 },
  { name: "Pehowa", district: "Kurukshetra", state: "Haryana", stateCode: "HR", subRegion: "Pehowa Tehsil", lat: 29.9800, lng: 76.5800 },
  { name: "Shahbad", district: "Kurukshetra", state: "Haryana", stateCode: "HR", subRegion: "Shahbad Block", lat: 30.1700, lng: 76.8700 },
  { name: "Ambala", district: "Ambala", state: "Haryana", stateCode: "HR", subRegion: "Ambala Cantt", lat: 30.3800, lng: 76.7800 },
  { name: "Kaithal", district: "Kaithal", state: "Haryana", stateCode: "HR", subRegion: "Kaithal Basin", lat: 29.8000, lng: 76.4000 },
  { name: "Guhla", district: "Kaithal", state: "Haryana", stateCode: "HR", subRegion: "Guhla Cheeka", lat: 30.0400, lng: 76.3000 },
  { name: "Panipat", district: "Panipat", state: "Haryana", stateCode: "HR", subRegion: "Textile Corridor", lat: 29.3900, lng: 76.9700 },
  { name: "Sonipat", district: "Sonipat", state: "Haryana", stateCode: "HR", subRegion: "NCR North Rim", lat: 28.9900, lng: 77.0200 },
  { name: "Gohana", district: "Sonipat", state: "Haryana", stateCode: "HR", subRegion: "Gohana Tehsil", lat: 29.1400, lng: 76.7000 },
  { name: "Rohtak", district: "Rohtak", state: "Haryana", stateCode: "HR", subRegion: "Central Haryana", lat: 28.9000, lng: 76.5700 },
  { name: "Jind", district: "Jind", state: "Haryana", stateCode: "HR", subRegion: "Heart of Haryana", lat: 29.3200, lng: 76.3200 },
  { name: "Narwana", district: "Jind", state: "Haryana", stateCode: "HR", subRegion: "Narwana Tehsil", lat: 29.6000, lng: 76.1200 },
  { name: "Hisar", district: "Hisar", state: "Haryana", stateCode: "HR", subRegion: "Western Agro Hub", lat: 29.1500, lng: 75.7200 },
  { name: "Hansi", district: "Hisar", state: "Haryana", stateCode: "HR", subRegion: "Hansi Sub-Division", lat: 29.1000, lng: 75.9600 },
  { name: "Fatehabad", district: "Fatehabad", state: "Haryana", stateCode: "HR", subRegion: "Ghaggar Plain", lat: 29.5100, lng: 75.4500 },
  { name: "Tohana", district: "Fatehabad", state: "Haryana", stateCode: "HR", subRegion: "Tohana Tehsil", lat: 29.7000, lng: 75.9000 },
  { name: "Sirsa", district: "Sirsa", state: "Haryana", stateCode: "HR", subRegion: "Western Stubble Front", lat: 29.5300, lng: 75.0300 },
  { name: "Dabwali", district: "Sirsa", state: "Haryana", stateCode: "HR", subRegion: "Mandi Dabwali", lat: 29.9500, lng: 74.7200 },
  { name: "Ellenabad", district: "Sirsa", state: "Haryana", stateCode: "HR", subRegion: "Ellenabad Tehsil", lat: 29.4500, lng: 74.6500 },
  { name: "Jhajjar", district: "Jhajjar", state: "Haryana", stateCode: "HR", subRegion: "NCR West Basin", lat: 28.6100, lng: 76.6500 },
  { name: "Bahadurgarh", district: "Jhajjar", state: "Haryana", stateCode: "HR", subRegion: "Delhi Border Gateway", lat: 28.6900, lng: 76.9200 },
  { name: "Bhiwani", district: "Bhiwani", state: "Haryana", stateCode: "HR", subRegion: "Semi-Arid Transition", lat: 28.7800, lng: 76.1300 },
  { name: "Charkhi Dadri", district: "Charkhi Dadri", state: "Haryana", stateCode: "HR", subRegion: "South Haryana Core", lat: 28.5900, lng: 76.2700 },
  { name: "Rewari", district: "Rewari", state: "Haryana", stateCode: "HR", subRegion: "Ahirwal Tract", lat: 28.1900, lng: 76.6200 },
  { name: "Mahendragarh", district: "Mahendragarh", state: "Haryana", stateCode: "HR", subRegion: "Narnaul Sub-Division", lat: 28.0600, lng: 76.1100 },
  { name: "Gurugram", district: "Gurugram", state: "Haryana", stateCode: "HR", subRegion: "NCR Tech Sub-Hub", lat: 28.4600, lng: 77.0300 },
  { name: "Faridabad", district: "Faridabad", state: "Haryana", stateCode: "HR", subRegion: "Industrial Yamuna Belt", lat: 28.4100, lng: 77.3200 },
  { name: "Palwal", district: "Palwal", state: "Haryana", stateCode: "HR", subRegion: "Palwal Agro Tract", lat: 28.1400, lng: 77.3300 },
  { name: "Nuh", district: "Nuh", state: "Haryana", stateCode: "HR", subRegion: "Mewat Foothills", lat: 28.1100, lng: 77.0100 },
  { name: "Yamunanagar", district: "Yamunanagar", state: "Haryana", stateCode: "HR", subRegion: "Upper Yamuna Basin", lat: 30.1300, lng: 77.2900 },
  { name: "Panchkula", district: "Panchkula", state: "Haryana", stateCode: "HR", subRegion: "Shivalik Rim", lat: 30.6900, lng: 76.8600 },

  // --- DELHI NCR / CHANDIGARH ---
  { name: "New Delhi", district: "New Delhi", state: "Delhi", stateCode: "DL", subRegion: "Capital Territory", lat: 28.6139, lng: 77.2090 },
  { name: "North Delhi", district: "North Delhi", state: "Delhi", stateCode: "DL", subRegion: "Alipur / Narela Agro Plain", lat: 28.7800, lng: 77.1300 },
  { name: "West Delhi", district: "West Delhi", state: "Delhi", stateCode: "DL", subRegion: "Najafgarh Drain Basin", lat: 28.6200, lng: 77.0000 },
  { name: "Chandigarh", district: "Chandigarh", state: "Chandigarh", stateCode: "CH", subRegion: "Union Territory", lat: 30.7333, lng: 76.7794 },

  // --- WESTERN UTTAR PRADESH ---
  { name: "Bulandshahr", district: "Bulandshahr", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Ganga-Yamuna Doab", lat: 28.4000, lng: 77.8500 },
  { name: "Khurja", district: "Bulandshahr", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Khurja Ceramic Hub", lat: 28.2500, lng: 77.8500 },
  { name: "Sikandrabad", district: "Bulandshahr", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Sikandrabad Range", lat: 28.4500, lng: 77.7000 },
  { name: "Aligarh", district: "Aligarh", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Central Doab Hub", lat: 27.8900, lng: 78.0800 },
  { name: "Gabhana", district: "Aligarh", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Gabhana Tehsil (UP)", lat: 28.0500, lng: 77.9200 },
  { name: "Meerut", district: "Meerut", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Meerut Division", lat: 28.9800, lng: 77.7100 },
  { name: "Hapur", district: "Hapur", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Hapur Grain Hub", lat: 28.7300, lng: 77.7800 },
  { name: "Ghaziabad", district: "Ghaziabad", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Hindon Basin", lat: 28.6700, lng: 77.4500 },
  { name: "Noida", district: "Gautam Buddha Nagar", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Greater Noida Yamuna", lat: 28.4700, lng: 77.5000 },
  { name: "Muzaffarnagar", district: "Muzaffarnagar", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Sugarcane Belt", lat: 29.4700, lng: 77.7000 },
  { name: "Shamli", district: "Shamli", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Eastern Yamuna Canal", lat: 29.4500, lng: 77.3100 },
  { name: "Saharanpur", district: "Saharanpur", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Upper Doab", lat: 29.9600, lng: 77.5500 },
  { name: "Deoband", district: "Saharanpur", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Deoband Tehsil", lat: 29.7000, lng: 77.6800 },
  { name: "Baghpat", district: "Baghpat", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Baraut Tehsil", lat: 28.9400, lng: 77.2200 },
  { name: "Bijnor", district: "Bijnor", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Ganga Khadar", lat: 29.3700, lng: 78.1300 },
  { name: "Mathura", district: "Mathura", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Braj Agro Basin", lat: 27.4900, lng: 77.6700 },
  { name: "Agra", district: "Agra", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Yamuna Floodplain", lat: 27.1800, lng: 78.0100 },
  { name: "Hathras", district: "Hathras", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Hathras Sub-Division", lat: 27.6000, lng: 78.0500 },
  { name: "Moradabad", district: "Moradabad", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Ramganga Valley", lat: 28.8400, lng: 78.7800 },
  { name: "Sambhal", district: "Sambhal", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Sambhal Plain", lat: 28.5800, lng: 78.5700 },
  { name: "Amroha", district: "Amroha", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Amroha Basin", lat: 28.9000, lng: 78.4700 },
  { name: "Rampur", district: "Rampur", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Rampur Rice Tract", lat: 28.8100, lng: 79.0300 },
  { name: "Bareilly", district: "Bareilly", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Rohilkhand Central", lat: 28.3700, lng: 79.4300 },
  { name: "Badaun", district: "Badaun", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Badaun Doab", lat: 28.0300, lng: 79.1200 },
  { name: "Shahjahanpur", district: "Shahjahanpur", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Garra River Tract", lat: 27.8800, lng: 79.9100 },
  { name: "Pilibhit", district: "Pilibhit", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Terai Agricultural Belt", lat: 28.6300, lng: 79.8000 },
  { name: "Lakhimpur", district: "Lakhimpur Kheri", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Upper Terai Basin", lat: 27.9500, lng: 80.7800 },
  { name: "Sitapur", district: "Sitapur", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Sitapur Agro Plain", lat: 27.5700, lng: 80.6800 },
  { name: "Hardoi", district: "Hardoi", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Hardoi Basin", lat: 27.4000, lng: 80.1300 },
  { name: "Kasganj", district: "Kasganj", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Kanshiram Nagar Range", lat: 27.8100, lng: 78.6500 },

  // --- NORTHERN / EASTERN RAJASTHAN ---
  { name: "Sri Ganganagar", district: "Sri Ganganagar", state: "Rajasthan", stateCode: "RJ", subRegion: "Indira Gandhi Canal Hub", lat: 29.9000, lng: 73.8800 },
  { name: "Suratgarh", district: "Sri Ganganagar", state: "Rajasthan", stateCode: "RJ", subRegion: "Suratgarh Tehsil", lat: 29.3200, lng: 73.9000 },
  { name: "Hanumangarh", district: "Hanumangarh", state: "Rajasthan", stateCode: "RJ", subRegion: "Ghaggar Depression", lat: 29.5800, lng: 74.3200 },
  { name: "Nohar", district: "Hanumangarh", state: "Rajasthan", stateCode: "RJ", subRegion: "Nohar Canal Belt", lat: 29.1800, lng: 74.7700 },
  { name: "Bhadra", district: "Hanumangarh", state: "Rajasthan", stateCode: "RJ", subRegion: "Bhadra Agro Tract", lat: 29.1000, lng: 75.1700 },
  { name: "Churu", district: "Churu", state: "Rajasthan", stateCode: "RJ", subRegion: "Thar Transition Zone", lat: 28.2900, lng: 74.9600 },
  { name: "Bikaner", district: "Bikaner", state: "Rajasthan", stateCode: "RJ", subRegion: "North Thar Basin", lat: 28.0200, lng: 73.3100 },
  { name: "Jhunjhunu", district: "Jhunjhunu", state: "Rajasthan", stateCode: "RJ", subRegion: "Shekhawati Core", lat: 28.1300, lng: 75.4000 },
  { name: "Pilani", district: "Jhunjhunu", state: "Rajasthan", stateCode: "RJ", subRegion: "Pilani Tehsil", lat: 28.3700, lng: 75.6000 },
  { name: "Alwar", district: "Alwar", state: "Rajasthan", stateCode: "RJ", subRegion: "Aravalli Range East", lat: 27.5600, lng: 76.6100 },
  { name: "Bhiwadi", district: "Alwar", state: "Rajasthan", stateCode: "RJ", subRegion: "Tijara Border", lat: 28.1100, lng: 76.8500 },
  { name: "Bharatpur", district: "Bharatpur", state: "Rajasthan", stateCode: "RJ", subRegion: "Braj Frontier", lat: 27.2200, lng: 77.4900 },
  { name: "Sikar", district: "Sikar", state: "Rajasthan", stateCode: "RJ", subRegion: "Shekhawati South", lat: 27.6100, lng: 75.1400 },

  // --- HIMACHAL PRADESH / J&K / UTTARAKHAND FRINGES ---
  { name: "Solan", district: "Solan", state: "Himachal Pradesh", stateCode: "HP", subRegion: "Lower Shivalik", lat: 30.9000, lng: 77.1000 },
  { name: "Sirmaur", district: "Sirmaur", state: "Himachal Pradesh", stateCode: "HP", subRegion: "Nahan Foothills", lat: 30.5600, lng: 77.2900 },
  { name: "Una", district: "Una", state: "Himachal Pradesh", stateCode: "HP", subRegion: "Swan Valley", lat: 31.4700, lng: 76.2700 },
  { name: "Dehradun", district: "Dehradun", state: "Uttarakhand", stateCode: "UK", subRegion: "Doon Valley", lat: 30.3200, lng: 78.0300 },
  { name: "Haridwar", district: "Haridwar", state: "Uttarakhand", stateCode: "UK", subRegion: "Upper Ganga Plains", lat: 29.9500, lng: 78.1600 },
  { name: "Roorkee", district: "Haridwar", state: "Uttarakhand", stateCode: "UK", subRegion: "Ganga Canal Rim", lat: 29.8700, lng: 77.8900 },
  { name: "Jammu", district: "Jammu", state: "Jammu & Kashmir", stateCode: "JK", subRegion: "Tawi Plains", lat: 32.7300, lng: 74.8600 },
  { name: "Kathua", district: "Kathua", state: "Jammu & Kashmir", stateCode: "JK", subRegion: "Ravi Border Plain", lat: 32.3700, lng: 75.5200 },
];

/**
 * Resolves a coordinate pair to the nearest North India district/city landmark.
 */
export function getLocationDetails(lat: number, lng: number): LocationInfo {
  const inRoi = isWithinNorthIndiaGrid(lat, lng);

  let closest = LANDMARKS[0];
  let minDistanceSq = Infinity;

  for (const lm of LANDMARKS) {
    const dLat = (lm.lat - lat) * 111.0;
    const dLng = (lm.lng - lng) * 96.5; // Approximate km at ~30°N
    const distSq = dLat * dLat + dLng * dLng;
    if (distSq < minDistanceSq) {
      minDistanceSq = distSq;
      closest = lm;
    }
  }

  const distanceKm = Math.sqrt(minDistanceSq);
  const direction = getCompassDirection(closest.lat, closest.lng, lat, lng);

  const sectorTitle = distanceKm < 15
    ? `${closest.name.toUpperCase()} SECTOR`
    : `${closest.name.toUpperCase()} ${direction} SECTOR`;

  const label = `${closest.name} (${closest.district} Dist.), ${closest.state}`;
  const shortLabel = `${closest.name}, ${closest.stateCode}`;
  const subLabel = `${closest.subRegion} • ${closest.district} District • ${closest.state}`;
  const parcelName = `${closest.name} Rural Agricultural Tract`;

  return {
    district: closest.district,
    city: closest.name,
    state: closest.state,
    label,
    shortLabel,
    subLabel,
    parcelName,
    isWithinNorthIndiaRoi: inRoi,
  };
}

/**
 * Compass direction from landmark center to coordinate.
 */
function getCompassDirection(fromLat: number, fromLng: number, toLat: number, toLng: number): string {
  const dLat = toLat - fromLat;
  const dLng = toLng - fromLng;

  if (Math.abs(dLat) < 0.08 && Math.abs(dLng) < 0.08) return "CENTRAL";
  if (dLat >= 0.08 && Math.abs(dLng) < 0.12) return "NORTH";
  if (dLat <= -0.08 && Math.abs(dLng) < 0.12) return "SOUTH";
  if (dLng >= 0.12 && Math.abs(dLat) < 0.08) return "EAST";
  if (dLng <= -0.12 && Math.abs(dLat) < 0.08) return "WEST";
  if (dLat > 0 && dLng > 0) return "NORTH-EAST";
  if (dLat > 0 && dLng < 0) return "NORTH-WEST";
  if (dLat < 0 && dLng > 0) return "SOUTH-EAST";
  return "SOUTH-WEST";
}

