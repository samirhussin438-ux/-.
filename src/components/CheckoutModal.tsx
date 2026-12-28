import { useState } from 'react';
import { Banknote, CheckCircle2, Handshake, Leaf, ShieldAlert, X } from 'lucide-react';
import { PAYMENT_METHODS, PRODUCT_MAP } from '../game/catalog';
import { ActiveCustomerOrder, PaymentMethod } from '../game/types';

interface CheckoutModalProps {
  order: ActiveCustomerOrder;
  stock: Record<string, number>;
  shopLevel: number;
  onHaggle: (action: 'accept' | 'middle' | 'refuse') => void;
  onPay: (method: PaymentMethod) => void;
  onCraftForCustomer: (productId: 'loose_tobacco' | 'green_cig', customerId: string) => void;
  onClose: () => void;
}

export function CheckoutModal({
  order,
  stock,
  shopLevel,
  onHaggle,
  onPay,
  onCraftForCustomer,
  onClose,
}: CheckoutModalProps) {
  const [selected, setSelected] = useState<PaymentMethod>(order.preferredPayment);
  const fastTip = order.archetype === 'hurried' && order.patienceRatio > 0.5 ? order.tipIfFast : 0;
  const levelTipScale = shopLevel >= 4 ? 2 : 1;
  const totalTip = (order.baseTip + fastTip) * levelTipScale;
  const baseTotal = order.haggleAcceptedPrice ?? order.totalAmount;
  const finalTotal = Math.max(1, baseTotal + totalTip);
  const needsHaggleChoice = order.canHaggle && !order.haggleResolved;

  const missingCraftItem = order.items.find(
    (item) =>
      (item.productId === 'loose_tobacco' || item.productId === 'green_cig') &&
      (stock[item.productId] ?? 0) < item.qty,
  );
  const hasShortage = order.items.some((item) => (stock[item.productId] ?? 0) < item.qty);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
      <div className="drawer-panel market-scroll flex max-h-[90vh] w-full max-w-md flex-col overflow-y-auto rounded-2xl p-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#f0d6b0]/15 pb-3">
          <div>
            <p className="text-xs text-[#e8922d]">{order.archetypeLabel}</p>
            <h2 className="font-display text-xl font-bold text-[#fff4dc]">{order.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#352921] text-[#e7d6bd] hover:bg-[#46362c]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Dialogue in Palestinian dialect */}
        <div className="mt-3 rounded-xl bg-[#2c211a] p-3.5 text-sm leading-relaxed text-[#fbf0dc]">
          <p>«{order.greeting}»</p>
          <p className="mt-1.5 text-xs text-[#d6be9c]">{order.quirkLine}</p>
        </div>

        {/* Requested Items */}
        <div className="mt-4">
          <h3 className="text-xs font-medium text-[#cbb89e]">الطلبية</h3>
          <div className="mt-2 divide-y divide-[#f0d6b0]/10 rounded-xl bg-[#251c16] px-3">
            {order.items.map((item) => {
              const def = PRODUCT_MAP[item.productId];
              const have = stock[item.productId] ?? 0;
              const missing = have < item.qty;
              return (
                <div key={item.productId} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <span className="font-medium text-[#fbf6ee]">{def.shortName}</span>
                    <span className="mx-1.5 text-[#a79279]">×{item.qty}</span>
                    {missing ? (
                      <span className="text-xs text-[#f6b856]">اعملها الآن</span>
                    ) : item.productId === 'loose_tobacco' || item.productId === 'green_cig' ? (
                      <span className="text-xs text-emerald-400">جاهزة للتسليم</span>
                    ) : null}
                  </div>
                  <span className="tabular-nums font-semibold text-[#f2d08f]">
                    {item.unitPrice * item.qty} ₪
                  </span>
                </div>
              );
            })}
            {totalTip > 0 && (
              <div className="flex items-center justify-between py-2 text-xs text-emerald-400">
                <span>{fastTip > 0 ? 'بقشيش وإكرامية سرعة' : 'بقشيش الزبون'}</span>
                <span className="tabular-nums font-semibold">+{totalTip} ₪</span>
              </div>
            )}
            <div className="flex items-center justify-between py-3 text-base font-bold text-[#fff4dc]">
              <span>المجموع</span>
              <span className="tabular-nums text-[#e8922d]">{finalTotal} ₪</span>
            </div>
          </div>
        </div>

        {/* Haggling Step */}
        {needsHaggleChoice ? (
          <div className="mt-4 rounded-xl border border-[#e8922d]/35 bg-[#332419] p-3.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#f6c478]">
              <Handshake className="h-4 w-4" />
              <span>الزبون يعرض {order.offeredAmount} ₪ بدلاً من {order.totalAmount} ₪</span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onHaggle('accept')}
                className="rounded-xl bg-[#2a8c5f] px-2 py-2.5 text-xs font-bold text-white hover:bg-[#32a16e]"
              >
                قبول ({order.offeredAmount} ₪)
              </button>
              <button
                type="button"
                onClick={() => onHaggle('middle')}
                className="rounded-xl bg-[#e8922d] px-2 py-2.5 text-xs font-bold text-[#1b1410] hover:bg-[#f2a03c]"
              >
                وسط ({Math.round((order.totalAmount + order.offeredAmount) / 2)} ₪)
              </button>
              <button
                type="button"
                onClick={() => onHaggle('refuse')}
                className="rounded-xl bg-[#4c3930] px-2 py-2.5 text-xs font-bold text-[#f3e3ca] hover:bg-[#5e473c]"
              >
                الثابت ({order.totalAmount} ₪)
              </button>
            </div>
          </div>
        ) : (
          /* Payment Method Selection (Cash + Bank of Palestine + Jawwal Pay + PalPay) */
          <div className="mt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-medium text-[#cbb89e]">اختر وسيلة الدفع</h3>
              <span className="text-[11px] text-[#b8a287]">
                مفضلة الزبون: {PAYMENT_METHODS.find((m) => m.id === order.preferredPayment)?.shortLabel}
              </span>
            </div>

            <div className="mt-2 grid grid-cols-2 gap-2">
              {PAYMENT_METHODS.map((pm) => {
                const active = selected === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setSelected(pm.id)}
                    className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-right transition-colors ${
                      active
                        ? 'border-[#e8922d] bg-[#3b2c20]'
                        : 'border-[#f0d6b0]/15 bg-[#251c16] hover:bg-[#31251d]'
                    }`}
                  >
                    {pm.logoPath ? (
                      <img
                        src={pm.logoPath}
                        alt={pm.name}
                        referrerPolicy="no-referrer"
                        className="h-9 w-9 shrink-0 rounded-lg object-cover"
                      />
                    ) : (
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2a8c5f] text-white">
                        <Banknote className="h-5 w-5" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-[#fff4dc]">{pm.shortLabel}</p>
                      <p className="truncate text-[10px] text-[#baa58c]">{pm.note}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {missingCraftItem ? (
              <button
                type="button"
                onClick={() =>
                  onCraftForCustomer(
                    missingCraftItem.productId as 'loose_tobacco' | 'green_cig',
                    order.customerId,
                  )
                }
                className="font-display mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#e8922d] py-3 text-base font-bold text-[#1a120d] shadow-md transition-transform hover:bg-[#f2a03c] active:scale-95"
              >
                <Leaf className="h-5 w-5" />
                <span>
                  اعمل {PRODUCT_MAP[missingCraftItem.productId].shortName} للزبون هلأ!
                </span>
              </button>
            ) : (
              <button
                type="button"
                disabled={hasShortage}
                onClick={() => onPay(selected)}
                className={`font-display mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-base font-bold transition-transform active:scale-95 ${
                  hasShortage
                    ? 'cursor-not-allowed bg-[#463a31] text-[#a6927d]'
                    : 'bg-[#2a8c5f] text-white hover:bg-[#339f6d]'
                }`}
              >
                {hasShortage ? (
                  <>
                    <ShieldAlert className="h-5 w-5" />
                    <span>بضاعة ناقصة — اطلب من المورد</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-5 w-5" />
                    <span>إتمام البيع ({finalTotal} ₪)</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}

        <p className="mt-3 text-center text-[11px] text-[#9d8870]">
          محاكاة مالية داخل اللعبة فقط ولا تتصل بأي حسابات بنكية حقيقية.
        </p>
      </div>
    </div>
  );
}
