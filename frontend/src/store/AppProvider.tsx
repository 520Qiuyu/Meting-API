import { createContext, useContext, useEffect, useReducer, type Dispatch, type ReactNode } from 'react';
import type { AppState } from '../types';
import { clearSession, readSession, writeSession } from '../lib/storage';
import { appReducer, type AppAction } from './appReducer';
import { createInitialState } from './seed';

interface AppContextValue {
  state: AppState;
  dispatch: Dispatch<AppAction>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, undefined, () =>
    createInitialState(readSession()),
  );

  useEffect(() => {
    if (state.authenticated) {
      writeSession({ ...state.account });
    } else {
      clearSession();
    }
  }, [state.authenticated, state.account]);

  return <AppContext.Provider value={{ state, dispatch }}>{children}</AppContext.Provider>;
}

export function useAppData(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppData 必须在 AppProvider 内使用');
  return context;
}
