import { Sparkles } from 'lucide-react';
import { RandomEventDef } from '../game/types';

interface EventModalProps {
  event: RandomEventDef;
  onChoose: (choiceId: string) => void;
}

export function EventModal({ event, onChoose }: EventModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
      <div className="drawer-panel w-full max-w-md rounded-2xl p-5 shadow-2xl">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#e8922d]">
          <Sparkles className="h-4 w-4" />
          <span>{event.speaker}</span>
        </div>

        <h2 className="font-display mt-1.5 text-xl font-bold text-[#fff4dc]">
          {event.title}
        </h2>

        <p className="mt-2.5 rounded-xl bg-[#2a2018] p-3.5 text-sm leading-relaxed text-[#f6ead7]">
          {event.description}
        </p>

        <div className="mt-4 space-y-2.5">
          {event.choices.map((choice, idx) => (
            <button
              key={choice.id}
              type="button"
              onClick={() => onChoose(choice.id)}
              className={`w-full rounded-xl border p-3.5 text-right transition-transform active:scale-[0.98] ${
                idx === 0
                  ? 'border-[#e8922d]/65 bg-[#3a2a1c] hover:bg-[#493422]'
                  : 'border-[#f0d6b0]/20 bg-[#271d17] hover:bg-[#352820]'
              }`}
            >
              <p className="font-display text-sm font-bold text-[#fff4dc]">
                {choice.label}
              </p>
              <p className="mt-0.5 text-xs text-[#cbb89e]">{choice.hint}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
