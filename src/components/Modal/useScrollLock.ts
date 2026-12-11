import { useEffect } from 'react'
import styles from './Modal.module.css'

let locks = 0

export function useScrollLock(active: boolean): void {
  useEffect(() => {
    if (!active) return
    locks += 1
    document.body.classList.add(styles.scrollLock)
    return () => {
      locks -= 1
      if (locks === 0) document.body.classList.remove(styles.scrollLock)
    }
  }, [active])
}
