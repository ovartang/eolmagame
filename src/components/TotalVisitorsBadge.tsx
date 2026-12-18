import { useEffect, useState } from 'react';

const GOAT_CODE = 'YOUR_CODE'; // 본인 GoatCounter 사이트 코드로 교체

export function TotalVisitorsBadge() {
  const [total, setTotal] = useState<string>('-');

  useEffect(() => {
    fetch(`https://${GOAT_CODE}.goatcounter.com/counter/TOTAL.json`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.count) setTotal(String(data.count));
      })
      .catch(() => {});
  }, []);

  return (
    <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50/90 border border-amber-200 px-3.5 py-1 text-xs text-slate-600">
      <span>누적 방문자</span>
      <strong className="font-bold text-slate-800">{total}</strong>
    </div>
  );
}