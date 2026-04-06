import { useEffect, useState } from 'react';
import { useSessionStore } from '@/store/useSessionStore';
import { useProgressStore } from '@/store/useProgressStore';
import type { ModuleType } from '@/types';
import { dataService } from '@/lib/dataService';

export function useSessionFlow() {
  const { session, completeModule: storeCompleteModule, isSessionActive } = useSessionStore();
  const { recordSessionComplete, addXp } = useProgressStore();
  
  const [order, setOrder] = useState<ModuleType[]>(['podcast', 'passage', 'phrases', 'roleplay']);
  
  // Load preferred order from settings
  useEffect(() => {
    dataService.getSettings().then(s => setOrder(s.moduleOrder));
  }, []);

  const getNextModule = (): ModuleType | null => {
    if (!session) return null;
    
    for (const mod of order) {
      if (!session.completedModules.includes(mod)) {
        return mod;
      }
    }
    return null; // All done
  };

  const isComplete = session !== null && session.completedModules.length === order.length;

  const handleModuleComplete = async (module: ModuleType, xpGained: number, durationSec: number) => {
    // Mark module complete in session store
    await storeCompleteModule(module, xpGained, durationSec);

    // Always add XP to progress store so it shows up everywhere
    await addXp(xpGained);

    const isNowComplete = (session?.completedModules.length ?? 0) + 1 === order.length;
    if (isNowComplete) {
      const totalMinutes = Math.round(((session?.totalDurationSeconds ?? 0) + durationSec) / 60);
      await recordSessionComplete(totalMinutes);
    }
  };

  return {
    session,
    isSessionActive,
    order,
    nextModule: getNextModule(),
    isComplete,
    handleModuleComplete,
  };
}
