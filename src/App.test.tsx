import { renderToString } from 'react-dom/server'
import { expect, test } from 'vitest'
import App from './App.tsx'

test('the page shows the example drink and its calculated strength', () => {
  const html = renderToString(<App />)
  expect(html).toContain('Negroni</h1>')
  expect(html).toContain('21.7%')
})
