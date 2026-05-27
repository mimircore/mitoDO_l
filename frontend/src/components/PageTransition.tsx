import { motion } from "framer-motion";
import { useTheme } from "../hooks/useTheme";

export default function PageTransition({ children }: { children: React.ReactNode }) {
    const { theme } = useTheme();

    const variants = {
        light: {
            initial: { opacity: 0, y: 15, scale: 0.98 },
            animate: { opacity: 1, y: 0, scale: 1 },
            exit: { opacity: 0, y: -15, scale: 0.98 },
            transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const } // Smooth, airy
        },
        dark: {
            initial: { opacity: 0, filter: "blur(8px)", scale: 1.02 },
            animate: { opacity: 1, filter: "blur(0px)", scale: 1 },
            exit: { opacity: 0, filter: "blur(8px)", scale: 0.98 },
            transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const } // Cinematic, deep
        }
    };

    const current = theme === "dark" ? variants.dark : variants.light;

    return (
        <motion.div
            initial={current.initial}
            animate={current.animate}
            exit={current.exit}
            transition={current.transition}
            className="h-full"
        >
            {children}
        </motion.div>
    );
}
