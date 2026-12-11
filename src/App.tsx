import { lazy, Suspense, useEffect, useState } from 'react'
import type { ComponentType, LazyExoticComponent } from 'react'
import meta from './boards/meta.json'

type Board = LazyExoticComponent<ComponentType>

const START = 'SignIn'
const loaders = import.meta.glob<{ default: ComponentType }>('./boards/*.jsx')
const boards = new Map<string, Board>()
const info = meta as Record<string, { title: string; lang: string }>

function load(name: string): Board | undefined {
  const loader = loaders[`./boards/${name}.jsx`]
  if (!loader) return undefined
  let board = boards.get(name)
  if (!board) {
    board = lazy(loader)
    boards.set(name, board)
  }
  return board
}

function fromHash(): string {
  const name = decodeURIComponent(window.location.hash.replace(/^#\/?/, ''))
  return name in info ? name : START
}

export default function App() {
  const [name, setName] = useState(fromHash)

  useEffect(() => {
    const onHash = () => {
      setName(fromHash())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    document.title = info[name].title
    document.documentElement.lang = info[name].lang
  }, [name])

  const Current = load(name) ?? load(START)
  if (!Current) return null
  return (
    <Suspense fallback={null}>
      <Current key={name} />
    </Suspense>
  )
}
