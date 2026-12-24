import { MessageSquare, Radio, Sparkles, Trophy } from "lucide-react";

export type AppTab = "live" | "predict" | "chat" | "ask";

interface BottomNavProps {
  activeTab: AppTab;
  onChange: (tab: AppTab) => void;
}

const TABS: { id: AppTab; label: string; icon: typeof Radio }[] = [
  { id: "live", label: "Live", icon: Radio },
  { id: "predict", label: "Predict", icon: Trophy },
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "ask", label: "Ask AI", icon: Sparkles },
];

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  return (
    <nav
      aria-label="Match centre sections"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#E3E8EC] bg-white/95 backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-4">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              aria-current={active ? "page" : undefined}
              className={`relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition ${
                active ? "text-[#044A39]" : "text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              {active && (
                <span
                  className="absolute top-0 h-0.5 w-8 rounded-full bg-[#044A39]"
                  aria-hidden="true"
                />
              )}
              <Icon className="h-4 w-4" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
