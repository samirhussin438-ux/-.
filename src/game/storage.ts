import { createDefaultSave, createInitialAchievements, createInitialTasks, PRODUCT_LIST } from './catalog';
import { GameSaveState } from './types';

const STORAGE_KEY = 'dukhan_al_lail_save_v1';

export function hasSavedGame(): boolean {
  try {
    return Boolean(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return false;
  }
}

export function loadGameState(): GameSaveState {
  const defaults = createDefaultSave();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GameSaveState>;

    const savedVersion = Number(parsed.version) || 1;
    const stock = { ...defaults.stock, ...(parsed.stock || {}) };
    const retailPrices = { ...defaults.retailPrices, ...(parsed.retailPrices || {}) };
    for (const p of PRODUCT_LIST) {
      if (typeof stock[p.id] !== 'number' || Number.isNaN(stock[p.id])) {
        stock[p.id] = p.starterStock;
      }
      if (typeof retailPrices[p.id] !== 'number' || Number.isNaN(retailPrices[p.id])) {
        retailPrices[p.id] = p.baseRetailPrice;
      } else {
        retailPrices[p.id] = Math.min(p.maxRetailPrice, Math.max(p.minRetailPrice, Math.round(retailPrices[p.id])));
      }
    }
    if (savedVersion < 3) {
      retailPrices.loose_tobacco = 3;
      retailPrices.green_cig = 1;
    }
    if (savedVersion < 4) {
      stock.loose_tobacco = 0;
      stock.green_cig = 0;
    }

    // Merge new tasks & achievements if upgrading from v1 save
    const defaultTasks = createInitialTasks();
    const existingTasks = Array.isArray(parsed.tasks) ? parsed.tasks : [];
    const mergedTasks = defaultTasks.map((dt) => {
      const found = existingTasks.find((et) => et.id === dt.id);
      return found ? { ...dt, ...found } : dt;
    });

    const defaultAch = createInitialAchievements();
    const existingAch = Array.isArray(parsed.achievements) ? parsed.achievements : [];
    const mergedAch = defaultAch.map((da) => {
      const found = existingAch.find((ea) => ea.id === da.id);
      return found ? { ...da, ...found } : da;
    });

    const shopLevel = Math.min(6, Math.max(1, Number(parsed.shopLevel) || 1)) as GameSaveState['shopLevel'];

    return {
      ...defaults,
      ...parsed,
      version: 4,
      shopLevel,
      rivalLevel: Math.min(6, Math.max(1, Number(parsed.rivalLevel) || shopLevel)),
      qualityScore: typeof parsed.qualityScore === 'number' ? parsed.qualityScore : 0.25,
      staffSalesCount: typeof parsed.staffSalesCount === 'number' ? parsed.staffSalesCount : 0,
      balances: {
        ...defaults.balances,
        ...(parsed.balances || {}),
      },
      stock,
      retailPrices,
      tasks: mergedTasks,
      achievements: mergedAch,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions.slice(0, 45) : defaults.transactions,
    };
  } catch {
    return defaults;
  }
}

export function saveGameState(state: GameSaveState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearGameState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
