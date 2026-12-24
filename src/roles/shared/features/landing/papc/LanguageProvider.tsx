"use client";

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";

export type Lang = "th" | "en";
/** ปิดภาษาอังกฤษไว้ก่อน: เปลี่ยนเป็น true เพื่อเปิดตัวเลือก English คืน */
export const ENGLISH_ENABLED: boolean = false;
const STORAGE_KEY = "landing-lang";
const CHANGE_EVENT = "landing-lang-change";

const LanguageContext = createContext<{ lang: Lang; setLang: (lang: Lang) => void }>({
  lang: "th",
  setLang: () => {},
});

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

const readLang = (): Lang => (ENGLISH_ENABLED && window.localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "th");

function setLang(lang: Lang) {
  window.localStorage.setItem(STORAGE_KEY, lang);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  // เซิร์ฟเวอร์เรนเดอร์ภาษาไทยเสมอ แล้วสลับตามค่าที่เลือกไว้หลังโหลด
  const lang = useSyncExternalStore(subscribe, readLang, (): Lang => "th");

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return <LanguageContext.Provider value={{ lang, setLang }}>{children}</LanguageContext.Provider>;
}

export function useLang() {
  const { lang, setLang } = useContext(LanguageContext);
  return { lang, setLang, t: (th: string, en: string) => (lang === "en" ? en : th) };
}
