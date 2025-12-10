import emailjs from "@emailjs/browser";
import { db } from "./firebase";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { logAnalyticsEvent } from "./analyticsService";

export const sendVerificationEmail = async (email: string, resultId: string) => {
    try {
        const token = crypto.randomUUID();

        // Save Firestore verification token
        await setDoc(doc(db, "emailTokens", token), {
            email,
            resultId,
            used: false,
            createdAt: serverTimestamp(),
        });

        // Log the event before sending the email
        logAnalyticsEvent('email_sent', { email, resultId, token });

        // FIXED — no more import.meta.env (AI Studio does not support it)
        const verifyUrl = `https://celebritytwin.org/#/verify?token=${token}`;

        // Send using EmailJS
        await emailjs.send(
            "service_gcg1pms",      // Service ID
            "template_ys7o9lr",     // Template ID
            {
                email,
                verify_url: verifyUrl
            },
            "hgIDyus4Rg7-wCOUx"     // Public key
        );

        return { success: true };

    } catch (err) {
        console.error("EmailJS send failed:", err);
        return {
            success: false,
            error: err instanceof Error ? err.message : "Unknown error"
        };
    }
};
