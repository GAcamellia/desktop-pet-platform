import type { ReactElement } from "react";
import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { ActiveDialogue } from "../types";

type DialogueBubbleProps = {
  dialogue: ActiveDialogue | undefined;
};

const refreshPetWindowSoon = () => {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      void window.desktopPetWindow?.refreshPetWindow();
    });
  });

  window.setTimeout(() => {
    void window.desktopPetWindow?.refreshPetWindow();
  }, 220);
};

export const DialogueBubble = ({ dialogue }: DialogueBubbleProps): ReactElement => {
  useEffect(() => {
    refreshPetWindowSoon();
  }, [dialogue?.id]);

  return (
    <AnimatePresence>
      {dialogue ? (
        <motion.div
          animate={{ opacity: 1, scale: 1, x: "-50%", y: 0 }}
          aria-live="polite"
          className="dialogue-bubble"
          exit={{ opacity: 0, scale: 0.96, x: "-50%", y: 6 }}
          initial={{ opacity: 0, scale: 0.96, x: "-50%", y: 6 }}
          key={dialogue.id}
          transition={{ duration: 0.18, ease: "easeOut" }}
        >
          <p>{dialogue.text}</p>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};
