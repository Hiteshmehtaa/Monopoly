const GO_SALARY = 200;
const JAIL_POSITION = 10;
const GOTO_JAIL_POSITION = 30;
const STARTING_CASH = 1500;
const JAIL_FINE = 50;

const BOARD_TILES = [
  { index: 0, type: "go", name: "GO" },
  { index: 1, type: "property", name: "Mediterranean Avenue", color: "brown", price: 60, rent: [2, 10, 30, 90, 160, 250], houseCost: 50 },
  { index: 2, type: "community_chest", name: "Community Chest" },
  { index: 3, type: "property", name: "Baltic Avenue", color: "brown", price: 60, rent: [4, 20, 60, 180, 320, 450], houseCost: 50 },
  { index: 4, type: "tax", name: "Income Tax", amount: 200 },
  { index: 5, type: "railroad", name: "Reading Railroad", price: 200 },
  { index: 6, type: "property", name: "Oriental Avenue", color: "light_blue", price: 100, rent: [6, 30, 90, 270, 400, 550], houseCost: 50 },
  { index: 7, type: "chance", name: "Chance" },
  { index: 8, type: "property", name: "Vermont Avenue", color: "light_blue", price: 100, rent: [6, 30, 90, 270, 400, 550], houseCost: 50 },
  { index: 9, type: "property", name: "Connecticut Avenue", color: "light_blue", price: 120, rent: [8, 40, 100, 300, 450, 600], houseCost: 50 },
  { index: 10, type: "jail", name: "Jail / Just Visiting" },
  { index: 11, type: "property", name: "St. Charles Place", color: "pink", price: 140, rent: [10, 50, 150, 450, 625, 750], houseCost: 100 },
  { index: 12, type: "utility", name: "Electric Company", price: 150 },
  { index: 13, type: "property", name: "States Avenue", color: "pink", price: 140, rent: [10, 50, 150, 450, 625, 750], houseCost: 100 },
  { index: 14, type: "property", name: "Virginia Avenue", color: "pink", price: 160, rent: [12, 60, 180, 500, 700, 900], houseCost: 100 },
  { index: 15, type: "railroad", name: "Pennsylvania Railroad", price: 200 },
  { index: 16, type: "property", name: "St. James Place", color: "orange", price: 180, rent: [14, 70, 200, 550, 750, 950], houseCost: 100 },
  { index: 17, type: "community_chest", name: "Community Chest" },
  { index: 18, type: "property", name: "Tennessee Avenue", color: "orange", price: 180, rent: [14, 70, 200, 550, 750, 950], houseCost: 100 },
  { index: 19, type: "property", name: "New York Avenue", color: "orange", price: 200, rent: [16, 80, 220, 600, 800, 1000], houseCost: 100 },
  { index: 20, type: "free_parking", name: "Free Parking" },
  { index: 21, type: "property", name: "Kentucky Avenue", color: "red", price: 220, rent: [18, 90, 250, 700, 875, 1050], houseCost: 150 },
  { index: 22, type: "chance", name: "Chance" },
  { index: 23, type: "property", name: "Indiana Avenue", color: "red", price: 220, rent: [18, 90, 250, 700, 875, 1050], houseCost: 150 },
  { index: 24, type: "property", name: "Illinois Avenue", color: "red", price: 240, rent: [20, 100, 300, 750, 925, 1100], houseCost: 150 },
  { index: 25, type: "railroad", name: "B. & O. Railroad", price: 200 },
  { index: 26, type: "property", name: "Atlantic Avenue", color: "yellow", price: 260, rent: [22, 110, 330, 800, 975, 1150], houseCost: 150 },
  { index: 27, type: "property", name: "Ventnor Avenue", color: "yellow", price: 260, rent: [22, 110, 330, 800, 975, 1150], houseCost: 150 },
  { index: 28, type: "utility", name: "Water Works", price: 150 },
  { index: 29, type: "property", name: "Marvin Gardens", color: "yellow", price: 280, rent: [24, 120, 360, 850, 1025, 1200], houseCost: 150 },
  { index: 30, type: "goto_jail", name: "Go To Jail" },
  { index: 31, type: "property", name: "Pacific Avenue", color: "green", price: 300, rent: [26, 130, 390, 900, 1100, 1275], houseCost: 200 },
  { index: 32, type: "property", name: "North Carolina Avenue", color: "green", price: 300, rent: [26, 130, 390, 900, 1100, 1275], houseCost: 200 },
  { index: 33, type: "community_chest", name: "Community Chest" },
  { index: 34, type: "property", name: "Pennsylvania Avenue", color: "green", price: 320, rent: [28, 150, 450, 1000, 1200, 1400], houseCost: 200 },
  { index: 35, type: "railroad", name: "Short Line", price: 200 },
  { index: 36, type: "chance", name: "Chance" },
  { index: 37, type: "property", name: "Park Place", color: "dark_blue", price: 350, rent: [35, 175, 500, 1100, 1300, 1500], houseCost: 200 },
  { index: 38, type: "tax", name: "Luxury Tax", amount: 100 },
  { index: 39, type: "property", name: "Boardwalk", color: "dark_blue", price: 400, rent: [50, 200, 600, 1400, 1700, 2000], houseCost: 200 },
];

const CHANCE_CARDS = [
  { id: "chance_advance_go", type: "move", targetPosition: 0, collectGo: true, description: "Advance to GO" },
  { id: "chance_bank_dividend", type: "money", amount: 50, description: "Bank pays you dividend of $50" },
  { id: "chance_go_jail", type: "go_to_jail", description: "Go to Jail" },
  { id: "chance_back_three", type: "move_relative", steps: -3, description: "Go back 3 spaces" },
  { id: "chance_speeding_fine", type: "money", amount: -15, description: "Pay speeding fine of $15" },
  { id: "chance_poor_tax", type: "money", amount: -15, description: "Pay poor tax of $15" },
];

const COMMUNITY_CHEST_CARDS = [
  { id: "chest_advance_go", type: "move", targetPosition: 0, collectGo: true, description: "Advance to GO" },
  { id: "chest_bank_error", type: "money", amount: 200, description: "Bank error in your favor. Collect $200" },
  { id: "chest_doctors_fee", type: "money", amount: -50, description: "Doctor's fee. Pay $50" },
  { id: "chest_sale_stock", type: "money", amount: 50, description: "From sale of stock you get $50" },
  { id: "chest_go_jail", type: "go_to_jail", description: "Go to Jail" },
  { id: "chest_holiday_fund", type: "money", amount: 100, description: "Holiday fund matures. Collect $100" },
];

module.exports = {
  BOARD_TILES,
  CHANCE_CARDS,
  COMMUNITY_CHEST_CARDS,
  GO_SALARY,
  JAIL_POSITION,
  GOTO_JAIL_POSITION,
  STARTING_CASH,
  JAIL_FINE,
};

