"use client";

interface Plan {
  id: string;
  name: string;
  price: number;
  dailyQuota: number;
  features: string[];
}

interface Props {
  plan: Plan;
  current: boolean;
  onSelect: (id: string) => void;
  loading: boolean;
}

export default function PlanCard({ plan, current, onSelect, loading }: Props) {
  const priceDisplay =
    plan.price === 0 ? "免费" : `¥${(plan.price / 100).toFixed(0)}/月`;

  return (
    <div className={`glass-card p-6 relative ${current ? "ring-2 ring-brand-purple" : ""}`}>
      {current && (
        <div className="absolute -top-2 right-4 bg-primary text-gray-800 text-[10px] px-3 py-0.5 rounded-full font-medium">
          当前套餐
        </div>
      )}
      <h3 className="font-bold text-lg mb-1">{plan.name}</h3>
      <div className="text-2xl font-bold text-primary mb-4">{priceDisplay}</div>
      <div className="text-sm text-gray-600 mb-4">
        每日 {plan.dailyQuota} 张生图额度
      </div>
      <ul className="space-y-2 mb-6">
        {plan.features.map((f, i) => (
          <li
            key={i}
            className="flex items-start gap-2 text-sm text-gray-600"
          >
            <svg
              className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
              />
            </svg>
            {f}
          </li>
        ))}
      </ul>
      <button
        onClick={() => onSelect(plan.id)}
        disabled={current || loading}
        className={`w-full py-2.5 rounded-xl font-medium text-sm transition-all ${
          current
            ? "bg-purple-50 text-gray-400 cursor-default"
            : "btn-glass"
        }`}
      >
        {current
          ? "当前方案"
          : loading
            ? "切换中..."
            : plan.price === 0
              ? "免费使用"
              : "升级"}
      </button>
    </div>
  );
}
