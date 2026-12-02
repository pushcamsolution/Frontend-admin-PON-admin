import { useEffect, useRef, useState } from "react";
import { useEditAllSetting } from "../context/EditAllSettingContext";

export const getShuffledEntries = (arr: any[]) => {
  const newArr = arr.slice();
  for (let i = newArr.length - 1; i > 0; i--) {
    const rand = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[rand]] = [newArr[rand], newArr[i]];
  }
  return newArr;
};

function CountdownRing({
  start = 5,
  size = 70,
  stroke = 5,
  participants,
  updateEntriesSettings,
  shuffled,
  setShuffled,
  finishShuffle,
  dataref,
  shuffleBeforeSpin,
  isShuffle,
}: any) {
  const [count, setCount] = useState(start);
  const [progress, setProgress] = useState(0); // 0 → 100
  const timerRef = useRef<any>(null);
  const intervalForShuffle = useRef<any>(null);
  const { shuffleTime } = useEditAllSetting();
  // ring geometry
  const r = (size - stroke) / 2; // radius
  const c = 2 * Math.PI * r; // circumference
  const offset = c * (1 - progress / 100); // 0..c

  if (!intervalForShuffle.current && timerRef.current) {
    intervalForShuffle.current = setInterval(() => {
      const shuffled = getShuffledEntries(participants); // Simple shuffle
      updateEntriesSettings('entries', shuffled);
      if (shuffleBeforeSpin) {
        dataref.current = shuffled;
      }
    }, 200);
  }

  useEffect(() => {
    // reset
    setCount(start);
    setProgress(0);

    timerRef.current = setInterval(() => {
      setCount((prev: number) => {
        if (prev <= 0) {
          return 0;
        }

        if (prev <= 1) {
          // setTimeout(() => {
          //   setShuffled(false);
          //   clearInterval(intervalForShuffle.current);
          //   finishShuffle();
          // }, 1000);
          // setTimeout(() => {
          isShuffle.current = false;
          setShuffled(false);
          clearInterval(intervalForShuffle.current);
          clearInterval(timerRef.current)
          setTimeout(() => {
            finishShuffle();
          }, 200)
          // }, 1000);
        }
        return prev - 1;
      });

      setProgress((prev: number) => {
        const step = 100 / start; // 5 → 20%
        const next = Math.min(100, prev + step);
        return next;
      });
    }, 1000);

    // const stopAt = window.setTimeout(() => {
    //   if (timerRef.current) { console.log("stop at"); window.clearInterval(timerRef.current) };
    // }, start * 1000);

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      // window.clearTimeout(stopAt);
    };
  }, [start]);

  return (
    <div className="flex items-center justify-center">
      <div className="relative" style={{ width: size, height: size }}>
        {/* Progress ring */}
        <svg className="absolute inset-0 -rotate-90" width={size} height={size}>
          {/* track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke="#e5e7eb"
            strokeOpacity="0.25"
            strokeWidth={stroke}
            fill="none"
          />
          {/* progress */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke="#eb5452"
            strokeWidth={stroke}
            fill="none"
            strokeDasharray={c}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 0.95s linear" }}
          />
        </svg>

        {/* inner black disc */}
        <div className="absolute inset-[7%] rounded-full bg-black flex items-center justify-center text-white text-3xl font-semibold shadow-xl">
          {count - 1}
        </div>
      </div>
    </div>
  );
}

export default CountdownRing;