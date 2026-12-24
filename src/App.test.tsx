import { renderToString } from 'react-dom/server'
import { expect, test } from 'vitest'
import App from './App.tsx'

test('the app renders a main heading', () => {
  expect(renderToString(<App />)).toContain('<h1')
})
