import { makeWorld } from '../src/world.js'
const start = performance.now(),
  world = makeWorld(),
  loaded = performance.now()
let visits = 0
for (let i = 0; i < 2000; i++)
  world.grid.near(Math.sin(i * 0.023) * 90, Math.cos(i * 0.013) * 200, 65, () => {
    visits++
  })
console.log({
  people: world.people.length,
  shelters: world.huts.length,
  generateMs: loaded - start,
  visits,
  meanQueryMs: (performance.now() - loaded) / 2000,
})
