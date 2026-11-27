'use client';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  initialAppearance,
  themeTokens,
  type Appearance,
  type AppearanceSettings,
} from '@auluniva/appearance';
interface AppearanceContext {
  saved: Appearance;
  confirmed: boolean;
  preview: AppearanceSettings | null;
  setPreview: (value: AppearanceSettings | null) => void;
  confirm: (value: Appearance) => void;
}
const Context = createContext<AppearanceContext>({
  saved: initialAppearance,
  confirmed: false,
  preview: null,
  setPreview: () => {},
  confirm: () => {},
});
export function AppearanceProvider({
  initial,
  confirmed: initiallyConfirmed,
  children,
}: {
  initial: Appearance;
  confirmed: boolean;
  children: ReactNode;
}) {
  const [saved, setSaved] = useState(initial);
  const [confirmed, setConfirmed] = useState(initiallyConfirmed);
  const [preview, setPreview] = useState<AppearanceSettings | null>(null);
  const confirm = useCallback((value: Appearance) => {
    setSaved(value);
    setConfirmed(true);
    setPreview(null);
  }, []);
  const tokens = useMemo(() => themeTokens(preview ?? saved), [preview, saved]);
  return (
    <Context.Provider value={{ saved, confirmed, preview, setPreview, confirm }}>
      <div className="institutional-theme" style={tokens as CSSProperties}>
        {children}
      </div>
    </Context.Provider>
  );
}
export const useAppearance = () => useContext(Context);
