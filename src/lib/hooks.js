import { useEffect, useState } from 'react';
import { read, subscribe, KEYS } from './storage.js';
import { seedIfNeeded, DEFAULT_CATEGORIES } from './seed.js';

let bootstrapped = null;
function bootstrap() {
  if (!bootstrapped) bootstrapped = seedIfNeeded();
  return bootstrapped;
}

export function useCollection(key) {
  bootstrap();
  const [items, setItems] = useState(() => read(key, []));

  useEffect(() => {
    setItems(read(key, []));
    const unsub = subscribe((changed) => {
      if (changed === key) setItems(read(key, []));
    });
    return unsub;
  }, [key]);

  return items;
}

export function useSettings() {
  bootstrap();
  const [settings, setSettings] = useState(() =>
    read(KEYS.settings, { businessName: 'Stock. Go', currency: '$', lowStockGlobal: 10, ownerName: 'Store Owner' }),
  );

  useEffect(() => {
    const unsub = subscribe((changed) => {
      if (changed === KEYS.settings) {
        setSettings(read(KEYS.settings, { businessName: 'Stock. Go', currency: '$', lowStockGlobal: 10 }));
      }
    });
    return unsub;
  }, []);

  return settings;
}

export function useCategories() {
  bootstrap();
  const [cats, setCats] = useState(() => read(KEYS.categories, DEFAULT_CATEGORIES));

  useEffect(() => {
    const unsub = subscribe((changed) => {
      if (changed === KEYS.categories) setCats(read(KEYS.categories, DEFAULT_CATEGORIES));
    });
    return unsub;
  }, []);

  return cats;
}
