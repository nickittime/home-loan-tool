'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { api } from './api';
import { useResource } from './hooks';
import type { AppConfig } from './types';

interface ConfigState {
  config: AppConfig | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

const ConfigContext = createContext<ConfigState>({ config: null, loading: true, error: null, reload: () => {} });

export function ConfigProvider({ children }: { children: ReactNode }) {
  const { data, loading, error, reload } = useResource(api.config);
  return <ConfigContext.Provider value={{ config: data, loading, error, reload }}>{children}</ConfigContext.Provider>;
}

export const useConfig = () => useContext(ConfigContext);
