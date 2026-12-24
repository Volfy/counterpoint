import { renderToString } from 'react-dom/server'
import { expect, test } from 'vitest'
import App from './App.tsx'

const examples = renderToString(<App />).split('<article>').slice(1)

test.each([
  ['Negroni', '21.7%'],
  ['Negroni with absinthe', 'Unknown'],
  ['Lemonade', '0.0%'],
])('the %s example shows a strength of %s', (name, strength) => {
  const example = examples.find((html) => html.includes(`${name}</h2>`))
  expect(example).toMatch(new RegExp(`Estimated strength</dt><dd[^>]*>${strength}</dd>`))
})
