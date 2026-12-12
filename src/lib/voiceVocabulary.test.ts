import { afterEach, describe, expect, it } from 'vitest'
import { echoesVocabulary, screenVocabulary } from './voiceVocabulary'

afterEach(() => {
  document.body.innerHTML = ''
})

describe('screenVocabulary', () => {
  it('builds the vocabulary from the ids on the main content', () => {
    document.body.innerHTML = `<nav><a href="/r">R999</a></nav><main><p>Request R088 and CERT005 wait. R088 again.</p><button>Approve</button></main>`
    expect(screenVocabulary(document)).toBe('R088, CERT005')
  })

  it('takes the ids from the open dialog instead of the page behind it', () => {
    document.body.innerHTML = `<main><p>R088</p></main><div role="dialog" aria-modal="true"><p>CERT005</p></div><div data-voice-ui=""><div aria-modal="true"><p>R777</p></div></div>`
    expect(screenVocabulary(document)).toBe('CERT005')
  })
})

describe('echoesVocabulary', () => {
  it('recognises a transcript that only repeats the hint instead of the speech', () => {
    expect(echoesVocabulary('R088, CERT005', 'R088, CERT005')).toBe(true)
    expect(echoesVocabulary('Lighthouse, Farol, R088.', 'R088')).toBe(true)
    expect(echoesVocabulary('Farol, vai para os pedidos', 'R088')).toBe(false)
    expect(echoesVocabulary('Lighthouse, open R088', 'R088')).toBe(false)
  })
})
