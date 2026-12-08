"use client";

import { useCallback, useEffect, useState } from "react";

import { browserMasterDataRepository, MASTER_DATA_EVENT } from "@/data/master-data/repository";
import type { MasterData } from "@/domain/master-data/model";

/** โหลด/บันทึก Master Data ผ่าน repository (ตอนนี้คือ localStorage) */
export function useMasterData() {
  const [data, setData] = useState<MasterData | null>(null);

  const reload = useCallback(async () => {
    setData(await browserMasterDataRepository().load());
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
    const handler = () => { void reload(); };
    window.addEventListener(MASTER_DATA_EVENT, handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener(MASTER_DATA_EVENT, handler);
      window.removeEventListener("storage", handler);
    };
  }, [reload]);

  const save = useCallback(async (next: MasterData) => {
    try {
      await browserMasterDataRepository().save(next);
      setData(next);
      return true;
    } catch {
      return false;
    }
  }, []);

  return { data, isReady: data !== null, save };
}
