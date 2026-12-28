import {
  ArrowUpCircle,
  ClipboardList,
  Hand,
  Leaf,
  MapPin,
  Moon,
  Package,
  Star,
  Sun,
  Volume2,
  VolumeX,
  Wallet,
  Zap,
  ZapOff,
} from 'lucide-react';
import { HudSnapshot } from '../game/types';
import { DrawerTab } from './DrawerModal';
import { VirtualJoystick } from './VirtualJoystick';

interface HudOverlayProps {
  hud: HudSnapshot;
  onMove: (x: number, y: number) => void;
  onSprint: (sprinting: boolean) => void;
  onInteract: () => void;
  onToggleMute: () => void;
  onOpenDrawer: (tab: DrawerTab) => void;
  onRestorePower: () => void;
  onDismissRival: () => void;
  onOpenCraft: (product?: 'loose_tobacco' | 'green_cig') => void;
  onToggleDayNight: () => void;
}

export function HudOverlay({
  hud,
  onMove,
  onSprint,
  onInteract,
  onToggleMute,
  onOpenDrawer,
  onRestorePower,
  onDismissRival,
  onOpenCraft,
  onToggleDayNight,
}: HudOverlayProps) {
  const claimableTasks = hud.tasks.filter((t) => !t.claimed && t.progress >= t.target).length;
  const canInteract = Boolean(hud.interactPrompt.type);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* Projected Palestinian Dialect Speech Bubbles over 3D Customers */}
      {hud.speechBubbles.map((b) => (
        <div
          key={b.id}
          className="pointer-events-none fixed -translate-x-1/2 -translate-y-full rounded-xl border border-[#f0d6b0]/30 bg-[#1e1611]/92 px-2.5 py-1 text-[11px] font-semibold text-[#fff4dc] shadow-md whitespace-nowrap"
          style={{
            left: `${b.screenX}%`,
            top: `${b.screenY}%`,
          }}
        >
          <span style={{ color: b.accent }}>{b.speaker}: </span>
          <span>{b.text}</span>
        </div>
      ))}

      {/* Top Compact Bar (keeps center 3D viewport unobstructed) */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="hud-panel pointer-events-auto flex items-center gap-3 rounded-xl px-3.5 py-2 text-xs sm:text-sm">
          <div className="tabular-nums font-display font-bold text-[#f2d08f]">
            {hud.totalMoney} ₪
          </div>
          <span className="text-[#f0d6b0]/25" aria-hidden="true">|</span>
          <div className="tabular-nums flex items-center gap-1 text-[#fff4dc]">
            <Star className="h-3.5 w-3.5 fill-[#e8922d] text-[#e8922d]" />
            <span>{hud.reputation.toFixed(1)}</span>
          </div>
          <span className="text-[#f0d6b0]/25" aria-hidden="true">|</span>
          <button
            type="button"
            onClick={onToggleDayNight}
            title="تبديل بين الليل والنهار"
            className="tabular-nums flex items-center gap-1 rounded-lg bg-[#32251d]/90 px-2 py-1 text-[#fff4dc] transition-colors hover:bg-[#443328] active:scale-95"
          >
            {hud.isNight ? (
              <Moon className="h-3.5 w-3.5 text-[#9eb9eb]" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-[#f4b841]" />
            )}
            <span>{hud.isNight ? 'ليل' : 'نهار'}</span>
            <span>·</span>
            <span>يوم {hud.day}</span>
            <span>·</span>
            <span>{hud.timeText}</span>
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {hud.powerOut && (
            <button
              type="button"
              onClick={onRestorePower}
              className="flex items-center gap-1.5 rounded-xl bg-[#b93822] px-3 py-2 text-xs font-bold text-white shadow-md hover:bg-[#cf4229]"
            >
              <ZapOff className="h-4 w-4" />
              <span>
                {hud.shopLevel === 3
                  ? 'شغّل البطارية'
                  : `قطعت الكهرباء! (ليد 10 ₪)`}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenDrawer('map')}
            aria-label="فتح الخريطة الكبيرة"
            className="hud-panel overflow-hidden rounded-xl border border-[#f0d6b0]/25 p-1 transition-transform hover:scale-[1.03] active:scale-95"
          >
            <svg viewBox="-60 -46 120 94" className="h-14 w-16 rounded-lg bg-[#231b16] sm:h-20 sm:w-24">
              <rect x="-58" y="-41" width="116" height="8" fill="#4f4035" />
              <rect x="-58" y="-24" width="116" height="8" fill="#4f4035" />
              <rect x="-58" y="-5.5" width="116" height="14.5" fill="#4f4035" />
              <rect x="-58" y="17" width="116" height="8" fill="#4f4035" />
              <rect x="-58" y="34" width="116" height="8" fill="#4f4035" />
              <rect x="-46" y="-44" width="7" height="89" fill="#4f4035" />
              <rect x="-23.5" y="-44" width="6.5" height="89" fill="#4f4035" />
              <rect x="17" y="-44" width="6.5" height="89" fill="#4f4035" />
              <rect x="39" y="-44" width="7" height="89" fill="#4f4035" />
              {hud.miniMap.map((pt) => {
                if (pt.kind === 'player') {
                  const angleDeg = -(hud.playerYaw * 180) / Math.PI;
                  return (
                    <g key={pt.id} transform={`translate(${pt.x}, ${pt.z}) rotate(${angleDeg})`}>
                      <polygon points="0,6 -3.5,-3.8 0,-1.4 3.5,-3.8" fill="#e8922d" />
                    </g>
                  );
                }
                if (pt.kind === 'pickup') {
                  return (
                    <polygon
                      key={pt.id}
                      points={`${pt.x},${pt.z - 3.2} ${pt.x + 2.8},${pt.z} ${pt.x},${pt.z + 3.2} ${pt.x - 2.8},${pt.z}`}
                      fill="#fbbf24"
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
                return (
                  <circle
                    key={pt.id}
                    cx={pt.x}
                    cy={pt.z}
                    r={pt.kind === 'customer' ? 2.8 : 3.8}
                    fill={color}
                  />
                );
              })}
            </svg>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={hud.muted ? 'تشغيل الصوت' : 'كتم الصوت'}
            className="hud-panel flex h-10 w-10 items-center justify-center rounded-xl text-[#fff4dc] hover:bg-[#32251d]"
          >
            {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Transient Toast / Rival Comedic Banner */}
      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-2">
        {hud.rivalDialog && (
          <div className="hud-panel pointer-events-auto flex w-full items-start justify-between gap-3 rounded-xl px-4 py-2.5 text-xs text-[#fff4dc] shadow-lg">
            <div>
              <p className="font-bold text-[#e8922d]">{hud.rivalDialog.speaker}</p>
              <p className="mt-0.5 leading-relaxed">{hud.rivalDialog.line}</p>
            </div>
            <button
              type="button"
              onClick={onDismissRival}
              className="shrink-0 text-[11px] text-[#cbb89e] hover:text-white"
            >
              إغلاق
            </button>
          </div>
        )}

        {hud.crafting && (
          <div className="hud-panel pointer-events-auto w-full rounded-xl border border-[#e8922d]/40 px-4 py-2.5 shadow-lg">
            <div className="flex items-center justify-between text-xs font-bold text-[#fff4dc]">
              <span className="flex items-center gap-1.5">
                <Leaf className="h-3.5 w-3.5 text-[#f2d08f]" />
                <span>
                  جاري لف {hud.crafting.label} (+{hud.crafting.yieldQty})
                </span>
              </span>
              <span className="tabular-nums text-[#f2d08f]">
                {Math.round(hud.crafting.progress * 100)}%
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#362920]">
              <div
                className="h-full rounded-full transition-[width] duration-75"
                style={{
                  width: `${Math.round(hud.crafting.progress * 100)}%`,
                  backgroundColor: hud.crafting.productId === 'green_cig' ? '#1f8a4c' : '#c88c2b',
                }}
              />
            </div>
          </div>
        )}

        {hud.toast && (
          <div
            className={`rounded-xl px-4 py-2 text-center text-xs font-semibold shadow-lg ${
              hud.toast.tone === 'success'
                ? 'bg-[#1f6e4a] text-white'
                : hud.toast.tone === 'warning'
                  ? 'bg-[#9b3d1e] text-[#fff4e6]'
                  : 'hud-panel text-[#fff4dc]'
            }`}
          >
            {hud.toast.text}
          </div>
        )}
      </div>

      {/* Bottom Controls Zone (Joystick + Dock + Action Buttons) */}
      <div className="flex items-end justify-between gap-2">
        {/* Right side in RTL: Virtual Movement Joystick */}
        <div className="pointer-events-auto shrink-0">
          <VirtualJoystick onMove={onMove} />
        </div>

        {/* Center Compact Menu Dock */}
        <div className="hud-panel pointer-events-auto flex max-w-[55vw] items-center gap-1 overflow-x-auto rounded-2xl p-1.5 sm:max-w-none">
          <DockBtn icon={Leaf} label="ماكينة اللف" onClick={() => onOpenCraft('green_cig')} />
          <DockBtn icon={ClipboardList} label="المهام" badge={claimableTasks} onClick={() => onOpenDrawer('tasks')} />
          <DockBtn icon={ArrowUpCircle} label="التطوير" onClick={() => onOpenDrawer('upgrade')} />
          <DockBtn icon={Package} label="المخزون" onClick={() => onOpenDrawer('inventory')} />
          <DockBtn icon={Wallet} label="الحسابات" onClick={() => onOpenDrawer('accounts')} />
          <DockBtn icon={MapPin} label="الخريطة" onClick={() => onOpenDrawer('map')} />
        </div>

        {/* Left side in RTL: Interact & Sprint Buttons */}
        <div className="pointer-events-auto flex shrink-0 flex-col items-center gap-2">
          <button
            type="button"
            onPointerDown={() => onSprint(true)}
            onPointerUp={() => onSprint(false)}
            onPointerCancel={() => onSprint(false)}
            onPointerLeave={() => onSprint(false)}
            aria-label="ركض"
            className="hud-panel flex h-12 w-12 items-center justify-center rounded-full text-[#f2d08f] active:scale-95 active:bg-[#e8922d] active:text-[#1a120d]"
          >
            <Zap className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onInteract}
            disabled={!canInteract}
            aria-label="تفاعل"
            className={`font-display flex h-16 min-w-[4rem] flex-col items-center justify-center rounded-2xl px-3 text-xs font-bold shadow-lg transition-transform active:scale-95 ${
              canInteract
                ? 'bg-[#e8922d] text-[#1a120d]'
                : 'bg-[#2a2019]/80 text-[#8f7c68]'
            }`}
          >
            <Hand className="h-5 w-5" />
            <span className="mt-0.5 max-w-[76px] truncate">
              {canInteract ? 'تفاعل' : 'اقترب'}
            </span>
          </button>
        </div>
      </div>

      {/* Subtle contextual prompt hint right above interact zone */}
      {canInteract && (
        <div className="pointer-events-none fixed bottom-24 left-4 rounded-lg bg-[#1a130e]/90 px-2.5 py-1 text-[11px] font-semibold text-[#f6c478] sm:bottom-28">
          {hud.interactPrompt.label}
        </div>
      )}
    </div>
  );
}

function DockBtn({
  icon: Icon,
  label,
  badge,
  onClick,
}: {
  icon: typeof ClipboardList;
  label: string;
  badge?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative flex min-w-[46px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-medium text-[#ead9c1] transition-colors hover:bg-[#3a2c22] active:bg-[#e8922d] active:text-[#1a120d] sm:min-w-[58px] sm:px-2.5 sm:text-xs"
    >
      <Icon className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
      <span className="whitespace-nowrap">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className="tabular-nums absolute -top-1 left-0 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#e8922d] px-1 text-[10px] font-bold text-[#1a120d]">
          {badge}
        </span>
      )}
    </button>
  );
}
