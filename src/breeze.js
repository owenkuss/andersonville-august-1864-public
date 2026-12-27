// Both plants and high branches sample the same moving swell in world
// space. Their spring rates and displacements depend on the plant.
export const breezeGLSL = `
  uniform float breezeTime;
  float gustAt(float phase){
    return .62+.38*sin(phase*.36-breezeTime*.81);
  }
`
