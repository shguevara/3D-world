import * as T from 'three'

// Reuse the rigid pass on the GPU while the camera stays still. Preserve the
// full scene graph, including raycasting, and invalidate on any view change.
// Only use this for depth-ordered layers viewed from the front.
export class RigidPass {
  constructor(renderer) {
    this.r = renderer
    this.r.info.autoReset = false
    this.quad = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: { sourceFrame: { value: null } },
        vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader:
          'uniform sampler2D sourceFrame; void main(){gl_FragColor=texelFetch(sourceFrame,ivec2(gl_FragCoord.xy),0);}',
      })
    )
    this.quad.frustumCulled = false
  }
  render(scene, cam, root, foreground, invalidate) {
    const r = this.r
    r.info.reset()
    if (!foreground) {
      this.current = false
      r.render(scene, cam)
      return
    }
    const { width, height } = r.domElement
    if (!this.texture || this.texture.image.width !== width || this.texture.image.height !== height) {
      this.texture?.dispose()
      this.texture = new T.FramebufferTexture(width, height)
      this.quad.material.uniforms.sourceFrame.value = this.texture
      this.current = false
    }
    const visible = root.children.filter((o) => o.visible)
    if (invalidate || !this.current) {
      for (const o of visible) o.visible = !foreground.includes(o.name)
      r.render(scene, cam)
      r.copyFramebufferToTexture(this.texture)
      this.current = true
    } else r.render(this.quad, cam)
    for (const o of visible) o.visible = foreground.includes(o.name)
    r.autoClear = false
    r.render(scene, cam)
    r.autoClear = true
    for (const o of visible) o.visible = true
  }
}
