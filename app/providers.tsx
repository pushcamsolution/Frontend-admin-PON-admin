"use client";
import { SessionProvider } from "next-auth/react";
import { AuthProvider } from "./context/AuthContext";
import { NextIntlClientProvider } from "next-intl";
import { ToastContainer } from "react-toastify";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { store, persistor } from "./store/store";

export default function Providers({
    children,
    messages,
    locale,
}: {
    children: React.ReactNode;
    messages: any;
    locale: string;
}) {
    return (
        <Provider store={store}>
            <PersistGate loading={null} persistor={persistor}>
                <SessionProvider>
                    <AuthProvider>
                        <NextIntlClientProvider messages={messages} locale={locale} timeZone={"UTC"}>
                            {children}
                            <ToastContainer autoClose={5000} position="top-center" />
                        </NextIntlClientProvider>
                    </AuthProvider>
                </SessionProvider>
            </PersistGate>
        </Provider>
    );
}


