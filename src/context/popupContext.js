import { createContext, useContext } from 'react'

export const PopupContext = createContext(null)

export function usePopup() {
  const context = useContext(PopupContext)
  if (!context) {
    throw new Error('usePopup doit être utilisé à l’intérieur de PopupProvider.')
  }
  return context
}
