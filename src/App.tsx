import { useEffect, useRef, useState } from 'react';
import { CheckoutModal } from './components/CheckoutModal';
import { CraftMachineModal } from './components/CraftMachineModal';
import { DayReportModal } from './components/DayReportModal';
import { DrawerModal, DrawerTab } from './components/DrawerModal';
import { EventModal } from './components/EventModal';
import { HudOverlay } from './components/HudOverlay';
import { TitleScreen } from './components/TitleScreen';
import { DukhanEngine } from './game/DukhanEngine';
import { hasSavedGame } from './game/storage';
import { HudSnapshot } from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<DukhanEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [drawerTab, setDrawerTab] = useState<DrawerTab | null>(null);
  const [craftProduct, setCraftProduct] = useState<'loose_tobacco' | 'green_cig' | null>(null);
  const [webglLost, setWebglLost] = useState(false);
  const [saveExists, setSaveExists] = useState(false);

  useEffect(() => {
    setSaveExists(hasSavedGame());
    const el = mountRef.current;
    if (!el) return;

    const engine = new DukhanEngine(
      el,
      (snapshot) => setHud(snapshot),
      () => setWebglLost(true),
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  if (webglLost) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[#1b1410] p-6 text-center text-[#fbf6ee]">
        <h1 className="font-display text-2xl font-bold text-[#f2d08f]">دخان الليل</h1>
        <p className="mt-2 max-w-sm text-sm text-[#cbb89e]">
          تعذّر تشغيل محرك الرسومات ثلاثي الأبعاد مؤقتاً على هذا الجهاز. أعد تحميل الصفحة للمتابعة.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 rounded-xl bg-[#e8922d] px-6 py-2.5 text-sm font-bold text-[#1a120d]"
        >
          إعادة التحميل
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#1b1410]">
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {hud && !hud.started && (
        <TitleScreen
          hasSave={saveExists}
          onStart={() => engineRef.current?.startGame(false)}
          onNewGame={() => {
            setSaveExists(false);
            engineRef.current?.resetAndStartNew();
          }}
        />
      )}

      {hud && hud.started && (
        <HudOverlay
          hud={hud}
          onMove={(x, y) => engineRef.current?.setJoystick(x, y)}
          onSprint={(s) => engineRef.current?.setSprint(s)}
          onInteract={() => engineRef.current?.triggerInteract()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onOpenDrawer={(tab) => setDrawerTab(tab)}
          onRestorePower={() => engineRef.current?.restorePowerWithBattery()}
          onDismissRival={() => engineRef.current?.dismissRivalDialog()}
          onOpenCraft={(prod) => setCraftProduct(prod ?? 'green_cig')}
          onToggleDayNight={() => engineRef.current?.toggleDayNight()}
        />
      )}

      {hud && hud.activeOrder && (
        <CheckoutModal
          order={hud.activeOrder}
          stock={hud.stock}
          shopLevel={hud.shopLevel}
          onHaggle={(action) => engineRef.current?.resolveHaggle(action)}
          onPay={(method) => engineRef.current?.completeSale(method)}
          onCraftForCustomer={(prodId, custId) =>
            engineRef.current?.craftCigarette(prodId, 'none', custId)
          }
          onClose={() => engineRef.current?.closeCheckout()}
        />
      )}

      {hud && hud.activeEvent && !hud.activeOrder && !hud.dayReport && (
        <EventModal
          event={hud.activeEvent}
          onChoose={(choiceId) => engineRef.current?.resolveRandomEvent(choiceId)}
        />
      )}

      {hud && hud.dayReport && (
        <DayReportModal
          report={hud.dayReport}
          onNextDay={() => engineRef.current?.dismissDayReport()}
        />
      )}

      {hud && drawerTab && !craftProduct && !hud.activeOrder && !hud.activeEvent && !hud.dayReport && (
        <DrawerModal
          tab={drawerTab}
          onChangeTab={(t) => setDrawerTab(t)}
          hud={hud}
          onClose={() => setDrawerTab(null)}
          onBuyStock={(id, supId) => engineRef.current?.buyStock(id, supId)}
          onSetPrice={(id, price) => engineRef.current?.setRetailPrice(id, price)}
          onUpgrade={() => engineRef.current?.upgradeShop()}
          onClaimTask={(id) => engineRef.current?.claimTask(id)}
          onEndDay={() => {
            setDrawerTab(null);
            engineRef.current?.endDayNow();
          }}
          onReturnToShop={() => engineRef.current?.teleportToShop()}
          onCraft={(id) => {
            setDrawerTab(null);
            setCraftProduct(id);
          }}
        />
      )}

      {hud && craftProduct && !hud.activeOrder && !hud.activeEvent && !hud.dayReport && (
        <CraftMachineModal
          hud={hud}
          initialProduct={craftProduct}
          onStartCraft={(id, flavor) => engineRef.current?.craftCigarette(id, flavor)}
          onClose={() => setCraftProduct(null)}
        />
      )}

      {hud && hud.supplierOpen && !hud.activeOrder && !hud.activeEvent && !hud.dayReport && (
        <DrawerModal
          tab="inventory"
          isSupplier
          onChangeTab={() => {}}
          hud={hud}
          onClose={() => engineRef.current?.closeSupplier()}
          onBuyStock={(id, supId) => engineRef.current?.buyStock(id, supId)}
          onSetPrice={(id, price) => engineRef.current?.setRetailPrice(id, price)}
          onUpgrade={() => engineRef.current?.upgradeShop()}
          onClaimTask={(id) => engineRef.current?.claimTask(id)}
          onEndDay={() => {}}
        />
      )}
    </div>
  );
}
