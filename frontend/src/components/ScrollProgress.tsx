import { useEffect, useState, useCallback } from "react";
import { courseData } from "@/data/course";

export default function ScrollProgress() {
  const [progress, setProgress] = useState(0);
  const [activeSection, setActiveSection] = useState(0);
  const [hoveredSection, setHoveredSection] = useState<number | null>(null);

  const handleScroll = useCallback(() => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    setProgress(Math.min(pct, 100));

    const sections = courseData.map((_, i) => {
      const el = document.getElementById(`day-${i + 1}`);
      return el ? el.offsetTop : 0;
    });

    let current = 0;
    for (let i = 0; i < sections.length; i++) {
      if (scrollTop + window.innerHeight / 2 >= sections[i]) {
        current = i;
      }
    }
    setActiveSection(current);
  }, []);

  useEffect(() => {
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  const scrollToSection = (index: number) => {
    const el = document.getElementById(`day-${index + 1}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="fixed left-4 top-[20vh] z-[90] hidden lg:block">
      <div className="relative w-[3px] h-[60vh] bg-slate-200 rounded-full">
        <div
          className="absolute top-0 left-0 w-full bg-[#37655B] rounded-full transition-all duration-100"
          style={{ height: `${progress}%` }}
        />
        {courseData.map((day, i) => (
          <button
            key={day.day}
            onClick={() => scrollToSection(i)}
            onMouseEnter={() => setHoveredSection(i)}
            onMouseLeave={() => setHoveredSection(null)}
            className="absolute left-1/2 -translate-x-1/2 w-3 h-3 rounded-full transition-all duration-200 cursor-pointer border-2 border-white shadow-sm"
            style={{
              top: `${((i + 0.5) / courseData.length) * 100}%`,
              backgroundColor: activeSection === i ? "#37655B" : "#CBD5E1",
              transform: `translateX(-50%) scale(${activeSection === i ? 1.3 : 1})`,
            }}
          >
            {hoveredSection === i && (
              <span className="absolute left-5 top-1/2 -translate-y-1/2 whitespace-nowrap bg-[#1E293B] text-white text-xs px-2.5 py-1.5 rounded-lg shadow-lg z-10">
                Day {day.day}: {day.title}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
