import React, { useEffect } from "react";
import { IoClose } from "react-icons/io5";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  width?: string;
  padding?: string;
  disableScroll?: boolean;
  backgroundClassName?: string;
}

const Dialog: React.FC<DialogProps> = ({
  open,
  onClose,
  title,
  children,
  width = "max-w-xl",
  padding = "md:p-8 p-2",
  disableScroll = false,
  backgroundClassName = "bg-white",
}) => {
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "auto";
  }, [open]);
  if (!open) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className={`fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] transition-opacity duration-300 ${open
          ? "opacity-100 pointer-events-auto"
          : "opacity-0 pointer-events-none"
          }`}
        // onClick={onClose}
        aria-hidden="true"
      ></div>
      {/* Dialog Box */}
      <div
        className={`fixed inset-0 z-[112] mt-10 flex items-center justify-center transition-all duration-300 p-4 ${open
          ? "opacity-100 scale-100"
          : "opacity-0 scale-95 pointer-events-none"
          }`}
        style={{ pointerEvents: open ? "auto" : "none" }}
      >
        <div
          className={`${backgroundClassName} rounded-2xl sm:rounded-4xl shadow-2xl ${padding} relative animate-fadeInUp ${width} scale-90 sm:scale-100 flex flex-col ${disableScroll ? '' : 'max-h-[90vh] overflow-y-auto'}`}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 transition z-10"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <IoClose size={30} />
          </button>
          {title && (
            <h3 className="text-xl font-bold mb-4 text-center flex-shrink-0">{title}</h3>
          )}
          {children}
        </div>
      </div>
      <style jsx>{`
        @keyframes fadeInUp {
          0% {
            opacity: 0;
            transform: translateY(40px) scale(0.95);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .animate-fadeInUp {
          animation: fadeInUp 0.35s cubic-bezier(0.4, 0, 0.2, 1);
        }
      `}</style>
    </>
  );
};

export default Dialog;
