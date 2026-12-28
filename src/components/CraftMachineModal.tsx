import { useState } from 'react';
import { Check, Leaf, Sparkles, Wrench, X } from 'lucide-react';
import { CraftFlavorOption, HudSnapshot } from '../game/types';

interface CraftMachineModalProps {
  hud: HudSnapshot;
  initialProduct?: 'loose_tobacco' | 'green_cig';
  onStartCraft: (productId: 'loose_tobacco' | 'green_cig', flavor: CraftFlavorOption) => void;
  onClose: () => void;
}

const FLAVOR_OPTIONS: {
  id: CraftFlavorOption;
  label: string;
  cost: number;
  hint: string;
}[] = [
  { id: 'none', label: 'بدون إضافة', cost: 0, hint: 'إنتاج عادي' },
  { id: 'mint_cheap', label: 'نكهة شعبية (رخيصة)', cost: 2, hint: '+١ حبة إضافية' },
  { id: 'premium_gold', label: 'نكهة فاخرة (أغلى)', cost: 5, hint: '+٢ حبة + سمعة' },
];

export function CraftMachineModal({
  hud,
  initialProduct = 'green_cig',
  onStartCraft,
  onClose,
}: CraftMachineModalProps) {
  const [productId, setProductId] = useState<'loose_tobacco' | 'green_cig'>(initialProduct);
  const [filterReady, setFilterReady] = useState(false);
  const [paperReady, setPaperReady] = useState(false);
  const [fillingReady, setFillingReady] = useState(false);
  const [flavor, setFlavor] = useState<CraftFlavorOption>('none');

  const isGreen = productId === 'green_cig';
  const filtersStock = hud.stock.filters ?? 0;
  const papersStock = hud.stock.plus_papers ?? 0;
  const molokhiaStock = hud.stock.molokhia ?? 0;

  const extraCost =
    (filtersStock < 1 ? 1 : 0) +
    (papersStock < 1 ? 1 : 0) +
    (isGreen ? (molokhiaStock < 1 ? 1 : 0) : 1) +
    (FLAVOR_OPTIONS.find((f) => f.id === flavor)?.cost ?? 0);

  const bonusQty = flavor === 'premium_gold' ? 2 : flavor === 'mint_cheap' ? 1 : 0;
  const yieldQty = (isGreen ? 6 : 4) + bonusQty;
  const sellPrice = isGreen ? hud.retailPrices.green_cig ?? 1 : hud.retailPrices.loose_tobacco ?? 3;
  const allStepsDone = filterReady && paperReady && fillingReady;

  const switchProduct = (next: 'loose_tobacco' | 'green_cig') => {
    setProductId(next);
    setFillingReady(false);
  };

  const fillAllQuick = () => {
    setFilterReady(true);
    setPaperReady(true);
    setFillingReady(true);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
      <div className="drawer-panel market-scroll flex max-h-[92vh] w-full max-w-lg flex-col overflow-y-auto rounded-2xl p-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#f0d6b0]/15 pb-3">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#e8922d]">
              <Wrench className="h-3.5 w-3.5" />
              <span>ورشة البسطة</span>
            </p>
            <h2 className="font-display text-xl font-bold text-[#fff4dc]">ماكينة لف الدخان</h2>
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

        {/* Product Switcher: دخان أخضر (1 ₪) vs سيجارة ضفة (3 ₪) */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => switchProduct('green_cig')}
            className={`rounded-xl border p-2.5 text-right transition-colors ${
              isGreen
                ? 'border-[#25a55b] bg-[#163623] text-[#d5f7e1]'
                : 'border-[#f0d6b0]/15 bg-[#231a15] text-[#cbb89e] hover:bg-[#2d221c]'
            }`}
          >
            <p className="text-sm font-bold">دخان أخضر</p>
            <p className="tabular-nums mt-0.5 text-[11px] opacity-90">
              البيع: {hud.retailPrices.green_cig ?? 1} ₪ · ملوخية ناشفة
            </p>
          </button>
          <button
            type="button"
            onClick={() => switchProduct('loose_tobacco')}
            className={`rounded-xl border p-2.5 text-right transition-colors ${
              !isGreen
                ? 'border-[#e8922d] bg-[#3b2b16] text-[#fde7b2]'
                : 'border-[#f0d6b0]/15 bg-[#231a15] text-[#cbb89e] hover:bg-[#2d221c]'
            }`}
          >
            <p className="text-sm font-bold">سيجارة ضفة</p>
            <p className="tabular-nums mt-0.5 text-[11px] opacity-90">
              البيع: {hud.retailPrices.loose_tobacco ?? 3} ₪ · دخان ضفة
            </p>
          </button>
        </div>

        {/* Easy 1-tap instant roll shortcut */}
        <button
          type="button"
          onClick={() => {
            onStartCraft(productId, flavor);
            onClose();
          }}
          className={`font-display mt-3 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold shadow-md transition-transform active:scale-95 ${
            isGreen
              ? 'bg-[#1f8a4c] text-white hover:bg-[#26a058]'
              : 'bg-[#e8922d] text-[#1a120d] hover:bg-[#f2a03c]'
          }`}
        >
          <Leaf className="h-4 w-4" />
          <span>
            لفّ {isGreen ? 'دخان أخضر' : 'سيجارة ضفة'} بسرعة بضغطة وحدة (+{yieldQty} حبة)
          </span>
        </button>

        {/* Interactive Rolling Machine Visual Cross-Section */}
        <div className="mt-4 rounded-2xl border border-[#f0d6b0]/15 bg-[#1b1410] p-3">
          <div className="flex items-center justify-between text-[11px] text-[#cbb89e]">
            <span>الماكينة (تجميع الطبقات)</span>
            <button
              type="button"
              onClick={fillAllQuick}
              className="font-bold text-[#f2d08f] hover:underline"
            >
              تعبئة سريعة الكل
            </button>
          </div>
          <svg viewBox="0 0 360 112" className="mt-2 h-24 w-full">
            {/* Machine metal frame */}
            <rect x="24" y="42" width="312" height="58" rx="12" fill="#2f3339" stroke="#6c727d" strokeWidth="2.5" />
            <rect x="44" y="52" width="272" height="32" rx="8" fill="#1b1e23" />
            <circle cx="48" cy="92" r="6" fill="#858c97" />
            <circle cx="312" cy="92" r="6" fill="#858c97" />

            {/* Step 2: ورق بفرا laid across the machine */}
            {paperReady && (
              <rect x="52" y="58" width="256" height="20" rx="5" fill="#f7eed8" stroke="#cbb892" strokeWidth="1.5" />
            )}

            {/* Step 1: الفلتر تحت (bottom/left slot inside machine) */}
            {filterReady && (
              <g>
                <rect x="54" y="57" width="52" height="22" rx="5" fill="#e6cf9e" stroke="#b98a3b" strokeWidth="1.5" />
                <line x1="68" y1="59" x2="68" y2="77" stroke="#c59c57" strokeWidth="1.5" />
                <line x1="82" y1="59" x2="82" y2="77" stroke="#c59c57" strokeWidth="1.5" />
                <line x1="96" y1="59" x2="96" y2="77" stroke="#c59c57" strokeWidth="1.5" />
              </g>
            )}

            {/* Step 3: حشوة فوق (دخان أخضر ملوخية ناشفة OR دخان ضفة) */}
            {fillingReady && (
              <g>
                <rect
                  x="110"
                  y="32"
                  width="194"
                  height="28"
                  rx="10"
                  fill={isGreen ? '#1f8a4c' : '#a86b24'}
                  stroke={isGreen ? '#55cf86' : '#e0a64c'}
                  strokeWidth="1.5"
                />
                {Array.from({ length: 16 }).map((_, i) => (
                  <circle
                    key={i}
                    cx={124 + i * 11.2}
                    cy={44 + (i % 3) * 4}
                    r={2.8}
                    fill={isGreen ? '#0f542d' : '#663c0d'}
                  />
                ))}
              </g>
            )}

            {/* Optional safe aroma droplets */}
            {flavor !== 'none' && fillingReady && (
              <g>
                <circle cx="152" cy="20" r="4" fill={flavor === 'premium_gold' ? '#f4b841' : '#5ad2c1'} />
                <circle cx="204" cy="14" r="4.5" fill={flavor === 'premium_gold' ? '#f4b841' : '#5ad2c1'} />
                <circle cx="256" cy="21" r="3.8" fill={flavor === 'premium_gold' ? '#f4b841' : '#5ad2c1'} />
              </g>
            )}

            {/* Helper text when empty */}
            {!filterReady && !paperReady && !fillingReady && (
              <text
                x="180"
                y="72"
                textAnchor="middle"
                fontSize="13"
                fill="#9aa1ab"
                style={{ fontFamily: 'Tajawal, sans-serif' }}
              >
                اضغط الخطوات بالأسفل لتجهيز الماكينة
              </text>
            )}
          </svg>
        </div>

        {/* Step-by-Step Assembly Buttons */}
        <div className="mt-4 space-y-2">
          <StepRow
            stepNum={1}
            title="حط الفلتر تحت"
            detail={filtersStock > 0 ? `متوفر: ${filtersStock} فلتر` : 'سيتم الخصم السريع (-1 ₪)'}
            done={filterReady}
            onClick={() => setFilterReady(true)}
          />
          <StepRow
            stepNum={2}
            title="حط ورق بفرا"
            detail={papersStock > 0 ? `متوفر: ${papersStock} دفتر ورق` : 'سيتم الخصم السريع (-1 ₪)'}
            done={paperReady}
            onClick={() => setPaperReady(true)}
          />
          <StepRow
            stepNum={3}
            title={isGreen ? 'حط ملوخية ناشفة فوق (دخان أخضر)' : 'حط دخان ضفة فوق'}
            detail={
              isGreen
                ? molokhiaStock > 0
                  ? `ملوخية متوفرة: ${molokhiaStock}`
                  : 'سيتم الخصم السريع (-1 ₪)'
                : 'تبغ ضفة خام (-1 ₪)'
            }
            done={fillingReady}
            accent={isGreen ? '#1f8a4c' : '#c88c2b'}
            onClick={() => setFillingReady(true)}
          />
        </div>

        {/* Optional Step 4: Safe Comedic Aroma Choice (Cheap vs Expensive) */}
        <div className="mt-4 rounded-xl border border-[#f0d6b0]/12 bg-[#231a14] p-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#f2d08f]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>4. لمسة نكهة اختيارية (بديل آمن داخل اللعبة)</span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {FLAVOR_OPTIONS.map((opt) => {
              const active = flavor === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFlavor(opt.id)}
                  className={`rounded-xl border px-2 py-2 text-center transition-colors ${
                    active
                      ? 'border-[#e8922d] bg-[#3b2c1e] text-[#fff4dc]'
                      : 'border-[#f0d6b0]/10 bg-[#1c1511] text-[#cbb89e] hover:bg-[#2b2019]'
                  }`}
                >
                  <p className="text-[11px] font-bold leading-tight">{opt.label}</p>
                  <p className="tabular-nums mt-0.5 text-[10px] text-[#f2d08f]">
                    {opt.cost > 0 ? `${opt.cost} ₪` : 'مجاناً'} · {opt.hint}
                  </p>
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[10px] text-[#a5917b]">
            تم استبعاد سائل النيكوتين ومواد الرش كإجراء سلامة؛ قطرة الصراصير تبقى عنصراً كوميدياً منفصلاً على الرف.
          </p>
        </div>

        {/* Footer Roll Action */}
        <button
          type="button"
          disabled={!allStepsDone}
          onClick={() => {
            onStartCraft(productId, flavor);
            onClose();
          }}
          className={`font-display mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-base font-bold transition-transform active:scale-95 ${
            allStepsDone
              ? isGreen
                ? 'bg-[#1f8a4c] text-white hover:bg-[#25a059]'
                : 'bg-[#e8922d] text-[#1a120d] hover:bg-[#f2a03c]'
              : 'cursor-not-allowed bg-[#3d3129] text-[#9c8974]'
          }`}
        >
          <Leaf className="h-5 w-5" />
          <span>
            {allStepsDone
              ? `لفّ بالماكينة! (+${yieldQty} حبة · بيع ${yieldQty * sellPrice} ₪${extraCost > 0 ? ` · تكلفة ${extraCost} ₪` : ''})`
              : 'أكمل الخطوات ٣ أعلاه أولاً'}
          </span>
        </button>
      </div>
    </div>
  );
}

function StepRow({
  stepNum,
  title,
  detail,
  done,
  accent = '#e8922d',
  onClick,
}: {
  stepNum: number;
  title: string;
  detail: string;
  done: boolean;
  accent?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-right transition-colors ${
        done
          ? 'border-[#2a8c5f]/60 bg-[#193023]'
          : 'border-[#f0d6b0]/15 bg-[#281e18] hover:bg-[#352820]'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
          style={{ backgroundColor: done ? '#2a8c5f' : accent }}
        >
          {done ? <Check className="h-4 w-4" /> : stepNum}
        </span>
        <div>
          <p className="text-xs font-bold text-[#fff4dc]">{title}</p>
          <p className="text-[11px] text-[#cbb89e]">{detail}</p>
        </div>
      </div>
      <span className="shrink-0 text-[11px] font-bold text-[#f2d08f]">
        {done ? 'جاهز' : 'اضغط'}
      </span>
    </button>
  );
}
