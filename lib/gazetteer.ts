// India National Gazetteer & District Locator
// Maps geographic coordinates and grid cells to corresponding district, tehsil, and city names.
// Covers all regions of India with comprehensive district landmarks.
// Architecture reference: docs/ARCHITECTURE.md §3

export interface LocationInfo {
  district: string;
  city: string;
  state: string;
  label: string;      // e.g. "Sangrur (Dhuri Tehsil), Punjab"
  shortLabel: string; // e.g. "Sangrur, PB"
  subLabel: string;   // e.g. "Dhuri Tehsil • Sangrur District • Punjab"
  parcelName: string; // e.g. "Dhuri Rural Agricultural Parcel #91"
  isWithinNorthIndiaRoi: boolean;
  isWithinIndia: boolean;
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

// Bounding box for National India Stubble & Crop Monitoring Grid
export const INDIA_GRID_BOUNDS = {
  minLat: 6.0,
  maxLat: 37.5,
  minLng: 68.0,
  maxLng: 98.0,
};

export const NORTH_INDIA_GRID_BOUNDS = {
  minLat: 26.5,
  maxLat: 33.5,
  minLng: 72.5,
  maxLng: 81.5,
};

export function isWithinIndiaGrid(lat: number, lng: number): boolean {
  return (
    lat >= INDIA_GRID_BOUNDS.minLat &&
    lat <= INDIA_GRID_BOUNDS.maxLat &&
    lng >= INDIA_GRID_BOUNDS.minLng &&
    lng <= INDIA_GRID_BOUNDS.maxLng
  );
}

export function isWithinNorthIndiaGrid(lat: number, lng: number): boolean {
  return (
    lat >= NORTH_INDIA_GRID_BOUNDS.minLat &&
    lat <= NORTH_INDIA_GRID_BOUNDS.maxLat &&
    lng >= NORTH_INDIA_GRID_BOUNDS.minLng &&
    lng <= NORTH_INDIA_GRID_BOUNDS.maxLng
  );
}

export const LANDMARKS: Landmark[] = [
  // --- PUNJAB ---
  { name: "Sangrur", district: "Sangrur", state: "Punjab", stateCode: "PB", subRegion: "Dhuri Tehsil", lat: 30.2458, lng: 75.8421 },
  { name: "Dhuri", district: "Sangrur", state: "Punjab", stateCode: "PB", subRegion: "Sangrur Central", lat: 30.3700, lng: 75.8700 },
  { name: "Sunam", district: "Sangrur", state: "Punjab", stateCode: "PB", subRegion: "Sunam Tehsil", lat: 30.1300, lng: 75.8000 },
  { name: "Ludhiana", district: "Ludhiana", state: "Punjab", stateCode: "PB", subRegion: "Ludhiana Central", lat: 30.9010, lng: 75.8573 },
  { name: "Ladhowal", district: "Ludhiana", state: "Punjab", stateCode: "PB", subRegion: "Sutlej Agro Belt", lat: 31.0000, lng: 75.7900 },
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
  { name: "Panipat", district: "Panipat", state: "Haryana", stateCode: "HR", subRegion: "Panipat Rural Plain", lat: 29.3900, lng: 76.9700 },
  { name: "Sonipat", district: "Sonipat", state: "Haryana", stateCode: "HR", subRegion: "NCR North Rim", lat: 28.9900, lng: 77.0200 },
  { name: "Gohana", district: "Sonipat", state: "Haryana", stateCode: "HR", subRegion: "Gohana Tehsil", lat: 29.1400, lng: 76.7000 },
  { name: "Rohtak", district: "Rohtak", state: "Haryana", stateCode: "HR", subRegion: "Central Haryana Plain", lat: 28.9000, lng: 76.5700 },
  { name: "Jind", district: "Jind", state: "Haryana", stateCode: "HR", subRegion: "Jind Agro Tract", lat: 29.3200, lng: 76.3200 },
  { name: "Narwana", district: "Jind", state: "Haryana", stateCode: "HR", subRegion: "Narwana Tehsil", lat: 29.6000, lng: 76.1200 },
  { name: "Hisar", district: "Hisar", state: "Haryana", stateCode: "HR", subRegion: "Western Agro Hub", lat: 29.1500, lng: 75.7200 },
  { name: "Hansi", district: "Hisar", state: "Haryana", stateCode: "HR", subRegion: "Hansi Sub-Division", lat: 29.1000, lng: 75.9600 },
  { name: "Fatehabad", district: "Fatehabad", state: "Haryana", stateCode: "HR", subRegion: "Ghaggar Plain", lat: 29.5100, lng: 75.4500 },
  { name: "Tohana", district: "Fatehabad", state: "Haryana", stateCode: "HR", subRegion: "Tohana Tehsil", lat: 29.7000, lng: 75.9000 },
  { name: "Sirsa", district: "Sirsa", state: "Haryana", stateCode: "HR", subRegion: "Western Agricultural Belt", lat: 29.5300, lng: 75.0300 },
  { name: "Dabwali", district: "Sirsa", state: "Haryana", stateCode: "HR", subRegion: "Mandi Dabwali", lat: 29.9500, lng: 74.7200 },
  { name: "Ellenabad", district: "Sirsa", state: "Haryana", stateCode: "HR", subRegion: "Ellenabad Tehsil", lat: 29.4500, lng: 74.6500 },
  { name: "Jhajjar", district: "Jhajjar", state: "Haryana", stateCode: "HR", subRegion: "Jhajjar Agro Plain", lat: 28.6100, lng: 76.6500 },
  { name: "Bhiwani", district: "Bhiwani", state: "Haryana", stateCode: "HR", subRegion: "Semi-Arid Transition", lat: 28.7800, lng: 76.1300 },
  { name: "Rewari", district: "Rewari", state: "Haryana", stateCode: "HR", subRegion: "Ahirwal Tract", lat: 28.1900, lng: 76.6200 },
  { name: "Gurugram", district: "Gurugram", state: "Haryana", stateCode: "HR", subRegion: "South NCR Plain", lat: 28.4600, lng: 77.0300 },
  { name: "Faridabad", district: "Faridabad", state: "Haryana", stateCode: "HR", subRegion: "Yamuna Basin Plain", lat: 28.4100, lng: 77.3200 },
  { name: "Palwal", district: "Palwal", state: "Haryana", stateCode: "HR", subRegion: "Palwal Agro Tract", lat: 28.1400, lng: 77.3300 },
  { name: "Yamunanagar", district: "Yamunanagar", state: "Haryana", stateCode: "HR", subRegion: "Upper Yamuna Basin", lat: 30.1300, lng: 77.2900 },

  // --- DELHI NCR / CHANDIGARH ---
  { name: "New Delhi", district: "New Delhi", state: "Delhi", stateCode: "DL", subRegion: "National Capital", lat: 28.6139, lng: 77.2090 },
  { name: "North Delhi", district: "North Delhi", state: "Delhi", stateCode: "DL", subRegion: "Alipur / Narela Agricultural Belt", lat: 28.7800, lng: 77.1300 },
  { name: "Chandigarh", district: "Chandigarh", state: "Chandigarh", stateCode: "CH", subRegion: "Capital Region", lat: 30.7333, lng: 76.7794 },

  // --- UTTAR PRADESH ---
  { name: "Bulandshahr", district: "Bulandshahr", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Ganga-Yamuna Doab", lat: 28.4000, lng: 77.8500 },
  { name: "Khurja", district: "Bulandshahr", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Khurja Tehsil", lat: 28.2500, lng: 77.8500 },
  { name: "Aligarh", district: "Aligarh", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Central Doab Hub", lat: 27.8900, lng: 78.0800 },
  { name: "Meerut", district: "Meerut", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Upper Doab Plains", lat: 28.9800, lng: 77.7100 },
  { name: "Hapur", district: "Hapur", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Hapur Agricultural Hub", lat: 28.7300, lng: 77.7800 },
  { name: "Ghaziabad", district: "Ghaziabad", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Hindon River Basin", lat: 28.6700, lng: 77.4500 },
  { name: "Noida", district: "Gautam Buddha Nagar", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Yamuna Floodplain", lat: 28.4700, lng: 77.5000 },
  { name: "Muzaffarnagar", district: "Muzaffarnagar", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Sugarcane Belt", lat: 29.4700, lng: 77.7000 },
  { name: "Saharanpur", district: "Saharanpur", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Upper Shivalik Doab", lat: 29.9600, lng: 77.5500 },
  { name: "Mathura", district: "Mathura", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Braj Agricultural Basin", lat: 27.4900, lng: 77.6700 },
  { name: "Agra", district: "Agra", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Yamuna Basin", lat: 27.1800, lng: 78.0100 },
  { name: "Moradabad", district: "Moradabad", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Ramganga Valley", lat: 28.8400, lng: 78.7800 },
  { name: "Bareilly", district: "Bareilly", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Rohilkhand Central", lat: 28.3700, lng: 79.4300 },
  { name: "Shahjahanpur", district: "Shahjahanpur", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Garra River Plains", lat: 27.8800, lng: 79.9100 },
  { name: "Pilibhit", district: "Pilibhit", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Terai Agricultural Belt", lat: 28.6300, lng: 79.8000 },
  { name: "Lakhimpur", district: "Lakhimpur Kheri", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Terai Farming Basin", lat: 27.9500, lng: 80.7800 },
  { name: "Sitapur", district: "Sitapur", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Sitapur Plains", lat: 27.5700, lng: 80.6800 },
  { name: "Hardoi", district: "Hardoi", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Hardoi Agricultural Core", lat: 27.4000, lng: 80.1300 },
  { name: "Lucknow", district: "Lucknow", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Awadh Central Plain", lat: 26.8467, lng: 80.9462 },
  { name: "Kanpur", district: "Kanpur Nagar", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Ganga Plains Basin", lat: 26.4499, lng: 80.3319 },
  { name: "Varanasi", district: "Varanasi", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Eastern Ganga Plains", lat: 25.3176, lng: 83.0064 },
  { name: "Prayagraj", district: "Prayagraj", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Sangam Plains", lat: 25.4358, lng: 81.8463 },
  { name: "Gorakhpur", district: "Gorakhpur", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Rapti Basin Terai", lat: 26.7606, lng: 83.3732 },
  { name: "Ayodhya", district: "Ayodhya", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Saryu Valley", lat: 26.7922, lng: 82.1998 },
  { name: "Jhansi", district: "Jhansi", state: "Uttar Pradesh", stateCode: "UP", subRegion: "Bundelkhand Central", lat: 25.4484, lng: 78.5685 },

  // --- BIHAR ---
  { name: "Patna", district: "Patna", state: "Bihar", stateCode: "BR", subRegion: "Central Ganga Basin", lat: 25.6093, lng: 85.1376 },
  { name: "Bhagalpur", district: "Bhagalpur", state: "Bihar", stateCode: "BR", subRegion: "Anga Agricultural Basin", lat: 25.2425, lng: 86.9842 },
  { name: "Muzaffarpur", district: "Muzaffarpur", state: "Bihar", stateCode: "BR", subRegion: "North Bihar Plains", lat: 26.1209, lng: 85.3647 },
  { name: "Gaya", district: "Gaya", state: "Bihar", stateCode: "BR", subRegion: "Magadh Region", lat: 24.7955, lng: 84.9994 },
  { name: "Darbhanga", district: "Darbhanga", state: "Bihar", stateCode: "BR", subRegion: "Mithila Plains", lat: 26.1542, lng: 85.8918 },
  { name: "Purnia", district: "Purnia", state: "Bihar", stateCode: "BR", subRegion: "Kosi-Mahananda Basin", lat: 25.7771, lng: 87.4753 },

  // --- RAJASTHAN ---
  { name: "Sri Ganganagar", district: "Sri Ganganagar", state: "Rajasthan", stateCode: "RJ", subRegion: "Canal Irrigated Belt", lat: 29.9000, lng: 73.8800 },
  { name: "Hanumangarh", district: "Hanumangarh", state: "Rajasthan", stateCode: "RJ", subRegion: "Ghaggar Depression", lat: 29.5800, lng: 74.3200 },
  { name: "Jaipur", district: "Jaipur", state: "Rajasthan", stateCode: "RJ", subRegion: "Dhundhar Plain", lat: 26.9124, lng: 75.7873 },
  { name: "Jodhpur", district: "Jodhpur", state: "Rajasthan", stateCode: "RJ", subRegion: "Marwar Basin", lat: 26.2389, lng: 73.0243 },
  { name: "Kota", district: "Kota", state: "Rajasthan", stateCode: "RJ", subRegion: "Chambal Basin", lat: 25.2138, lng: 75.8648 },
  { name: "Bikaner", district: "Bikaner", state: "Rajasthan", stateCode: "RJ", subRegion: "Thar Basin", lat: 28.0200, lng: 73.3100 },
  { name: "Udaipur", district: "Udaipur", state: "Rajasthan", stateCode: "RJ", subRegion: "Mewar Region", lat: 24.5854, lng: 73.7125 },
  { name: "Alwar", district: "Alwar", state: "Rajasthan", stateCode: "RJ", subRegion: "Mewat-Aravalli Rim", lat: 27.5600, lng: 76.6100 },

  // --- MADHYA PRADESH ---
  { name: "Bhopal", district: "Bhopal", state: "Madhya Pradesh", stateCode: "MP", subRegion: "Malwa Central", lat: 23.2599, lng: 77.4126 },
  { name: "Indore", district: "Indore", state: "Madhya Pradesh", stateCode: "MP", subRegion: "Malwa Agro Hub", lat: 22.7196, lng: 75.8577 },
  { name: "Jabalpur", district: "Jabalpur", state: "Madhya Pradesh", stateCode: "MP", subRegion: "Narmada Valley", lat: 23.1815, lng: 79.9864 },
  { name: "Gwalior", district: "Gwalior", state: "Madhya Pradesh", stateCode: "MP", subRegion: "Chambal Division", lat: 26.2183, lng: 78.1828 },
  { name: "Ujjain", district: "Ujjain", state: "Madhya Pradesh", stateCode: "MP", subRegion: "Shipra Basin", lat: 23.1765, lng: 75.7885 },
  { name: "Sagar", district: "Sagar", state: "Madhya Pradesh", stateCode: "MP", subRegion: "Bundelkhand South", lat: 23.8388, lng: 78.7378 },

  // --- MAHARASHTRA ---
  { name: "Mumbai", district: "Mumbai", state: "Maharashtra", stateCode: "MH", subRegion: "Konkan Coast", lat: 19.0760, lng: 72.8777 },
  { name: "Pune", district: "Pune", state: "Maharashtra", stateCode: "MH", subRegion: "Desh Region", lat: 18.5204, lng: 73.8567 },
  { name: "Nagpur", district: "Nagpur", state: "Maharashtra", stateCode: "MH", subRegion: "Vidarbha Cotton Hub", lat: 21.1458, lng: 79.0882 },
  { name: "Nashik", district: "Nashik", state: "Maharashtra", stateCode: "MH", subRegion: "Godavari Valley", lat: 20.0063, lng: 73.7897 },
  { name: "Chhatrapati Sambhajinagar", district: "Chhatrapati Sambhajinagar", state: "Maharashtra", stateCode: "MH", subRegion: "Marathwada Central", lat: 19.8762, lng: 75.3433 },
  { name: "Kolhapur", district: "Kolhapur", state: "Maharashtra", stateCode: "MH", subRegion: "Panchganga Basin", lat: 16.7050, lng: 74.2433 },
  { name: "Amravati", district: "Amravati", state: "Maharashtra", stateCode: "MH", subRegion: "West Vidarbha Plains", lat: 20.9374, lng: 77.7796 },

  // --- GUJARAT ---
  { name: "Ahmedabad", district: "Ahmedabad", state: "Gujarat", stateCode: "GJ", subRegion: "Sabarmati Basin", lat: 23.0225, lng: 72.5714 },
  { name: "Surat", district: "Surat", state: "Gujarat", stateCode: "GJ", subRegion: "Tapi Valley", lat: 21.1702, lng: 72.8311 },
  { name: "Vadodara", district: "Vadodara", state: "Gujarat", stateCode: "GJ", subRegion: "Central Gujarat Plain", lat: 22.3072, lng: 73.1812 },
  { name: "Rajkot", district: "Rajkot", state: "Gujarat", stateCode: "GJ", subRegion: "Saurashtra Peninsula", lat: 22.3039, lng: 70.8022 },
  { name: "Bhavnagar", district: "Bhavnagar", state: "Gujarat", stateCode: "GJ", subRegion: "Gulf of Khambhat", lat: 21.7645, lng: 72.1519 },

  // --- WEST BENGAL ---
  { name: "Kolkata", district: "Kolkata", state: "West Bengal", stateCode: "WB", subRegion: "Lower Ganga Delta", lat: 22.5726, lng: 88.3639 },
  { name: "Siliguri", district: "Darjeeling", state: "West Bengal", stateCode: "WB", subRegion: "North Bengal Gateway", lat: 26.7271, lng: 88.3953 },
  { name: "Durgapur", district: "Paschim Bardhaman", state: "West Bengal", stateCode: "WB", subRegion: "Damodar Valley", lat: 23.5204, lng: 87.3119 },
  { name: "Malda", district: "Malda", state: "West Bengal", stateCode: "WB", subRegion: "Mahananda Plains", lat: 25.0108, lng: 88.1411 },

  // --- ODISHA ---
  { name: "Bhubaneswar", district: "Khordha", state: "Odisha", stateCode: "OD", subRegion: "Mahanadi Delta Plain", lat: 20.2961, lng: 85.8245 },
  { name: "Cuttack", district: "Cuttack", state: "Odisha", stateCode: "OD", subRegion: "Mahanadi Basin", lat: 20.4625, lng: 85.8830 },
  { name: "Sambalpur", district: "Sambalpur", state: "Odisha", stateCode: "OD", subRegion: "Hirakud Basin", lat: 21.4669, lng: 83.9812 },

  // --- JHARKHAND ---
  { name: "Ranchi", district: "Ranchi", state: "Jharkhand", stateCode: "JH", subRegion: "Chota Nagpur Plateau", lat: 23.3441, lng: 85.3096 },
  { name: "Jamshedpur", district: "East Singhbhum", state: "Jharkhand", stateCode: "JH", subRegion: "Subarnarekha Valley", lat: 22.8046, lng: 86.2029 },
  { name: "Dhanbad", district: "Dhanbad", state: "Jharkhand", stateCode: "JH", subRegion: "Damodar Basin", lat: 23.7957, lng: 86.4304 },

  // --- CHHATTISGARH ---
  { name: "Raipur", district: "Raipur", state: "Chhattisgarh", stateCode: "CG", subRegion: "Mahanadi Plain", lat: 21.2514, lng: 81.6296 },
  { name: "Bilaspur", district: "Bilaspur", state: "Chhattisgarh", stateCode: "CG", subRegion: "Arpa Basin", lat: 22.0797, lng: 82.1409 },

  // --- TELANGANA ---
  { name: "Hyderabad", district: "Hyderabad", state: "Telangana", stateCode: "TS", subRegion: "Deccan Central", lat: 17.3850, lng: 78.4867 },
  { name: "Warangal", district: "Warangal", state: "Telangana", stateCode: "TS", subRegion: "Kakatiya Plains", lat: 17.9784, lng: 79.5941 },
  { name: "Karimnagar", district: "Karimnagar", state: "Telangana", stateCode: "TS", subRegion: "Manair Basin", lat: 18.4386, lng: 79.1288 },

  // --- ANDHRA PRADESH ---
  { name: "Visakhapatnam", district: "Visakhapatnam", state: "Andhra Pradesh", stateCode: "AP", subRegion: "North Coastal AP", lat: 17.6868, lng: 83.2185 },
  { name: "Vijayawada", district: "NTR", state: "Andhra Pradesh", stateCode: "AP", subRegion: "Krishna Delta", lat: 16.5062, lng: 80.6480 },
  { name: "Tirupati", district: "Tirupati", state: "Andhra Pradesh", stateCode: "AP", subRegion: "Rayalaseema Foothills", lat: 13.6288, lng: 79.4192 },
  { name: "Guntur", district: "Guntur", state: "Andhra Pradesh", stateCode: "AP", subRegion: "Guntur Agricultural Hub", lat: 16.3067, lng: 80.4365 },

  // --- KARNATAKA ---
  { name: "Bengaluru", district: "Bengaluru Urban", state: "Karnataka", stateCode: "KA", subRegion: "Mysore Plateau", lat: 12.9716, lng: 77.5946 },
  { name: "Mysuru", district: "Mysuru", state: "Karnataka", stateCode: "KA", subRegion: "Cauvery Basin", lat: 12.2958, lng: 76.6394 },
  { name: "Hubli-Dharwad", district: "Dharwad", state: "Karnataka", stateCode: "KA", subRegion: "North Karnataka Hub", lat: 15.3647, lng: 75.1240 },
  { name: "Belagavi", district: "Belagavi", state: "Karnataka", stateCode: "KA", subRegion: "Malaprabha Basin", lat: 15.8497, lng: 74.4977 },
  { name: "Kalaburagi", district: "Kalaburagi", state: "Karnataka", stateCode: "KA", subRegion: "Kalyana Karnataka", lat: 17.3297, lng: 76.8343 },

  // --- TAMIL NADU ---
  { name: "Chennai", district: "Chennai", state: "Tamil Nadu", stateCode: "TN", subRegion: "Coromandel Coast", lat: 13.0827, lng: 80.2707 },
  { name: "Coimbatore", district: "Coimbatore", state: "Tamil Nadu", stateCode: "TN", subRegion: "Kongu Nadu Plain", lat: 11.0168, lng: 76.9558 },
  { name: "Madurai", district: "Madurai", state: "Tamil Nadu", stateCode: "TN", subRegion: "Vaigai Valley", lat: 9.9252, lng: 78.1198 },
  { name: "Tiruchirappalli", district: "Tiruchirappalli", state: "Tamil Nadu", stateCode: "TN", subRegion: "Cauvery Delta", lat: 10.7905, lng: 78.7047 },
  { name: "Salem", district: "Salem", state: "Tamil Nadu", stateCode: "TN", subRegion: "Shevaroy Foothills", lat: 11.6643, lng: 78.1460 },

  // --- KERALA ---
  { name: "Thiruvananthapuram", district: "Thiruvananthapuram", state: "Kerala", stateCode: "KL", subRegion: "Travancore Coast", lat: 8.5241, lng: 76.9366 },
  { name: "Kochi", district: "Ernakulam", state: "Kerala", stateCode: "KL", subRegion: "Vembanad Estuary", lat: 9.9312, lng: 76.2673 },
  { name: "Kozhikode", district: "Kozhikode", state: "Kerala", stateCode: "KL", subRegion: "Malabar Coast", lat: 11.2588, lng: 75.7804 },

  // --- ASSAM & NORTHEAST ---
  { name: "Guwahati", district: "Kamrup Metropolitan", state: "Assam", stateCode: "AS", subRegion: "Lower Brahmaputra Valley", lat: 26.1445, lng: 91.7362 },
  { name: "Dibrugarh", district: "Dibrugarh", state: "Assam", stateCode: "AS", subRegion: "Upper Assam Tea Plains", lat: 27.4728, lng: 94.9120 },
  { name: "Shillong", district: "East Khasi Hills", state: "Meghalaya", stateCode: "ML", subRegion: "Khasi Hills", lat: 25.5788, lng: 91.8933 },
  { name: "Imphal", district: "Imphal West", state: "Manipur", stateCode: "MN", subRegion: "Imphal Valley", lat: 24.8170, lng: 93.9368 },
  { name: "Agartala", district: "West Tripura", state: "Tripura", stateCode: "TR", subRegion: "Haora Basin", lat: 23.8315, lng: 91.2868 },
  { name: "Aizawl", district: "Aizawl", state: "Mizoram", stateCode: "MZ", subRegion: "Lushai Hills", lat: 23.7271, lng: 92.7176 },
  { name: "Kohima", district: "Kohima", state: "Nagaland", stateCode: "NL", subRegion: "Naga Hills", lat: 25.6751, lng: 94.1086 },
  { name: "Itanagar", district: "Papum Pare", state: "Arunachal Pradesh", stateCode: "AR", subRegion: "Himalayan Foothills", lat: 27.0844, lng: 93.6053 },
  { name: "Gangtok", district: "East Sikkim", state: "Sikkim", stateCode: "SK", subRegion: "Teesta Valley", lat: 27.3389, lng: 88.6065 },

  // --- JAMMU & KASHMIR / LADAKH / HIMACHAL / UTTARAKHAND ---
  { name: "Srinagar", district: "Srinagar", state: "Jammu & Kashmir", stateCode: "JK", subRegion: "Kashmir Valley", lat: 34.0837, lng: 74.7973 },
  { name: "Jammu", district: "Jammu", state: "Jammu & Kashmir", stateCode: "JK", subRegion: "Tawi Plains", lat: 32.7300, lng: 74.8600 },
  { name: "Leh", district: "Leh", state: "Ladakh", stateCode: "LA", subRegion: "Indus Valley Ladakh", lat: 34.1526, lng: 77.5771 },
  { name: "Shimla", district: "Shimla", state: "Himachal Pradesh", stateCode: "HP", subRegion: "Shivalik Ridges", lat: 31.1048, lng: 77.1734 },
  { name: "Dehradun", district: "Dehradun", state: "Uttarakhand", stateCode: "UK", subRegion: "Doon Valley", lat: 30.3200, lng: 78.0300 },
  { name: "Haridwar", district: "Haridwar", state: "Uttarakhand", stateCode: "UK", subRegion: "Upper Ganga Plains", lat: 29.9500, lng: 78.1600 },

  // --- GOA ---
  { name: "Panaji", district: "North Goa", state: "Goa", stateCode: "GA", subRegion: "Mandovi Basin", lat: 15.4909, lng: 73.8278 },
];

/**
 * Resolves a coordinate pair to the nearest Indian district/city landmark.
 */
export function getLocationDetails(lat: number, lng: number): LocationInfo {
  const inNorthRoi = isWithinNorthIndiaGrid(lat, lng);
  const inIndia = isWithinIndiaGrid(lat, lng);

  let closest = LANDMARKS[0];
  let minDistanceSq = Infinity;

  for (const lm of LANDMARKS) {
    const dLat = (lm.lat - lat) * 111.0;
    // Scale longitude degree distance based on latitude cos(lat)
    const latRad = (lat * Math.PI) / 180;
    const lngKmPerDeg = Math.cos(latRad) * 111.32;
    const dLng = (lm.lng - lng) * lngKmPerDeg;
    const distSq = dLat * dLat + dLng * dLng;
    if (distSq < minDistanceSq) {
      minDistanceSq = distSq;
      closest = lm;
    }
  }

  const distanceKm = Math.sqrt(minDistanceSq);
  const direction = getCompassDirection(closest.lat, closest.lng, lat, lng);

  const sectorTitle = distanceKm < 20
    ? `${closest.name.toUpperCase()} SECTOR`
    : `${closest.name.toUpperCase()} ${direction} SECTOR`;

  const label =
    closest.name.toLowerCase() === closest.district.toLowerCase()
      ? `${closest.name}, ${closest.state}`
      : `${closest.name} (${closest.district}), ${closest.state}`;
  const shortLabel = `${closest.name}, ${closest.stateCode}`;
  const subLabel = `${closest.subRegion} • ${closest.district} District • ${closest.state}`;
  const parcelName = `${closest.name} Agricultural Sector`;

  return {
    district: closest.district,
    city: closest.name,
    state: closest.state,
    label,
    shortLabel,
    subLabel,
    parcelName,
    isWithinNorthIndiaRoi: inNorthRoi,
    isWithinIndia: inIndia,
  };
}

/**
 * Compass direction from landmark center to coordinate.
 */
function getCompassDirection(fromLat: number, fromLng: number, toLat: number, toLng: number): string {
  const dLat = toLat - fromLat;
  const dLng = toLng - fromLng;

  if (Math.abs(dLat) < 0.15 && Math.abs(dLng) < 0.15) return "CENTRAL";
  if (dLat >= 0.15 && Math.abs(dLng) < 0.2) return "NORTH";
  if (dLat <= -0.15 && Math.abs(dLng) < 0.2) return "SOUTH";
  if (dLng >= 0.2 && Math.abs(dLat) < 0.15) return "EAST";
  if (dLng <= -0.2 && Math.abs(dLat) < 0.15) return "WEST";
  if (dLat > 0 && dLng > 0) return "NORTH-EAST";
  if (dLat > 0 && dLng < 0) return "NORTH-WEST";
  if (dLat < 0 && dLng > 0) return "SOUTH-EAST";
  return "SOUTH-WEST";
}
