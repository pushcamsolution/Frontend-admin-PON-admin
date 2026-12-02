import Header from "../components/header/Header";
import { Geist, Geist_Mono } from "next/font/google";
import { unstable_setRequestLocale } from "next-intl/server";
import Providers from "../providers";
import { Metadata } from "next";

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    title: "Pot of Names",
    description: "Spin the wheel to randomly select names",
};

export function generateStaticParams() {
    return [{ locale: "en" }, { locale: "de" }, { locale: "ar" }];
}

export default async function LocaleLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    unstable_setRequestLocale(locale);
    const messages = (await import(`../../messages/${locale}.json`)).default as any;

    return (
        <Providers messages={messages} locale={locale}>
            <div className={`${geistSans.variable} ${geistMono.variable} antialiased`} dir={locale === "ar" ? "rtl" : "ltr"} data-locale={locale}>
                <Header />
                {children}
            </div>
        </Providers>
    );
}


