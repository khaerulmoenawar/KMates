export type StatCategoryId =
  | "pop"
  | "height"
  | "speed"
  | "mountain"
  | "founded"
  | "stadium";

export interface StatCategoryMeta {
  id: StatCategoryId;
  labelEn: string;
  labelId: string;
  metricEn: string;
  metricId: string;
  unitEn: string;
  unitId: string;
  higherWordEn: string;
  higherWordId: string;
  lowerWordEn: string;
  lowerWordId: string;
  accentHex: string;
  decimals?: number;
}

export interface StatEntry {
  token: string;
  category: StatCategoryId;
  nameEn: string;
  nameId: string;
  subEn: string;
  subId: string;
  value: number;
  noteEn: string;
  noteId: string;
}

export const STAT_DECKS: readonly { id: string; labelEn: string; labelId: string }[] = [
  { id: "all", labelEn: "All Mixed", labelId: "Semua Campur" },
  { id: "pop", labelEn: "Populations", labelId: "Populasi Negara" },
  { id: "height", labelEn: "Tower Heights", labelId: "Tinggi Menara" },
  { id: "mountain", labelEn: "Mountains", labelId: "Puncak Gunung" },
  { id: "speed", labelEn: "Animal Speed", labelId: "Kecepatan Hewan" },
  { id: "stadium", labelEn: "Stadiums", labelId: "Kapasitas Stadion" },
  { id: "founded", labelEn: "Launch Years", labelId: "Tahun Berdiri" },
];

export const STAT_CATEGORIES: Record<StatCategoryId, StatCategoryMeta> = {
  pop: {
    id: "pop",
    labelEn: "Population",
    labelId: "Populasi",
    metricEn: "Population (Millions)",
    metricId: "Populasi (Juta Jiwa)",
    unitEn: "M people",
    unitId: "juta jiwa",
    higherWordEn: "Higher",
    higherWordId: "Lebih Banyak",
    lowerWordEn: "Lower",
    lowerWordId: "Lebih Sedikit",
    accentHex: "#38B27A",
  },
  height: {
    id: "height",
    labelEn: "Landmark Height",
    labelId: "Tinggi Bangunan",
    metricEn: "Total Height (Meters)",
    metricId: "Tinggi Total (Meter)",
    unitEn: "m tall",
    unitId: "m",
    higherWordEn: "Taller",
    higherWordId: "Lebih Tinggi",
    lowerWordEn: "Shorter",
    lowerWordId: "Lebih Pendek",
    accentHex: "#26B5B0",
  },
  mountain: {
    id: "mountain",
    labelEn: "Mountain Peak",
    labelId: "Puncak Gunung",
    metricEn: "Elevation (Meters)",
    metricId: "Ketinggian (mdpl)",
    unitEn: "m",
    unitId: "mdpl",
    higherWordEn: "Higher",
    higherWordId: "Lebih Tinggi",
    lowerWordEn: "Lower",
    lowerWordId: "Lebih Rendah",
    accentHex: "#60A5FA",
  },
  speed: {
    id: "speed",
    labelEn: "Top Speed",
    labelId: "Kecepatan Puncak",
    metricEn: "Peak Speed (km/h)",
    metricId: "Kecepatan Maks (km/jam)",
    unitEn: "km/h",
    unitId: "km/jam",
    higherWordEn: "Faster",
    higherWordId: "Lebih Cepat",
    lowerWordEn: "Slower",
    lowerWordId: "Lebih Lambat",
    accentHex: "#F59E0B",
  },
  stadium: {
    id: "stadium",
    labelEn: "Stadium Size",
    labelId: "Kapasitas Stadion",
    metricEn: "Seating Capacity",
    metricId: "Kapasitas Penonton",
    unitEn: "seats",
    unitId: "kursi",
    higherWordEn: "Larger",
    higherWordId: "Lebih Besar",
    lowerWordEn: "Smaller",
    lowerWordId: "Lebih Kecil",
    accentHex: "#4A90E2",
  },
  founded: {
    id: "founded",
    labelEn: "Year Founded",
    labelId: "Tahun Berdiri",
    metricEn: "Founded / Launch Year",
    metricId: "Tahun Didirikan / Rilis",
    unitEn: "",
    unitId: "",
    higherWordEn: "Newer (Later Year)",
    higherWordId: "Lebih Baru",
    lowerWordEn: "Older (Earlier Year)",
    lowerWordId: "Lebih Tua",
    accentHex: "#EA7A47",
  },
};

export function formatStatValue(
  value: number,
  category: StatCategoryId,
  locale: "en" | "id"
): string {
  const meta = STAT_CATEGORIES[category];
  const formatted =
    category === "founded"
      ? String(Math.round(value))
      : Math.round(value).toLocaleString(locale === "id" ? "id-ID" : "en-US");
  const unit = locale === "id" ? meta.unitId : meta.unitEn;
  return unit ? `${formatted} ${unit}` : formatted;
}

export const STAT_ENTRIES: readonly StatEntry[] = [
  // ================ POPULATIONS (Millions, rounded & distinct) ================
  { token: "s01", category: "pop", nameEn: "India", nameId: "India", subEn: "South Asia", subId: "Asia Selatan", value: 1441, noteEn: "Surpassed China as Earth's most populous country.", noteId: "Negara dengan penduduk terbanyak di Bumi." },
  { token: "s02", category: "pop", nameEn: "China", nameId: "Tiongkok", subEn: "East Asia", subId: "Asia Timur", value: 1410, noteEn: "Home to megacities Shanghai, Beijing, and Shenzhen.", noteId: "Memiliki megakota Shanghai, Beijing, dan Shenzhen." },
  { token: "s03", category: "pop", nameEn: "United States", nameId: "Amerika Serikat", subEn: "North America", subId: "Amerika Utara", value: 336, noteEn: "Third most populous nation worldwide.", noteId: "Negara berpenduduk terbanyak ketiga di dunia." },
  { token: "s04", category: "pop", nameEn: "Indonesia", nameId: "Indonesia", subEn: "Southeast Asia", subId: "Asia Tenggara", value: 281, noteEn: "4th most populous — over half live on Java!", noteId: "Terbanyak ke-4 di dunia — lebih dari separuh tinggal di Jawa!" },
  { token: "s05", category: "pop", nameEn: "Pakistan", nameId: "Pakistan", subEn: "South Asia", subId: "Asia Selatan", value: 245, noteEn: "5th most populous nation on Earth.", noteId: "Negara berpenduduk terbanyak ke-5 di dunia." },
  { token: "s06", category: "pop", nameEn: "Nigeria", nameId: "Nigeria", subEn: "West Africa", subId: "Afrika Barat", value: 229, noteEn: "Most populous country on the African continent.", noteId: "Negara dengan penduduk terbanyak di benua Afrika." },
  { token: "s07", category: "pop", nameEn: "Brazil", nameId: "Brasil", subEn: "South America", subId: "Amerika Selatan", value: 212, noteEn: "Accounts for nearly half of South America's population.", noteId: "Mencakup hampir separuh penduduk Amerika Selatan." },
  { token: "s08", category: "pop", nameEn: "Mexico", nameId: "Meksiko", subEn: "North America", subId: "Amerika Utara", value: 130, noteEn: "Most populous Spanish-speaking country.", noteId: "Negara berbahasa Spanyol dengan penduduk terbanyak." },
  { token: "s09", category: "pop", nameEn: "Japan", nameId: "Jepang", subEn: "East Asia", subId: "Asia Timur", value: 124, noteEn: "Greater Tokyo alone is home to ~37 million people.", noteId: "Wilayah Tokyo Raya saja dihuni ~37 juta jiwa." },
  { token: "s10", category: "pop", nameEn: "Philippines", nameId: "Filipina", subEn: "Southeast Asia", subId: "Asia Tenggara", value: 115, noteEn: "Second most populous ASEAN nation after Indonesia.", noteId: "Terbanyak kedua di ASEAN setelah Indonesia." },
  { token: "s11", category: "pop", nameEn: "Vietnam", nameId: "Vietnam", subEn: "Southeast Asia", subId: "Asia Tenggara", value: 100, noteEn: "Crossed the 100-million milestone in 2023.", noteId: "Menembus angka 100 juta penduduk pada 2023." },
  { token: "s12", category: "pop", nameEn: "Turkey", nameId: "Turki", subEn: "Eurasia", subId: "Eurasia", value: 86, noteEn: "Bridges Europe and Asia across the Bosphorus.", noteId: "Menghubungkan benua Eropa dan Asia." },
  { token: "s13", category: "pop", nameEn: "Germany", nameId: "Jerman", subEn: "Europe", subId: "Eropa", value: 84, noteEn: "Most populous member state of the European Union.", noteId: "Negara anggota Uni Eropa dengan penduduk terbanyak." },
  { token: "s14", category: "pop", nameEn: "Thailand", nameId: "Thailand", subEn: "Southeast Asia", subId: "Asia Tenggara", value: 72, noteEn: "Popularly dubbed the 'Land of Smiles'.", noteId: "Terkenal dengan julukan 'Negeri Gajah Putih'." },
  { token: "s15", category: "pop", nameEn: "South Korea", nameId: "Korea Selatan", subEn: "East Asia", subId: "Asia Timur", value: 52, noteEn: "Nearly half live in the Seoul metropolitan area.", noteId: "Hampir separuhnya tinggal di area metropolitan Seoul." },
  { token: "s16", category: "pop", nameEn: "Canada", nameId: "Kanada", subEn: "North America", subId: "Amerika Utara", value: 41, noteEn: "Huge territory, yet smaller population than California or Spain!", noteId: "Wilayah sangat luas namun penduduknya sekitar 41 juta jiwa!" },
  { token: "s17", category: "pop", nameEn: "Malaysia", nameId: "Malaysia", subEn: "Southeast Asia", subId: "Asia Tenggara", value: 35, noteEn: "Spans Peninsular Malaysia and East Malaysia on Borneo.", noteId: "Membentang dari Semenanjung Malaya hingga Kalimantan." },
  { token: "s18", category: "pop", nameEn: "Australia", nameId: "Australia", subEn: "Oceania", subId: "Oseania", value: 27, noteEn: "A continent-sized country with only ~27 million people!", noteId: "Sebesar benua, namun hanya dihuni sekitar 27 juta orang!" },
  { token: "s19", category: "pop", nameEn: "Singapore", nameId: "Singapura", subEn: "Southeast Asia", subId: "Asia Tenggara", value: 6, noteEn: "One of the most densely populated city-states on Earth.", noteId: "Salah satu negara kota terpadat di dunia." },

  // ================ LANDMARK HEIGHTS (Meters, distinct) ================
  { token: "s20", category: "height", nameEn: "Burj Khalifa", nameId: "Burj Khalifa", subEn: "Dubai, UAE", subId: "Dubai, UEA", value: 828, noteEn: "World's tallest skyscraper since 2009.", noteId: "Gedung tertinggi di dunia sejak 2009." },
  { token: "s21", category: "height", nameEn: "Merdeka 118", nameId: "Merdeka 118", subEn: "Kuala Lumpur, Malaysia", subId: "Kuala Lumpur, Malaysia", value: 679, noteEn: "World's second-tallest building!", noteId: "Gedung tertinggi kedua di dunia!" },
  { token: "s22", category: "height", nameEn: "Tokyo Skytree", nameId: "Tokyo Skytree", subEn: "Tokyo, Japan", subId: "Tokyo, Jepang", value: 634, noteEn: "World's tallest broadcasting tower.", noteId: "Menara siaran tertinggi di dunia." },
  { token: "s23", category: "height", nameEn: "Shanghai Tower", nameId: "Shanghai Tower", subEn: "Shanghai, China", subId: "Shanghai, Tiongkok", value: 632, noteEn: "Features twisting aerodynamic glass facade.", noteId: "Memiliki desain fasad kaca berpilin." },
  { token: "s24", category: "height", nameEn: "CN Tower", nameId: "Menara CN", subEn: "Toronto, Canada", subId: "Toronto, Kanada", value: 553, noteEn: "Tallest free-standing structure in the Western Hemisphere.", noteId: "Struktur berdiri bebas tertinggi di belahan bumi barat." },
  { token: "s25", category: "height", nameEn: "Taipei 101", nameId: "Taipei 101", subEn: "Taipei, Taiwan", subId: "Taipei, Taiwan", value: 508, noteEn: "Held the world's tallest building title from 2004–2009.", noteId: "Pemegang rekor gedung tertinggi dunia 2004–2009." },
  { token: "s26", category: "height", nameEn: "Petronas Towers", nameId: "Menara Petronas", subEn: "Kuala Lumpur, Malaysia", subId: "Kuala Lumpur, Malaysia", value: 452, noteEn: "World's tallest twin towers.", noteId: "Menara kembar tertinggi di dunia." },
  { token: "s27", category: "height", nameEn: "Empire State Building", nameId: "Empire State Building", subEn: "New York, USA", subId: "New York, AS", value: 443, noteEn: "102-story Art Deco icon completed in just 410 days.", noteId: "Ikon Art Deco 102 lantai, selesai hanya dalam 410 hari." },
  { token: "s28", category: "height", nameEn: "Autograph Tower", nameId: "Autograph Tower", subEn: "Jakarta, Indonesia", subId: "Jakarta, Indonesia", value: 383, noteEn: "Tallest skyscraper in Indonesia and the Southern Hemisphere!", noteId: "Gedung tertinggi di Indonesia & belahan bumi selatan!" },
  { token: "s29", category: "height", nameEn: "Eiffel Tower", nameId: "Menara Eiffel", subEn: "Paris, France", subId: "Paris, Prancis", value: 330, noteEn: "Includes its broadcast antenna tip added in 2022.", noteId: "Termasuk antena siaran di puncaknya." },
  { token: "s30", category: "height", nameEn: "Space Needle", nameId: "Space Needle", subEn: "Seattle, USA", subId: "Seattle, AS", value: 184, noteEn: "Iconic 1962 World's Fair observation tower.", noteId: "Menara observasi ikonik sejak 1962." },
  { token: "s31", category: "height", nameEn: "Great Pyramid of Giza", nameId: "Piramida Giza", subEn: "Giza, Egypt", subId: "Giza, Mesir", value: 139, noteEn: "Originally stood ~146.6 m before casing stones wore away.", noteId: "Tinggi awalnya ~146,6 m saat pertama dibangun." },
  { token: "s32", category: "height", nameEn: "Monas (Jakarta)", nameId: "Monas (Jakarta)", subEn: "Jakarta, Indonesia", subId: "Jakarta, Indonesia", value: 132, noteEn: "Crowned with a bronze flame layered in pure gold.", noteId: "Berpuncak lidah api berlapis emas murni." },
  { token: "s33", category: "height", nameEn: "Big Ben", nameId: "Big Ben", subEn: "London, UK", subId: "London, Inggris", value: 96, noteEn: "Officially Elizabeth Tower at Westminster.", noteId: "Nama resminya Elizabeth Tower di Westminster." },
  { token: "s34", category: "height", nameEn: "Statue of Liberty", nameId: "Patung Liberty", subEn: "New York, USA", subId: "New York, AS", value: 93, noteEn: "Measured from ground base to the tip of her torch.", noteId: "Diukur dari dasar tugu hingga ujung obornya." },
  { token: "s35", category: "height", nameEn: "Taj Mahal", nameId: "Taj Mahal", subEn: "Agra, India", subId: "Agra, India", value: 73, noteEn: "Surprisingly shorter than the Statue of Liberty!", noteId: "Ternyata lebih pendek dari Patung Liberty!" },
  { token: "s36", category: "height", nameEn: "Leaning Tower of Pisa", nameId: "Menara Pisa", subEn: "Pisa, Italy", subId: "Pisa, Italia", value: 57, noteEn: "Stands ~55.8 m on its low side and ~56.7 m on its high side.", noteId: "Tingginya sekitar 56–57 m di sisi miring dan tingginya." },

  // ================ MOUNTAINS (Meters ASL, distinct) ================
  { token: "s37", category: "mountain", nameEn: "Mount Everest", nameId: "Gunung Everest", subEn: "Nepal / Tibet", subId: "Nepal / Tibet", value: 8849, noteEn: "Highest point on Earth above sea level.", noteId: "Titik tertinggi di Bumi di atas permukaan laut." },
  { token: "s38", category: "mountain", nameEn: "K2", nameId: "Gunung K2", subEn: "Pakistan / China", subId: "Pakistan / Tiongkok", value: 8611, noteEn: "Nicknamed the 'Savage Mountain' in the Karakoram.", noteId: "Puncak tertinggi kedua di dunia." },
  { token: "s39", category: "mountain", nameEn: "Aconcagua", nameId: "Aconcagua", subEn: "Argentina", subId: "Argentina", value: 6961, noteEn: "Highest peak outside of Asia!", noteId: "Puncak gunung tertinggi di luar benua Asia!" },
  { token: "s40", category: "mountain", nameEn: "Denali", nameId: "Gunung Denali", subEn: "Alaska, USA", subId: "Alaska, AS", value: 6190, noteEn: "Highest peak in North America.", noteId: "Puncak tertinggi di Amerika Utara." },
  { token: "s41", category: "mountain", nameEn: "Mount Kilimanjaro", nameId: "Gunung Kilimanjaro", subEn: "Tanzania", subId: "Tanzania", value: 5895, noteEn: "Africa's highest peak and tallest free-standing mountain.", noteId: "Puncak tertinggi di benua Afrika." },
  { token: "s42", category: "mountain", nameEn: "Puncak Jaya", nameId: "Puncak Jaya (Carstensz)", subEn: "Papua, Indonesia", subId: "Papua, Indonesia", value: 4884, noteEn: "Indonesia's highest peak & tallest island peak on Earth!", noteId: "Puncak tertinggi di Indonesia & tertinggi di pulau mana pun!" },
  { token: "s43", category: "mountain", nameEn: "Mont Blanc", nameId: "Mont Blanc", subEn: "France / Italy", subId: "Prancis / Italia", value: 4806, noteEn: "Highest mountain in the Alps.", noteId: "Gunung tertinggi di Pegunungan Alpen." },
  { token: "s44", category: "mountain", nameEn: "Mount Kinabalu", nameId: "Gunung Kinabalu", subEn: "Sabah, Malaysia", subId: "Sabah, Malaysia", value: 4095, noteEn: "Tallest peak on Borneo island.", noteId: "Puncak tertinggi di Pulau Kalimantan (Borneo)." },
  { token: "s45", category: "mountain", nameEn: "Mount Kerinci", nameId: "Gunung Kerinci", subEn: "Sumatra, Indonesia", subId: "Sumatra, Indonesia", value: 3805, noteEn: "Tallest volcano in Indonesia — higher than Mt. Fuji!", noteId: "Gunung berapi tertinggi di Indonesia — lebih tinggi dari Fuji!" },
  { token: "s46", category: "mountain", nameEn: "Mount Fuji", nameId: "Gunung Fuji", subEn: "Japan", subId: "Jepang", value: 3776, noteEn: "Japan's iconic snow-capped stratovolcano.", noteId: "Gunung tertinggi dan paling ikonik di Jepang." },
  { token: "s47", category: "mountain", nameEn: "Mount Rinjani", nameId: "Gunung Rinjani", subEn: "Lombok, Indonesia", subId: "Lombok, Indonesia", value: 3726, noteEn: "Famous for crater lake Segara Anak.", noteId: "Terkenal dengan danau kawah Segara Anak." },
  { token: "s48", category: "mountain", nameEn: "Mount Semeru", nameId: "Gunung Semeru", subEn: "East Java, Indonesia", subId: "Jawa Timur, Indonesia", value: 3676, noteEn: "Highest peak on the island of Java (Mahameru).", noteId: "Puncak tertinggi di Pulau Jawa (Mahameru)." },
  { token: "s49", category: "mountain", nameEn: "Mount Bromo", nameId: "Gunung Bromo", subEn: "East Java, Indonesia", subId: "Jawa Timur, Indonesia", value: 2329, noteEn: "Beloved sunrise volcano inside Tengger caldera.", noteId: "Gunung wisata matahari terbit paling populer di Jawa." },

  // ================ ANIMAL TOP SPEEDS (km/h, distinct) ================
  { token: "s50", category: "speed", nameEn: "Peregrine Falcon", nameId: "Elang Peregrine", subEn: "Hunting Dive", subId: "Menukik di Udara", value: 389, noteEn: "Fastest animal on planet Earth in a steep dive!", noteId: "Hewan tercepat di Bumi saat menukik!" },
  { token: "s51", category: "speed", nameEn: "Cheetah", nameId: "Cheetah", subEn: "Land Sprint", subId: "Lari Darat", value: 120, noteEn: "Fastest land mammal — 0 to 100 km/h in ~3 seconds!", noteId: "Mamalia darat tercepat — 0 ke 100 km/jam dalam ~3 detik!" },
  { token: "s52", category: "speed", nameEn: "Sailfish", nameId: "Ikan Layaran", subEn: "Ocean Burst", subId: "Berenang di Laut", value: 110, noteEn: "Among the very fastest swimmers in the ocean.", noteId: "Salah satu perenang tercepat di samudra." },
  { token: "s53", category: "speed", nameEn: "Pronghorn Antelope", nameId: "Antelop Pronghorn", subEn: "North America", subId: "Amerika Utara", value: 88, noteEn: "Second fastest land animal with huge endurance.", noteId: "Hewan darat tercepat kedua dengan stamina luar biasa." },
  { token: "s54", category: "speed", nameEn: "African Lion", nameId: "Singa Afrika", subEn: "Short Burst", subId: "Kejaran Singkat", value: 80, noteEn: "Hits ~80 km/h in short explosive ambushes.", noteId: "Bisa menembus ~80 km/jam dalam sergapan singkat." },
  { token: "s55", category: "speed", nameEn: "Greyhound", nameId: "Anjing Greyhound", subEn: "Sprint Dog", subId: "Anjing Balap", value: 72, noteEn: "Fastest breed of domestic dog.", noteId: "Ras anjing peliharaan tercepat di dunia." },
  { token: "s56", category: "speed", nameEn: "Ostrich", nameId: "Burung Unta", subEn: "Flightless Runner", subId: "Burung Pelari", value: 70, noteEn: "Fastest two-legged runner on Earth!", noteId: "Makhluk berkaki dua tercepat di darat!" },
  { token: "s57", category: "speed", nameEn: "Great White Shark", nameId: "Hiu Putih Besar", subEn: "Ocean Sprint", subId: "Laut Lepas", value: 56, noteEn: "Can breach completely out of water at peak speed.", noteId: "Mampu melompat penuh keluar dari air saat berburu." },
  { token: "s58", category: "speed", nameEn: "Usain Bolt (Human)", nameId: "Usain Bolt (Manusia)", subEn: "2009 Berlin Peak", subId: "Rekor Dunia 2009", value: 45, noteEn: "Fastest human sprint ever recorded (44.72 km/h)!", noteId: "Kecepatan lari manusia tercepat sepanjang sejarah!" },
  { token: "s59", category: "speed", nameEn: "African Elephant", nameId: "Gajah Afrika", subEn: "Charging Run", subId: "Berlari Penuh", value: 40, noteEn: "Weighs 6 tons yet can outrun most casual joggers!", noteId: "Berbobot 6 ton tapi masih lebih cepat dari pelari biasa!" },
  { token: "s60", category: "speed", nameEn: "Hippopotamus", nameId: "Kuda Nil", subEn: "Land Charge", subId: "Berlari di Darat", value: 30, noteEn: "Surprisingly agile over short sprints on land.", noteId: "Ternyata jauh lebih cepat di darat daripada kelihatannya." },
  { token: "s61", category: "speed", nameEn: "Komodo Dragon", nameId: "Komodo", subEn: "Indonesia", subId: "Indonesia", value: 20, noteEn: "World's largest living lizard, native to NTT.", noteId: "Kadal terbesar di dunia, satwa endemik Indonesia." },

  // ================ STADIUM CAPACITIES (Seats, distinct) ================
  { token: "s62", category: "stadium", nameEn: "Camp Nou", nameId: "Camp Nou", subEn: "Barcelona, Spain", subId: "Barcelona, Spanyol", value: 99354, noteEn: "Historic classic capacity — largest football ground in Europe.", noteId: "Stadion sepak bola terbesar di Eropa." },
  { token: "s63", category: "stadium", nameEn: "Wembley Stadium", nameId: "Stadion Wembley", subEn: "London, England", subId: "London, Inggris", value: 90000, noteEn: "Home of the England national team & FA Cup Final.", noteId: "Markas timnas Inggris dan final Piala FA." },
  { token: "s64", category: "stadium", nameEn: "Jakarta Int'l Stadium", nameId: "Jakarta Int'l Stadium (JIS)", subEn: "Jakarta, Indonesia", subId: "Jakarta, Indonesia", value: 82000, noteEn: "Largest retractable-roof stadium in Asia!", noteId: "Stadion beratap buka-tutup terbesar di Asia!" },
  { token: "s65", category: "stadium", nameEn: "Signal Iduna Park", nameId: "Signal Iduna Park", subEn: "Dortmund, Germany", subId: "Dortmund, Jerman", value: 81365, noteEn: "Home of Borussia Dortmund's famed Yellow Wall.", noteId: "Markas Borussia Dortmund dan tribun Yellow Wall." },
  { token: "s66", category: "stadium", nameEn: "Maracanã", nameId: "Stadion Maracanã", subEn: "Rio de Janeiro, Brazil", subId: "Rio de Janeiro, Brasil", value: 78838, noteEn: "Hosted both the 1950 and 2014 World Cup finals.", noteId: "Tuan rumah final Piala Dunia 1950 dan 2014." },
  { token: "s67", category: "stadium", nameEn: "Santiago Bernabéu", nameId: "Santiago Bernabéu", subEn: "Madrid, Spain", subId: "Madrid, Spanyol", value: 78297, noteEn: "Iconic home of Real Madrid with retractable pitch.", noteId: "Markas Real Madrid dengan lapangan yang bisa disimpan." },
  { token: "s68", category: "stadium", nameEn: "Gelora Bung Karno", nameId: "Stadion GBK", subEn: "Jakarta, Indonesia", subId: "Jakarta, Indonesia", value: 77193, noteEn: "Indonesia's iconic national stadium opened in 1962.", noteId: "Stadion kebanggaan nasional Indonesia sejak 1962." },
  { token: "s69", category: "stadium", nameEn: "San Siro", nameId: "Stadion San Siro", subEn: "Milan, Italy", subId: "Milan, Italia", value: 75817, noteEn: "Shared by rivals AC Milan and Inter Milan.", noteId: "Dipakai bersama oleh AC Milan dan Inter Milan." },
  { token: "s70", category: "stadium", nameEn: "Allianz Arena", nameId: "Allianz Arena", subEn: "Munich, Germany", subId: "Munchen, Jerman", value: 75024, noteEn: "Glows glowing red across 2,760 inflated exterior panels.", noteId: "Dinding luarnya menyala merah menyala saat laga kandang." },
  { token: "s71", category: "stadium", nameEn: "Old Trafford", nameId: "Old Trafford", subEn: "Manchester, England", subId: "Manchester, Inggris", value: 74310, noteEn: "Largest club stadium in the Premier League.", noteId: "Stadion klub terbesar di Premier League." },
  { token: "s72", category: "stadium", nameEn: "Anfield", nameId: "Anfield", subEn: "Liverpool, England", subId: "Liverpool, Inggris", value: 61276, noteEn: "Expanded in 2024 with the new Anfield Road stand.", noteId: "Kapasitasnya naik melampaui 61 ribu pada 2024." },
  { token: "s73", category: "stadium", nameEn: "Parc des Princes", nameId: "Parc des Princes", subEn: "Paris, France", subId: "Paris, Prancis", value: 47929, noteEn: "Electric home fortress of Paris Saint-Germain.", noteId: "Markas penuh atmosfer milik Paris Saint-Germain." },

  // ================ FOUNDED / LAUNCH YEARS (Distinct) ================
  { token: "s74", category: "founded", nameEn: "Coca-Cola", nameId: "Coca-Cola", subEn: "Beverage Brand", subId: "Merek Minuman", value: 1886, noteEn: "Invented in Atlanta, Georgia — older than the Eiffel Tower!", noteId: "Lebih tua dari Menara Eiffel!" },
  { token: "s75", category: "founded", nameEn: "Nintendo", nameId: "Nintendo", subEn: "Gaming Company", subId: "Perusahaan Gim", value: 1889, noteEn: "Founded as a handmade Hanafuda playing card shop in Kyoto!", noteId: "Awalnya pabrik kartu mainan Hanafuda di Kyoto!" },
  { token: "s76", category: "founded", nameEn: "Real Madrid", nameId: "Real Madrid", subEn: "Football Club", subId: "Klub Sepak Bola", value: 1902, noteEn: "Founded on March 6, 1902 in Madrid.", noteId: "Didirikan pada 6 Maret 1902 di Madrid." },
  { token: "s77", category: "founded", nameEn: "LEGO", nameId: "LEGO", subEn: "Toy Brand", subId: "Merek Mainan", value: 1932, noteEn: "Began as a wooden toy workshop in Billund, Denmark.", noteId: "Bermula dari bengkel mainan kayu di Denmark." },
  { token: "s78", category: "founded", nameEn: "McDonald's", nameId: "McDonald's", subEn: "Restaurant Chain", subId: "Restoran Cepat Saji", value: 1940, noteEn: "Started in San Bernardino, California.", noteId: "Dimulai di San Bernardino, California." },
  { token: "s79", category: "founded", nameEn: "Adidas", nameId: "Adidas", subEn: "Sportswear", subId: "Olahraga", value: 1949, noteEn: "Registered by Adolf 'Adi' Dassler in Germany.", noteId: "Didirikan oleh Adolf 'Adi' Dassler di Jerman." },
  { token: "s80", category: "founded", nameEn: "NASA", nameId: "NASA", subEn: "Space Agency", subId: "Badan Antariksa", value: 1958, noteEn: "Formed in July 1958 during the Space Race.", noteId: "Didirikan pada Juli 1958 di era Perlombaan Antariksa." },
  { token: "s81", category: "founded", nameEn: "Nike", nameId: "Nike", subEn: "Sportswear", subId: "Olahraga", value: 1964, noteEn: "Originally launched as 'Blue Ribbon Sports'.", noteId: "Awalnya bernama 'Blue Ribbon Sports'." },
  { token: "s82", category: "founded", nameEn: "Microsoft", nameId: "Microsoft", subEn: "Tech Giant", subId: "Teknologi", value: 1975, noteEn: "Founded one year before Apple!", noteId: "Berdiri satu tahun lebih awal dari Apple!" },
  { token: "s83", category: "founded", nameEn: "Apple", nameId: "Apple", subEn: "Tech Giant", subId: "Teknologi", value: 1976, noteEn: "Founded on April 1, 1976 in California.", noteId: "Didirikan pada 1 April 1976 di California." },
  { token: "s84", category: "founded", nameEn: "Netflix", nameId: "Netflix", subEn: "Streaming", subId: "Streaming", value: 1997, noteEn: "Started as a DVD-by-mail rental service — older than Google!", noteId: "Berawal dari rental DVD pos — lebih tua dari Google!" },
  { token: "s85", category: "founded", nameEn: "Google", nameId: "Google", subEn: "Search & Tech", subId: "Teknologi", value: 1998, noteEn: "Founded by Larry Page & Sergey Brin at Stanford.", noteId: "Didirikan Larry Page & Sergey Brin pada 1998." },
  { token: "s86", category: "founded", nameEn: "YouTube", nameId: "YouTube", subEn: "Video Platform", subId: "Platform Video", value: 2005, noteEn: "Launched on Valentine's Day, Feb 14, 2005.", noteId: "Diluncurkan pada 14 Februari 2005." },
  { token: "s87", category: "founded", nameEn: "Spotify", nameId: "Spotify", subEn: "Music Streaming", subId: "Streaming Musik", value: 2006, noteEn: "Founded in Stockholm, Sweden.", noteId: "Didirikan di Stockholm, Swedia." },
  { token: "s88", category: "founded", nameEn: "First iPhone", nameId: "iPhone Pertama", subEn: "Smartphone", subId: "Ponsel Pintar", value: 2007, noteEn: "Released June 29, 2007.", noteId: "Dirilis pada 29 Juni 2007." },
  { token: "s89", category: "founded", nameEn: "Minecraft", nameId: "Minecraft", subEn: "Video Game", subId: "Video Game", value: 2009, noteEn: "First public classic build dropped May 2009.", noteId: "Versi publik pertama muncul Mei 2009." },
  { token: "s90", category: "founded", nameEn: "Instagram", nameId: "Instagram", subEn: "Social App", subId: "Media Sosial", value: 2010, noteEn: "Same year Gojek was founded in Jakarta!", noteId: "Tahun yang sama Gojek didirikan di Jakarta!" },
  { token: "s91", category: "founded", nameEn: "Discord", nameId: "Discord", subEn: "Chat App", subId: "Aplikasi Chat", value: 2015, noteEn: "Launched in May 2015 for gaming communities.", noteId: "Diluncurkan pada Mei 2015." },
  { token: "s92", category: "founded", nameEn: "TikTok", nameId: "TikTok", subEn: "Social Video", subId: "Video Sosial", value: 2016, noteEn: "Originated as Douyin in September 2016.", noteId: "Diluncurkan pertama kali pada September 2016." },
];
