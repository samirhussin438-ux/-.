export type ProductId =
  | 'plus_papers'
  | 'karelia_royal'
  | 'karelia_red'
  | 'imperial_pack'
  | 'rolling_box'
  | 'filters'
  | 'loose_tobacco'
  | 'green_cig'
  | 'molokhia'
  | 'charcoal_box'
  | 'bug_drops';

export interface ProductDef {
  id: ProductId;
  name: string;
  shortName: string;
  description: string;
  wholesalePrice: number;
  baseRetailPrice: number;
  minRetailPrice: number;
  maxRetailPrice: number;
  starterStock: number;
  bundleSize: number;
  unlockLevel: ShopLevel;
  accentHex: string;
  category: 'tobacco' | 'market' | 'novelty';
}

export type ShopLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface ShopUpgradeDef {
  level: ShopLevel;
  title: string;
  subtitle: string;
  cost: number;
  dailyRent: number;
  features: string[];
  customerSpeedBonus: number;
  reputationBonus: number;
  maxQueue: number;
  hasStaff: number;
  branchPassiveIncome: number;
}

export type SupplierId = 'abu_saeed' | 'haj_karim';

export interface SupplierDef {
  id: SupplierId;
  name: string;
  tagline: string;
  priceMultiplier: number;
  qualityLabel: string;
  qualityRepBonus: number;
  accentHex: string;
}

export type CustomerArchetype = 'hurried' | 'haggler' | 'storyteller' | 'elder' | 'rival_visit';

export type PaymentMethod = 'cash' | 'bop' | 'jawwal' | 'palpay';

export interface PaymentMethodDef {
  id: PaymentMethod;
  name: string;
  shortLabel: string;
  brandColor: string;
  logoPath?: string;
  note: string;
}

export interface OrderItem {
  productId: ProductId;
  qty: number;
  unitPrice: number;
}

export interface ActiveCustomerOrder {
  customerId: string;
  name: string;
  archetype: CustomerArchetype;
  archetypeLabel: string;
  greeting: string;
  quirkLine: string;
  items: OrderItem[];
  totalAmount: number;
  offeredAmount: number;
  preferredPayment: PaymentMethod;
  patienceRatio: number; // 0..1
  tipIfFast: number;
  baseTip: number;
  canHaggle: boolean;
  haggleResolved: boolean;
  haggleAcceptedPrice: number | null;
}

export interface SpeechBubblePoint {
  id: string;
  speaker: string;
  text: string;
  screenX: number; // 0..100 %
  screenY: number; // 0..100 %
  accent: string;
}

export interface RandomEventChoice {
  id: string;
  label: string;
  hint: string;
}

export interface RandomEventDef {
  id: string;
  title: string;
  description: string;
  speaker: string;
  choices: [RandomEventChoice, RandomEventChoice];
}

export interface DayReportSummary {
  day: number;
  salesCount: number;
  revenue: number;
  expenses: number;
  rentPaid: number;
  branchBonus: number;
  netProfit: number;
  reputation: number;
  rivalLevel: number;
  closingNote: string;
}

export interface TransactionRecord {
  id: string;
  day: number;
  timeText: string;
  kind: 'sale' | 'restock' | 'upgrade' | 'reward' | 'event' | 'rent' | 'staff';
  label: string;
  amount: number; // positive income, negative expense
  method: PaymentMethod;
}

export interface DailyTaskState {
  id: string;
  title: string;
  description: string;
  target: number;
  progress: number;
  reward: number;
  claimed: boolean;
}

export interface AchievementState {
  id: string;
  title: string;
  unlocked: boolean;
}

export interface BalancesState {
  cash: number;
  bop: number;
  jawwal: number;
  palpay: number;
}

export interface GameSaveState {
  version: number;
  day: number;
  gameMinutes: number; // 480 (08:00) .. 1410 (23:30)
  shopLevel: ShopLevel;
  rivalLevel: number;
  reputation: number; // 1.0 .. 5.0
  qualityScore: number; // 0..1 boosted by Haj Karim supplies
  balances: BalancesState;
  stock: Record<ProductId, number>;
  retailPrices: Record<ProductId, number>;
  transactions: TransactionRecord[];
  dailySalesCount: number;
  totalSalesCount: number;
  dailyRevenue: number;
  dailyExpenses: number;
  hagglesWon: number;
  staffSalesCount: number;
  tasks: DailyTaskState[];
  achievements: AchievementState[];
  muted: boolean;
}

export type InteractTargetType = 'customer' | 'stall' | 'supplier' | 'rival' | null;

export interface InteractPrompt {
  type: InteractTargetType;
  label: string;
  targetId?: string;
}

export interface MiniMapPoint {
  id: string;
  x: number;
  z: number;
  kind: 'player' | 'stall' | 'supplier' | 'rival' | 'customer' | 'branch' | 'pickup';
  label?: string;
}

export interface ToastNotice {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'warning';
}

export interface RivalBanner {
  speaker: string;
  line: string;
}

export interface HudSnapshot {
  started: boolean;
  day: number;
  timeText: string;
  isNight: boolean;
  powerOut: boolean;
  powerOutSecondsLeft: number;
  shopLevel: ShopLevel;
  rivalLevel: number;
  reputation: number;
  qualityScore: number;
  dailyRent: number;
  balances: BalancesState;
  totalMoney: number;
  stock: Record<ProductId, number>;
  retailPrices: Record<ProductId, number>;
  dailySalesCount: number;
  totalSalesCount: number;
  dailyRevenue: number;
  dailyExpenses: number;
  staffSalesCount: number;
  transactions: TransactionRecord[];
  tasks: DailyTaskState[];
  achievements: AchievementState[];
  queueCount: number;
  muted: boolean;
  interactPrompt: InteractPrompt;
  activeOrder: ActiveCustomerOrder | null;
  activeEvent: RandomEventDef | null;
  dayReport: DayReportSummary | null;
  rivalDialog: RivalBanner | null;
  supplierOpen: boolean;
  toast: ToastNotice | null;
  miniMap: MiniMapPoint[];
  speechBubbles: SpeechBubblePoint[];
  playerYaw: number;
  crafting: CraftingHudState | null;
}

export type CraftFlavorOption = 'none' | 'mint_cheap' | 'premium_gold';

export interface CraftingHudState {
  productId: 'loose_tobacco' | 'green_cig';
  label: string;
  progress: number; // 0..1
  yieldQty: number;
  usedPaper: boolean;
}
