import { useEffect, useState } from "react";

export function localDate(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function useRelativeDates() {
  const [dates, setDates] = useState({ today: "", tomorrow: "" });
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      clearTimeout(timer);
      if (document.hidden) return;
      const date = new Date();
      const today = localDate(date);
      date.setHours(24, 0, 0, 0);
      const tomorrow = localDate(date);
      setDates((previous) =>
        previous.today === today ? previous : { today, tomorrow },
      );
      timer = setTimeout(update, Math.max(0, date.getTime() - Date.now()));
    };
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return dates;
}
