import { useEffect, useRef } from "react";
import confetti from "canvas-confetti";

export default function Confetti({}) {
  const canvasRef = useRef(null);

  // Trigger confetti when the popup opens
  useEffect(() => {
    fireConfetti();
  }, []);

  // Confetti function
  const fireConfetti = () => {
    if (!canvasRef.current) return;

    const myConfetti = confetti.create(canvasRef.current, {
      resize: true, // auto-adjusts size with dialog
      useWorker: true, // performance boost
    });

    myConfetti({
      particleCount: 150,
      spread: 100,
      origin: { y: 0.6 },
    });

    // Optional: fire twice for better effect
    setTimeout(() => {
      myConfetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.4 },
      });
    }, 500);
  };

  return (
    <>
      <div className="flex justify-center items-center">
        <canvas
          ref={canvasRef}
          className="absolute bottom-[-100px] w-[350%] h-[350%] pointer-events-none"
        ></canvas>
      </div>
    </>
  );
}
