import CryptoJS from "crypto-js";
import { createTransform } from "redux-persist";
import { AuthState } from "./authSlice";

// Encryption key - in production, use an environment variable
// For better security, generate a unique key per user or use a server-provided key
const ENCRYPTION_KEY = process.env.NEXT_PUBLIC_REDUX_ENCRYPTION_KEY || "default-encryption-key-change-in-production";

// Encrypt function
const encrypt = (data: string): string => {
    try {
        return CryptoJS.AES.encrypt(data, ENCRYPTION_KEY).toString();
    } catch (error) {
        console.error("Encryption error:", error);
        return data; // Return original data if encryption fails
    }
};

// Decrypt function
const decrypt = (encryptedData: string): string => {
    try {
        const bytes = CryptoJS.AES.decrypt(encryptedData, ENCRYPTION_KEY);
        const decrypted = bytes.toString(CryptoJS.enc.Utf8);
        return decrypted || encryptedData; // Return original if decryption fails
    } catch (error) {
        console.error("Decryption error:", error);
        return encryptedData; // Return original data if decryption fails
    }
};

// Create encrypted transform for redux-persist
export const encryptTransform = createTransform<AuthState, string>(
    // Transform state on its way to being serialized and persisted
    (inboundState, key) => {
        if (!inboundState) return inboundState;

        try {
            const serialized = JSON.stringify(inboundState);
            return encrypt(serialized);
        } catch (error) {
            console.error("Transform error (encrypt):", error);
            return inboundState as any;
        }
    },
    // Transform state being rehydrated
    (outboundState, key) => {
        if (!outboundState || typeof outboundState !== "string") {
            return outboundState as any;
        }

        try {
            const decrypted = decrypt(outboundState);
            return JSON.parse(decrypted) as AuthState;
        } catch (error) {
            console.error("Transform error (decrypt):", error);
            // If decryption fails, try to parse as regular JSON (for backward compatibility)
            try {
                return JSON.parse(outboundState) as AuthState;
            } catch {
                return outboundState as any;
            }
        }
    },
    // Only apply this transform to the auth reducer
    { whitelist: ["auth"] }
);

