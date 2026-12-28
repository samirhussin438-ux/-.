import { Play, RotateCcw } from 'lucide-react';

interface TitleScreenProps {
  hasSave: boolean;
  onStart: () => void;
  onNewGame: () => void;
}

export function TitleScreen({ hasSave, onStart, onNewGame }: TitleScreenProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-between bg-gradient-to-t from-[#1a120d]/90 via-[#1a120d]/25 to-[#1a120d]/65 px-6 py-10">
      <div className="text-center">
        <p className="text-xs font-medium tracking-wide text-[#f2d08f]">
          محاكاة سوق غزة ثلاثية الأبعاد
        </p>
        <h1 className="font-display mt-1 text-5xl font-extrabold text-[#fff4dc] drop-shadow-md sm:text-6xl">
          دخان الليل
        </h1>
        <p className="mt-2 text-sm text-[#e7d6bd] sm:text-base">
          ابدأ من طاولتين خشبيتين وابنِ أكبر محل في الحارة
        </p>
      </div>

      <div className="pointer-events-auto flex w-full max-w-xs flex-col items-center gap-3">
        <button
          type="button"
          onClick={onStart}
          className="font-display flex w-full items-center justify-center gap-2 rounded-xl bg-[#e8922d] px-6 py-3.5 text-lg font-bold text-[#1a120d] shadow-xl transition-transform hover:bg-[#f19f3f] active:scale-95"
        >
          <Play className="h-5 w-5 fill-current" />
          <span>{hasSave ? 'متابعة اللعب' : 'ابدأ اللعب'}</span>
        </button>

        {hasSave && (
          <button
            type="button"
            onClick={onNewGame}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#f2d6ab]/30 bg-[#1e1712]/90 px-4 py-2.5 text-sm font-medium text-[#f2e2ca] transition-colors hover:bg-[#2c211a]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>بداية جديدة</span>
          </button>
        )}

        <p className="mt-1 text-center text-xs text-[#cbb89e]">
          التحكم: عصا الحركة أو WASD · اسحب الشاشة لتدوير الكاميرا
        </p>
      </div>
    </div>
  );
}
