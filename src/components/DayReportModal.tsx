import { CalendarCheck, Star, Sun } from 'lucide-react';
import { DayReportSummary } from '../game/types';

interface DayReportModalProps {
  report: DayReportSummary;
  onNextDay: () => void;
}

export function DayReportModal({ report, onNextDay }: DayReportModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="drawer-panel w-full max-w-md rounded-2xl p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#f0d6b0]/15 pb-3">
          <div>
            <p className="text-xs text-[#e8922d]">تقرير نهاية اليوم</p>
            <h2 className="font-display text-xl font-bold text-[#fff4dc]">
              حصيلة اليوم {report.day}
            </h2>
          </div>
          <CalendarCheck className="h-7 w-7 text-[#f2d08f]" />
        </div>

        <div className="mt-4 space-y-2 rounded-xl bg-[#251c16] p-3.5 text-sm">
          <div className="flex justify-between">
            <span className="text-[#cbb89e]">عدد المبيعات</span>
            <span className="tabular-nums font-bold text-[#fff4dc]">{report.salesCount}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#cbb89e]">إجمالي الإيرادات</span>
            <span className="tabular-nums font-bold text-emerald-400">+{report.revenue} ₪</span>
          </div>
          {report.branchBonus > 0 && (
            <div className="flex justify-between">
              <span className="text-[#cbb89e]">دخل الفروع التلقائي</span>
              <span className="tabular-nums font-bold text-emerald-400">+{report.branchBonus} ₪</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-[#cbb89e]">إيجار اليوم المخصوم</span>
            <span className="tabular-nums font-bold text-amber-400">-{report.rentPaid} ₪</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#cbb89e]">إجمالي المصاريف (شامل التوريد)</span>
            <span className="tabular-nums font-bold text-amber-400">-{report.expenses} ₪</span>
          </div>
          <div className="flex justify-between border-t border-[#f0d6b0]/15 pt-2.5 text-base">
            <span className="font-bold text-[#fff4dc]">صافي الربح</span>
            <span
              className={`tabular-nums font-bold ${
                report.netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {report.netProfit >= 0 ? '+' : ''}
              {report.netProfit} ₪
            </span>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-xl bg-[#2d221b] px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-1.5 text-[#fff4dc]">
            <Star className="h-4 w-4 fill-[#e8922d] text-[#e8922d]" />
            <span className="tabular-nums">السمعة: {report.reputation.toFixed(1)}</span>
          </div>
          <span className="text-[#cbb89e]">مستوى أبو العبد: {report.rivalLevel}</span>
        </div>

        <p className="mt-3 text-center text-xs leading-relaxed text-[#f2d08f]">
          «{report.closingNote}»
        </p>

        <button
          type="button"
          onClick={onNextDay}
          className="font-display mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#e8922d] py-3 text-base font-bold text-[#1a120d] hover:bg-[#f2a03c]"
        >
          <Sun className="h-5 w-5" />
          <span>ابدأ اليوم {report.day + 1}</span>
        </button>
      </div>
    </div>
  );
}
