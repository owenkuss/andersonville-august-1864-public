import * as T from 'three'

// Two cheek samples per tile, away from the eyes, beard and atlas edges.
// Average all pixels in linear light, then compensate for the shadow on
// the side of the face. No change to the portrait texture on disk.
export function sampleTones(data, width, height) {
  const w = width / 4,
    h = height / 2
  if (!Number.isInteger(w) || !Number.isInteger(h) || data.length !== width * height * 4)
    throw Error('Expected a 4 by 2 face atlas')
  const pixel = new T.Color()
  return Array.from({ length: 8 }, (_, i) => {
    const sum = new T.Color(0, 0, 0)
    const x0 = (i % 4) * w,
      y0 = Math.floor(i / 4) * h
    let count = 0
    for (let y = Math.floor(h * 0.455); y < h * 0.55; y++)
      for (const u of [0.26, 0.62]) {
        for (let x = Math.floor(w * u); x < w * (u + 0.12); x++) {
          const j = ((y0 + y) * width + x0 + x) * 4
          pixel.setRGB(data[j] / 255, data[j + 1] / 255, data[j + 2] / 255, T.SRGBColorSpace)
          sum.add(pixel)
          count++
        }
      }
    return sum.multiplyScalar(1.23 / count).multiply(new T.Color(1.05, 0.965, 0.87))
  })
}
export function skinPalette(image) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, 0, 0, 512, 256)
  return { value: sampleTones(ctx.getImageData(0, 0, 512, 256).data, 512, 256) }
}

// One assignment across all three meshes and the projection sheet.
export const complexionGLSL = `
 uniform vec3 tones[8];
 int faceIndex(float id,float phase){
   return id==33.?7:int(floor(fract(phase*3.737+id*.131)*7.));
 }
`
