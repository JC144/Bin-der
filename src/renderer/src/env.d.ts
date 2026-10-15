/// <reference types="vite/client" />

import type { BinderApi } from '../../preload/api'

declare global {
  interface Window {
    binder: BinderApi
  }
}

export {}
