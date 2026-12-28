import { useState } from 'react';
import {
  ArrowUpCircle,
  CalendarClock,
  Check,
  ClipboardList,
  Crosshair,
  Home,
  Leaf,
  MapPin,
  Package,
  ShoppingCart,
  Trophy,
  Wallet,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PAYMENT_MAP, PRODUCT_LIST, SHOP_UPGRADES, SUPPLIERS } from '../game/catalog';
import { HudSnapshot, ProductId, ShopLevel, SupplierId } from '../game/types';

export type DrawerTab = 'tasks' | 'upgrade' | 'inventory' | 'accounts' | 'map';

interface DrawerModalProps {
  tab: DrawerTab;
  onChangeTab: (tab: DrawerTab) => void;
  hud: HudSnapshot;
  isSupplier?: boolean;
  onClose: () => void;
  onBuyStock: (id: ProductId, supplierId: SupplierId) => void;
  onSetPrice: (id: ProductId, price: number) => void;
  onUpgrade: () => void;
  onClaimTask: (id: string) => void;
  onEndDay: () => void;
  onReturnToShop?: () => void;
  onCraft?: (id: 'loose_tobacco' | 'green_cig') => void;
}

const TABS: { id: DrawerTab; label: string; icon: typeof ClipboardList }[] = [
  { id: 'tasks', label: 'المهام', icon: ClipboardList },
  { id: 'upgrade', label: 'التطوير', icon: ArrowUpCircle },
  { id: 'inventory', label: 'المخزون', icon: Package },
  { id: 'accounts', label: 'الحسابات', icon: Wallet },
  { id: 'map', label: 'الخريطة', icon: MapPin },
];

export function DrawerModal({
  tab,
  onChangeTab,
  hud,
  isSupplier,
  onClose,
  onBuyStock,
  onSetPrice,
  onUpgrade,
  onClaimTask,
  onEndDay,
  onReturnToShop,
  onCraft,
}: DrawerModalProps) {
  const [supplierId, setSupplierId] = useState<SupplierId>('abu_saeed');
  const [mapZoom, setMapZoom] = useState<number>(1);
  const [mapCenter, setMapCenter] = useState<{ x: number; z: number }>({ x: 0, z: 0 });
  const activeSupplier = SUPPLIERS.find((s) => s.id === supplierId) ?? SUPPLIERS[0];
  const nextLevel = (hud.shopLevel + 1) as ShopLevel;
  const nextUpgrade = SHOP_UPGRADES.find((u) => u.level === nextLevel);
  const isMapTab = tab === 'map' && !isSupplier;
  const playerPt = hud.miniMap.find((p) => p.kind === 'player');
  const mapW = 126 / mapZoom;
  const mapH = 108 / mapZoom;
  const mapViewBox = `${mapCenter.x - mapW / 2} ${mapCenter.z - mapH / 2} ${mapW} ${mapH}`;

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/55 p-2 sm:items-center sm:p-4">
      <div
        className={`drawer-panel flex flex-col overflow-hidden rounded-2xl shadow-2xl transition-all ${
          isMapTab ? 'h-[92vh] w-full max-w-5xl' : 'max-h-[86vh] w-full max-w-xl'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#f0d6b0]/15 px-4 py-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#fff4dc]">
              {isSupplier ? 'التوريد — اختر المورد' : 'إدارة دخان الليل'}
            </h2>
            <p className="tabular-nums text-xs text-[#cbb89e]">
              الرصيد: {hud.totalMoney} ₪ · مستوى {hud.shopLevel}/6 · اليوم {hud.day}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق القائمة"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#352921] text-[#e7d6bd] hover:bg-[#46362c]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Bar */}
        {!isSupplier && (
          <div className="flex gap-1 overflow-x-auto border-b border-[#f0d6b0]/10 bg-[#1a130e] px-3 py-2">
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChangeTab(id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#e8922d] text-[#1a120d]'
                      : 'text-[#d2bfa5] hover:bg-[#2c211a]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Content */}
        <div className="market-scroll flex-1 overflow-y-auto p-4">
          {tab === 'tasks' && !isSupplier && (
            <div className="space-y-3">
              {hud.tasks.map((task) => {
                const done = task.progress >= task.target;
                const pct = Math.min(100, Math.round((task.progress / task.target) * 100));
                return (
                  <div
                    key={task.id}
                    className="rounded-xl border border-[#f0d6b0]/15 bg-[#271d17] p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-sm font-bold text-[#fff4dc]">
                          {task.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#cbb89e]">{task.description}</p>
                      </div>
                      <span className="tabular-nums shrink-0 text-xs font-bold text-[#f2d08f]">
                        +{task.reward} ₪
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#3a2c23]">
                        <div
                          className="h-full rounded-full bg-[#2a8c5f] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="tabular-nums text-[11px] text-[#cbb89e]">
                        {task.progress}/{task.target}
                      </span>
                      {done && !task.claimed ? (
                        <button
                          type="button"
                          onClick={() => onClaimTask(task.id)}
                          className="rounded-lg bg-[#e8922d] px-3 py-1.5 text-xs font-bold text-[#1a120d]"
                        >
                          استلم
                        </button>
                      ) : task.claimed ? (
                        <span className="flex items-center gap-1 text-xs text-emerald-400">
                          <Check className="h-3.5 w-3.5" />
                          <span>تم</span>
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}

              <div className="pt-2">
                <h3 className="flex items-center gap-1.5 text-xs font-bold text-[#f2d08f]">
                  <Trophy className="h-4 w-4" />
                  <span>الإنجازات</span>
                </h3>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {hud.achievements.map((a) => (
                    <div
                      key={a.id}
                      className={`rounded-lg border px-3 py-2 text-xs ${
                        a.unlocked
                          ? 'border-[#e8922d]/45 bg-[#36271c] text-[#fff4dc]'
                          : 'border-[#f0d6b0]/10 bg-[#211813] text-[#8f7c68]'
                      }`}
                    >
                      {a.title}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'upgrade' && !isSupplier && (
            <div className="space-y-3">
              {SHOP_UPGRADES.map((u) => {
                const owned = hud.shopLevel >= u.level;
                const isNext = hud.shopLevel + 1 === u.level;
                const canAfford = hud.totalMoney >= u.cost;
                return (
                  <div
                    key={u.level}
                    className={`rounded-xl border p-4 ${
                      owned
                        ? 'border-[#2a8c5f]/50 bg-[#1e2c23]'
                        : isNext
                          ? 'border-[#e8922d]/55 bg-[#2e2218]'
                          : 'border-[#f0d6b0]/10 bg-[#231a15] opacity-75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] text-[#f2d08f]">
                          المستوى {u.level} · إيجار يومي {u.dailyRent} ₪
                        </p>
                        <h3 className="font-display text-base font-bold text-[#fff4dc]">
                          {u.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#d6be9c]">{u.subtitle}</p>
                      </div>
                      <span className="tabular-nums shrink-0 text-sm font-bold text-[#e8922d]">
                        {u.cost === 0 ? 'مفتوح' : `${u.cost} ₪`}
                      </span>
                    </div>

                    <ul className="mt-3 space-y-1 text-xs text-[#dfd0bc]">
                      {u.features.map((f) => (
                        <li key={f}>· {f}</li>
                      ))}
                    </ul>

                    {owned ? (
                      <p className="mt-3 text-xs font-semibold text-emerald-400">
                        {hud.shopLevel === u.level ? 'المستوى الحالي داخل العالم ثلاثي الأبعاد' : 'مُنجز'}
                      </p>
                    ) : isNext ? (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={onUpgrade}
                        className={`font-display mt-3 w-full rounded-xl py-2.5 text-sm font-bold ${
                          canAfford
                            ? 'bg-[#e8922d] text-[#1a120d] hover:bg-[#f2a03c]'
                            : 'cursor-not-allowed bg-[#44352c] text-[#9b8671]'
                        }`}
                      >
                        {canAfford ? `طوّر الآن (${u.cost} ₪)` : `ناقصك ${u.cost - hud.totalMoney} ₪`}
                      </button>
                    ) : (
                      <p className="mt-3 text-xs text-[#a5917a]">افتح المستوى السابق أولاً</p>
                    )}
                  </div>
                );
              })}

              {!nextUpgrade && (
                <p className="text-center text-sm font-semibold text-emerald-400">
                  مبروك! بنيت سلسلة فروع «دخان الليل» الكاملة!
                </p>
              )}
            </div>
          )}

          {(tab === 'inventory' || isSupplier) && (
            <div className="space-y-3">
              {/* Two Suppliers Selector */}
              <div className="grid grid-cols-2 gap-2">
                {SUPPLIERS.map((sup) => {
                  const active = supplierId === sup.id;
                  return (
                    <button
                      key={sup.id}
                      type="button"
                      onClick={() => setSupplierId(sup.id)}
                      className={`rounded-xl border p-2.5 text-right transition-colors ${
                        active
                          ? 'border-[#e8922d] bg-[#38291d]'
                          : 'border-[#f0d6b0]/15 bg-[#231a15] hover:bg-[#2f231b]'
                      }`}
                    >
                      <p className="text-xs font-bold text-[#fff4dc]">{sup.name}</p>
                      <p className="mt-0.5 text-[10px] text-[#cbb89e]">{sup.qualityLabel}</p>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2.5">
                {PRODUCT_LIST.map((p) => {
                  const locked = p.unlockLevel > hud.shopLevel;
                  const qty = hud.stock[p.id] ?? 0;
                  const retail = hud.retailPrices[p.id] ?? p.baseRetailPrice;
                  const bundleCost = Math.max(1, Math.round(p.wholesalePrice * p.bundleSize * activeSupplier.priceMultiplier));
                  const unitWholesale = +(bundleCost / p.bundleSize).toFixed(1);
                  const margin = +(retail - unitWholesale).toFixed(1);
                  const isCraftable = p.id === 'loose_tobacco' || p.id === 'green_cig';
                  return (
                    <div
                      key={p.id}
                      className={`rounded-xl border border-[#f0d6b0]/15 bg-[#271d17] p-3 ${
                        locked ? 'opacity-60' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="inline-block h-3 w-3 shrink-0 rounded-sm"
                              style={{ backgroundColor: p.accentHex }}
                            />
                            <h3 className="truncate text-sm font-bold text-[#fff4dc]">{p.name}</h3>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#cbb89e]">{p.description}</p>
                          <p className="tabular-nums mt-1 text-xs text-[#f2d08f]">
                            المتوفر: {qty} · جملة: {unitWholesale} ₪ · ربح القطعة: {margin >= 0 ? `+${margin}` : margin} ₪
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-col gap-1.5">
                          <button
                            type="button"
                            disabled={locked || hud.totalMoney < bundleCost}
                            onClick={() => onBuyStock(p.id, supplierId)}
                            className={`flex shrink-0 items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap ${
                              locked || hud.totalMoney < bundleCost
                                ? 'cursor-not-allowed bg-[#3d3028] text-[#96836f]'
                                : 'bg-[#2a8c5f] text-white hover:bg-[#32a16e]'
                            }`}
                          >
                            <ShoppingCart className="h-3.5 w-3.5" />
                            <span>
                              {locked
                                ? `مستوى ${p.unlockLevel}`
                                : `+${p.bundleSize} (${bundleCost} ₪)`}
                            </span>
                          </button>

                          {!isSupplier && isCraftable && onCraft && (
                            <button
                              type="button"
                              onClick={() => onCraft(p.id as 'loose_tobacco' | 'green_cig')}
                              className="flex items-center justify-center gap-1 rounded-xl border border-[#e8922d]/50 bg-[#3a2a18] px-3 py-1.5 text-[11px] font-bold text-[#f6d08d] whitespace-nowrap hover:bg-[#4a351e]"
                            >
                              <Leaf className="h-3.5 w-3.5" />
                              <span>لف الآن بيدك</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {!locked && !isSupplier && (
                        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#f0d6b0]/10 pt-2">
                          <span className="text-[11px] text-[#cbb89e]">سعر البيع:</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onSetPrice(p.id, retail - 1)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#3c2e24] text-sm font-bold text-[#fff4dc]"
                            >
                              -
                            </button>
                            <span className="tabular-nums min-w-[3.2rem] text-center text-xs font-bold text-[#f2d08f]">
                              {retail} ₪
                            </span>
                            <button
                              type="button"
                              onClick={() => onSetPrice(p.id, retail + 1)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#3c2e24] text-sm font-bold text-[#fff4dc]"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'accounts' && !isSupplier && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(PAYMENT_MAP) as Array<keyof typeof PAYMENT_MAP>).map((key) => {
                  const pm = PAYMENT_MAP[key];
                  return (
                    <div
                      key={key}
                      className="flex items-center gap-2.5 rounded-xl border border-[#f0d6b0]/15 bg-[#271d17] p-3"
                    >
                      {pm.logoPath ? (
                        <img
                          src={pm.logoPath}
                          alt={pm.name}
                          referrerPolicy="no-referrer"
                          className="h-9 w-9 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2a8c5f] text-xs font-bold text-white">
                          ₪
                        </span>
                      )}
                      <div>
                        <p className="text-[11px] text-[#cbb89e]">{pm.shortLabel}</p>
                        <p className="tabular-nums text-base font-bold text-[#fff4dc]">
                          {hud.balances[key]} ₪
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#251c16] p-3 text-center">
                <div>
                  <p className="text-[11px] text-[#cbb89e]">إيرادات اليوم</p>
                  <p className="tabular-nums text-sm font-bold text-emerald-400">
                    +{hud.dailyRevenue} ₪
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#cbb89e]">إيجار اليوم</p>
                  <p className="tabular-nums text-sm font-bold text-amber-400">
                    -{hud.dailyRent} ₪
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#cbb89e]">الصافي</p>
                  <p className="tabular-nums text-sm font-bold text-[#fff4dc]">
                    {hud.dailyRevenue - hud.dailyExpenses} ₪
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onEndDay}
                className="font-display flex w-full items-center justify-center gap-2 rounded-xl bg-[#3c2d22] py-2.5 text-sm font-bold text-[#f2d08f] hover:bg-[#4d392b]"
              >
                <CalendarClock className="h-4 w-4" />
                <span>إنهاء اليوم وعرض تقرير الأرباح</span>
              </button>

              <div>
                <h3 className="text-xs font-medium text-[#cbb89e]">سجل الحركات الأخيرة</h3>
                <div className="mt-2 divide-y divide-[#f0d6b0]/10 rounded-xl bg-[#251c16] px-3">
                  {hud.transactions.slice(0, 14).map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#f5ebda]">{tx.label}</p>
                        <p className="tabular-nums text-[10px] text-[#9e8a73]">
                          اليوم {tx.day} · {tx.timeText} · {PAYMENT_MAP[tx.method].shortLabel}
                        </p>
                      </div>
                      <span
                        className={`tabular-nums shrink-0 font-bold ${
                          tx.amount >= 0 ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {tx.amount >= 0 ? '+' : ''}
                        {tx.amount} ₪
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'map' && !isSupplier && (
            <div className="flex h-full flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[#cbb89e] sm:text-sm">
                  خريطة سوق غزة الكبير — الشارع الرئيسي والأزقة الجانبية والمباني المتضررة
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMapZoom((z) => Math.min(2.6, +(z + 0.4).toFixed(1)))}
                    aria-label="تكبير الخريطة"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#352921] text-[#fff4dc] hover:bg-[#46362c]"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMapZoom((z) => {
                        const nz = Math.max(1, +(z - 0.4).toFixed(1));
                        if (nz === 1) setMapCenter({ x: 0, z: 0 });
                        return nz;
                      });
                    }}
                    aria-label="تصغير الخريطة"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#352921] text-[#fff4dc] hover:bg-[#46362c]"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (playerPt) {
                        setMapCenter({ x: playerPt.x, z: playerPt.z });
                        setMapZoom((z) => (z < 1.6 ? 1.8 : z));
                      } else {
                        setMapCenter({ x: 0, z: 0 });
                        setMapZoom(1);
                      }
                    }}
                    className="flex h-9 items-center gap-1 rounded-lg bg-[#e8922d] px-2.5 text-xs font-bold text-[#1a120d] hover:bg-[#f2a03c]"
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    <span>موقعي</span>
                  </button>
                  {onReturnToShop && (
                    <button
                      type="button"
                      onClick={() => {
                        onReturnToShop();
                        onClose();
                      }}
                      className="flex h-9 items-center gap-1 rounded-lg bg-[#2a8c5f] px-2.5 text-xs font-bold text-white hover:bg-[#32a16e]"
                    >
                      <Home className="h-3.5 w-3.5" />
                      <span>رجوع للمحل</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="min-h-[340px] w-full flex-1 overflow-hidden rounded-xl border border-[#f0d6b0]/25 bg-[#231b16]">
                <svg
                  viewBox={mapViewBox}
                  preserveAspectRatio="xMidYMid meet"
                  className="h-full w-full"
                >
                  {/* 5 East-West Streets + 4 North-South Streets */}
                  <rect x="-58" y="-41" width="116" height="8" fill="#4f4035" />
                  <rect x="-58" y="-24" width="116" height="8" fill="#4f4035" />
                  <rect x="-58" y="-5.5" width="116" height="14.5" fill="#4f4035" />
                  <rect x="-58" y="17" width="116" height="8" fill="#4f4035" />
                  <rect x="-58" y="34" width="116" height="8" fill="#4f4035" />

                  <rect x="-46" y="-44" width="7" height="89" fill="#4f4035" />
                  <rect x="-23.5" y="-44" width="6.5" height="89" fill="#4f4035" />
                  <rect x="17" y="-44" width="6.5" height="89" fill="#4f4035" />
                  <rect x="39" y="-44" width="7" height="89" fill="#4f4035" />

                  <line x1="-58" y1="2.2" x2="58" y2="2.2" stroke="#8a725c" strokeDasharray="2.4 2.4" strokeWidth="0.38" />

                  {/* Street Arabic labels */}
                  <text x="0" y="7.5" textAnchor="middle" fontSize="3.0" fill="#c9b498" style={{ fontFamily: 'Tajawal, sans-serif' }}>
                    الشارع الرئيسي
                  </text>
                  <text x="0" y="-19.2" textAnchor="middle" fontSize="2.5" fill="#c9b498" style={{ fontFamily: 'Tajawal, sans-serif' }}>
                    الحارة الشمالية
                  </text>
                  <text x="0" y="-36.2" textAnchor="middle" fontSize="2.5" fill="#c9b498" style={{ fontFamily: 'Tajawal, sans-serif' }}>
                    شارع الشمال
                  </text>
                  <text x="0" y="21.8" textAnchor="middle" fontSize="2.5" fill="#c9b498" style={{ fontFamily: 'Tajawal, sans-serif' }}>
                    الحارة الجنوبية
                  </text>
                  <text x="0" y="38.8" textAnchor="middle" fontSize="2.5" fill="#c9b498" style={{ fontFamily: 'Tajawal, sans-serif' }}>
                    شارع الجنوب
                  </text>

                  {/* Building Rows (muted stone vs dashed damaged outlines) */}
                  {[
                    // Row N2
                    [-58.3, -49.9, 11, 6.2, true], [-37.1, -49.9, 11.8, 6.2, false], [-16.4, -49.9, 11.8, 6.2, true], [-0.8, -49.9, 11.6, 6.2, true], [25.3, -49.9, 11.8, 6.2, true], [47.3, -49.9, 11, 6.2, false],
                    // Row N1
                    [-58.2, -31.6, 10.8, 6.2, false], [-36.9, -31.6, 11.4, 6.2, true], [-16.3, -31.6, 11.6, 6.2, true], [-1.2, -31.6, 11.4, 6.2, false], [25.5, -31.6, 11.4, 6.2, true], [47.4, -31.6, 10.8, 6.2, true],
                    // Row N0
                    [-58.1, -15.2, 10.6, 6.0, true], [-36.9, -15.0, 11.4, 6.0, true], [-16.3, -15.1, 8.2, 5.8, false], [-5.9, -15.7, 9.8, 5.4, true], [7.2, -14.9, 8.8, 5.8, true], [25.5, -15.0, 11.4, 6.0, false], [47.5, -15.2, 10.6, 6.0, true],
                    // Row S0
                    [-58.1, 10.4, 10.6, 6.0, false], [-36.9, 10.4, 11.4, 6.0, true], [-16.7, 10.6, 8.6, 5.6, false], [-5.8, 10.8, 9.2, 5.6, true], [7.1, 10.6, 9.0, 5.6, true], [25.5, 10.4, 11.4, 6.0, true], [47.5, 10.4, 10.6, 6.0, true],
                    // Row S1
                    [-58.2, 26.4, 10.8, 6.2, true], [-36.9, 26.4, 11.4, 6.2, false], [-16.2, 26.4, 11.4, 6.2, true], [-1.2, 26.4, 11.4, 6.2, true], [25.5, 26.4, 11.4, 6.2, true], [47.4, 26.4, 10.8, 6.2, false],
                    // Row S2
                    [-58.3, 44.1, 11, 6.2, false], [-37.1, 44.1, 11.8, 6.2, true], [-16.4, 44.1, 11.8, 6.2, true], [-0.8, 44.1, 11.6, 6.2, true], [25.3, 44.1, 11.8, 6.2, false], [47.3, 44.1, 11, 6.2, true],
                  ].map(([bx, bz, bw, bd, dmg], idx) => (
                    <rect
                      key={idx}
                      x={bx as number}
                      y={bz as number}
                      width={bw as number}
                      height={bd as number}
                      fill={dmg ? '#292523' : '#4a3a2d'}
                      stroke={dmg ? '#a69788' : undefined}
                      strokeWidth={dmg ? '0.4' : undefined}
                      strokeDasharray={dmg ? '1.3 0.7' : undefined}
                    />
                  ))}

                  {hud.miniMap.map((pt) => {
                    if (pt.kind === 'player') {
                      const angleDeg = -(hud.playerYaw * 180) / Math.PI;
                      return (
                        <g key={pt.id} transform={`translate(${pt.x}, ${pt.z})`}>
                          <g transform={`rotate(${angleDeg})`}>
                            <polygon
                              points="0,4.1 -2.3,-2.5 0,-1.0 2.3,-2.5"
                              fill="#e8922d"
                              stroke="#1a120d"
                              strokeWidth="0.45"
                            />
                          </g>
                          <text
                            x={0}
                            y={-4.6}
                            textAnchor="middle"
                            fontSize="3.4"
                            fontWeight="bold"
                            fill="#fff4dc"
                            style={{ fontFamily: 'Tajawal, sans-serif' }}
                          >
                            {pt.label}
                          </text>
                        </g>
                      );
                    }
                    if (pt.kind === 'pickup') {
                      return (
                        <polygon
                          key={pt.id}
                          points={`${pt.x},${pt.z - 2.1} ${pt.x + 1.8},${pt.z} ${pt.x},${pt.z + 2.1} ${pt.x - 1.8},${pt.z}`}
                          fill="#fbbf24"
                          stroke="#5c3a00"
                          strokeWidth="0.45"
                        />
                      );
                    }
                    const color =
                      pt.kind === 'stall' || pt.kind === 'branch'
                        ? '#2a8c5f'
                        : pt.kind === 'supplier'
                          ? '#3b82f6'
                          : pt.kind === 'rival'
                            ? '#ef4444'
                            : '#f7d65c';
                    const r = pt.kind === 'customer' ? 1.65 : 2.8;
                    return (
                      <g key={pt.id}>
                        <circle cx={pt.x} cy={pt.z} r={r} fill={color} stroke="#1a120d" strokeWidth="0.5" />
                        {pt.label && (
                          <text
                            x={pt.x}
                            y={pt.z - 3.6}
                            textAnchor="middle"
                            fontSize="3.0"
                            fill="#fff4dc"
                            style={{ fontFamily: 'Tajawal, sans-serif' }}
                          >
                            {pt.label}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Compact Map Legend */}
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] text-[#dfd0bc]">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#e8922d]" /> أنت (السهم)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#2a8c5f]" /> المحل / الفرع
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#3b82f6]" /> المورد
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ef4444]" /> أبو العبد
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rotate-45 bg-[#fbbf24]" /> رزق السوق
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#f7d65c]" /> الزبائن
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-3.5 rounded-sm border border-dashed border-[#a69788] bg-[#292523]" /> مبانٍ متضررة
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
