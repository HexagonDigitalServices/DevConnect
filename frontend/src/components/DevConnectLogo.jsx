import { useEffect, useMemo, useRef, useState } from "react";
import styles from "./DevConnectLogo.module.css";

const patterns = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  G: ["01111", "10000", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  e: ["00000", "01110", "10001", "11111", "10000", "10001", "01110"],
  v: ["00000", "10001", "10001", "10001", "01010", "01010", "00100"],
  o: ["00000", "01110", "10001", "10001", "10001", "10001", "01110"],
  n: ["00000", "10110", "11001", "10001", "10001", "10001", "10001"],
  c: ["00000", "01111", "10000", "10000", "10000", "10001", "01110"],
  t: ["00100", "01111", "00100", "00100", "00100", "00101", "00010"],
  " ": ["000", "000", "000", "000", "000", "000", "000"],
};

const createLetters = (text) =>
  [...text].map((char, index) => {
    const rows =
      patterns[char] ||
      patterns[char.toUpperCase()] ||
      patterns.E.map(() => "00000");
    return {
      char,
      index,
      rows,
      isSpace: char === " ",
      lit: rows
        .join("")
        .split("")
        .flatMap((pixel, dotIndex) => (pixel === "1" ? [dotIndex] : [])),
    };
  });

const allLit = (count) => Array(count).fill("lit");
const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function chooseDots(lit, count) {
  return [...lit].sort(() => Math.random() - 0.5).slice(0, count);
}

export default function DevConnectLogo({
  size = "nav",
  text = "DevConnect",
  texts,
  loop = true,
  idleFlicker = true,
}) {
  const phraseList = useMemo(
    () => (texts?.length ? texts : [text]),
    [text, texts],
  );
  const [phraseIndex, setPhraseIndex] = useState(0);
  const currentText = phraseList[phraseIndex % phraseList.length];
  const letters = useMemo(() => createLetters(currentText), [currentText]);
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion);
  const [phases, setPhases] = useState(() =>
    prefersReducedMotion()
      ? allLit(letters.length)
      : Array(letters.length).fill("off"),
  );
  const [ignitionDots, setIgnitionDots] = useState({});
  const [idleDot, setIdleDot] = useState(null);
  const timers = useRef([]);
  const sizeClass =
    size === "nav" || size === "small" ? styles.nav : styles.hero;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = (event) => setReducedMotion(event.matches);
    media.addEventListener?.("change", update);
    return () => media.removeEventListener?.("change", update);
  }, []);

  useEffect(() => {
    const clearTimers = () => {
      timers.current.forEach(window.clearTimeout);
      timers.current = [];
    };
    clearTimers();
    setIdleDot(null);

    if (reducedMotion) {
      setPhases(allLit(letters.length));
      setIgnitionDots({});
      return clearTimers;
    }

    const play = () => {
      timers.current = [];
      setPhases(Array(letters.length).fill("off"));
      setIgnitionDots({});

      letters.forEach((letter, index) => {
        timers.current.push(
          window.setTimeout(() => {
            const sparks = chooseDots(
              letter.lit,
              Math.random() < 0.5 ? 2 : 3,
            ).map((dotIndex) => ({
              dotIndex,
              delay: Math.round(Math.random() * 38),
            }));
            setIgnitionDots((current) => ({ ...current, [index]: sparks }));
            setPhases((current) =>
              current.map((phase, currentIndex) =>
                currentIndex === index ? "igniting" : phase,
              ),
            );
            timers.current.push(
              window.setTimeout(() => {
                setPhases((current) =>
                  current.map((phase, currentIndex) =>
                    currentIndex === index ? "lit" : phase,
                  ),
                );
                setIgnitionDots((current) => {
                  const next = { ...current };
                  delete next[index];
                  return next;
                });
              }, 105),
            );
          }, index * 125),
        );
      });

      if (loop) {
        const revealDuration = Math.max(0, (letters.length - 1) * 125 + 105);
        timers.current.push(
          window.setTimeout(() => {
            timers.current.push(
              window.setTimeout(() => {
                if (phraseList.length > 1)
                  setPhraseIndex(
                    (current) => (current + 1) % phraseList.length,
                  );
                else play();
              }, 2800),
            );
          }, revealDuration),
        );
      }
    };

    play();
    return clearTimers;
  }, [letters, loop, phraseList.length, reducedMotion]);

  const revealed =
    phases.length === letters.length &&
    phases.every((phase) => phase === "lit");
  useEffect(() => {
    if (!revealed || reducedMotion || !idleFlicker) return undefined;
    let timer;
    let clearDot;
    const flicker = () => {
      const activeLetters = letters.filter((letter) => letter.lit.length);
      const letter =
        activeLetters[Math.floor(Math.random() * activeLetters.length)];
      const dotIndex =
        letter.lit[Math.floor(Math.random() * letter.lit.length)];
      setIdleDot({ letterIndex: letter.index, dotIndex });
      clearDot = window.setTimeout(() => setIdleDot(null), 180);
      timer = window.setTimeout(flicker, 2800 + Math.random() * 3600);
    };
    timer = window.setTimeout(flicker, 2800 + Math.random() * 2000);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(clearDot);
    };
  }, [idleFlicker, letters, phases, reducedMotion, revealed]);

  return (
    <span
      className={`${styles.logo} ${sizeClass}`}
      role="img"
      aria-label={currentText}
    >
      <span className={styles.matrix} aria-hidden="true">
        {letters.map((letter) => (
          <span
            className={`${styles.letter} ${letter.isSpace ? styles.space : ""}`}
            key={`${letter.char}-${letter.index}`}
          >
            {letter.rows
              .join("")
              .split("")
              .map((pixel, dotIndex) => {
                const lit = pixel === "1";
                const ignition =
                  phases[letter.index] === "igniting" &&
                  ignitionDots[letter.index]?.find(
                    (spark) => spark.dotIndex === dotIndex,
                  );
                const isLit =
                  lit && (phases[letter.index] === "lit" || ignition);
                const classes = [
                  styles.dot,
                  isLit && styles.lit,
                  ignition && styles.igniting,
                  idleDot?.letterIndex === letter.index &&
                    idleDot.dotIndex === dotIndex &&
                    styles.idleFlicker,
                ]
                  .filter(Boolean)
                  .join(" ");
                return (
                  <span
                    className={classes}
                    key={dotIndex}
                    style={
                      ignition
                        ? { "--ignite-delay": `${ignition.delay}ms` }
                        : undefined
                    }
                  />
                );
              })}
          </span>
        ))}
      </span>
    </span>
  );
}
