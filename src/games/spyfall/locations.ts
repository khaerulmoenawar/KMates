export interface SpyfallLocation {
  name: string;
  roles: string[];
}

/**
 * 28 clean, iconic, public-safe tabletop locations with thematic roles for Spyfall.
 */
export const SPYFALL_LOCATIONS: SpyfallLocation[] = [
  {
    name: "Submarine",
    roles: ["Captain", "Sonar Operator", "Navigator", "Torpedo Tech", "Chef", "Medic", "Chief Engineer"],
  },
  {
    name: "Space Station",
    roles: ["Commander", "Flight Engineer", "Astrobotanist", "Pilot", "Flight Surgeon", "Comms Officer", "Space Tourist"],
  },
  {
    name: "Grand Hotel",
    roles: ["Concierge", "Bellhop", "Executive Chef", "VIP Guest", "Housekeeper", "Bartender", "Security Chief"],
  },
  {
    name: "Polar Research Base",
    roles: ["Glaciologist", "Meteorologist", "Expedition Leader", "Radio Operator", "Mechanic", "Medic", "Wildlife Photographer"],
  },
  {
    name: "Ocean Liner",
    roles: ["Captain", "Cruise Director", "Lounge Pianist", "Deckhand", "Passenger", "Sommelier", "Lifeboat Inspector"],
  },
  {
    name: "Movie Studio",
    roles: ["Director", "Stunt Double", "Camera Operator", "Lead Actor", "Makeup Artist", "Boom Operator", "Screenwriter"],
  },
  {
    name: "Art Museum",
    roles: ["Curator", "Art Restorer", "Security Guard", "Tour Guide", "Art Critic", "Collector", "Ticket Clerk"],
  },
  {
    name: "Express Train",
    roles: ["Conductor", "Locomotive Driver", "Dining Car Waiter", "Ticket Inspector", "Sleeper Passenger", "Porter", "Travel Writer"],
  },
  {
    name: "Hospital",
    roles: ["Surgeon", "Triage Nurse", "Pharmacist", "Paramedic", "Radiologist", "Patient", "Intern"],
  },
  {
    name: "Central Bank",
    roles: ["Branch Manager", "Teller", "Vault Guard", "Loan Officer", "Armored Driver", "Auditor", "Account Holder"],
  },
  {
    name: "University Campus",
    roles: ["Professor", "Graduate Student", "Dean", "Librarian", "Lab Assistant", "Exchange Student", "Groundskeeper"],
  },
  {
    name: "Theater",
    roles: ["Stage Manager", "Lead Performer", "Lighting Designer", "Usher", "Costume Designer", "Orchestra Conductor", "Critic"],
  },
  {
    name: "International Airport",
    roles: ["Pilot", "Air Traffic Controller", "Gate Agent", "Customs Officer", "Baggage Handler", "Frequent Flyer", "Duty-Free Clerk"],
  },
  {
    name: "Ski Resort",
    roles: ["Ski Instructor", "Lift Operator", "Mountain Patrol", "Lodge Barista", "Snowboarder", "Equipment Tech", "Resort Photographer"],
  },
  {
    name: "Botanical Garden",
    roles: ["Head Botanist", "Greenhouse Keeper", "Landscape Architect", "Tour Guide", "Sketch Artist", "Beekeeper", "Visitor"],
  },
  {
    name: "Mountain Observatory",
    roles: ["Astronomer", "Telescope Engineer", "Data Analyst", "Night Custodian", "Visiting Scholar", "Astrophotographer", "Intern"],
  },
  {
    name: "Harbor Fish Market",
    roles: ["Auctioneer", "Trawler Captain", "Fishmonger", "Restaurant Buyer", "Ice Supplier", "Dock Inspector", "Food Blogger"],
  },
  {
    name: "Jazz Club",
    roles: ["Saxophonist", "Double Bassist", "Vocalist", "Club Owner", "Mixologist", "Sound Engineer", "Regular Patron"],
  },
  {
    name: "Medieval Castle",
    roles: ["Monarch", "Royal Guard", "Blacksmith", "Court Musician", "Archivist", "Falconer", "Herald"],
  },
  {
    name: "Pirate Galleon",
    roles: ["Captain", "Quartermaster", "Lookout", "Navigator", "Ship Carpenter", "Cook", "Stowaway"],
  },
  {
    name: "Amusement Park",
    roles: ["Ride Operator", "Mascot Performer", "Cotton Candy Vendor", "Safety Mechanic", "Park Photographer", "Guest", "Prize Booth Host"],
  },
  {
    name: "Artisan Bakery",
    roles: ["Head Baker", "Pastry Chef", "Barista", "Delivery Cyclist", "Apprentice", "Food Critic", "Morning Regular"],
  },
  {
    name: "Wildlife Sanctuary",
    roles: ["Veterinarian", "Park Ranger", "Zookeeper", "Conservationist", "Tour Driver", "Documentary Filmer", "Volunteer"],
  },
  {
    name: "Grand Casino",
    roles: ["Card Dealer", "Pit Boss", "Security Watcher", "High Roller", "Cocktail Server", "Cashier", "Magician"],
  },
  {
    name: "Circus Big Top",
    roles: ["Ringmaster", "Trapeze Artist", "Juggler", "Acrobat", "Ticket Seller", "Bandleader", "Stagehand"],
  },
  {
    name: "Lighthouse",
    roles: ["Head Keeper", "Supply Boat Pilot", "Marine Biologist", "Weather Observer", "Radio Technician", "Historian", "Lost Sailor"],
  },
  {
    name: "Archaeology Dig",
    roles: ["Lead Archaeologist", "Surveyor", "Conservator", "Excavator", "Photographer", "Museum Sponsor", "Local Guide"],
  },
  {
    name: "Culinary Academy",
    roles: ["Master Chef", "Sous Chef", "Sommelier Instructor", "Pastry Student", "Kitchen Porter", "Judge", "Recipe Editor"],
  },
];
