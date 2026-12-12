// Local axes in model units. Negative Z is forward, Y=0 is the waterline.
// The forebody exponent and transom fraction describe the waterline stations.
function loft(length,beam,height,entry,transom,sheer,mass,helm,bridge,paint,accent){
 const half=length/2,width=beam/2
 const radius=u=>width*(u<0?1-(-u)**entry:Math.sqrt(1-(1-transom**2)*u**4))
 const crown=u=>height+sheer*Math.max(-u,0)**4+.046*Math.max(u,0)**5
 const stations=[-1,-.92,-.8,-.65,-.5,-.3,0,.35,.6,.78,.9,.97,1]
 const profile=stations.map(u=>[radius(u),half*u])
 const outline=[...profile,...profile.slice(1).reverse().map(([x,z])=>[-x,z])]
 return {length,beam,half,width,height,entry,transom,radius,crown,stations,outline,mass,helm,bridge,paint,accent,
  drag:1.64*beam/mass,inertia:mass*(length**2+beam**2)/12,turn:1.42*(4.3/length)**1.25/Math.sqrt(mass)}
}
export const hulls={
 Aster:loft(4.62,1.13,.49,3.5,.61,.12,1.04,-.92,1.08,0x17222d,0x9f2418),
 Petrel:loft(3.77,1.02,.45,3,.48,.235,.83,-.67,.85,0x134c4b,0x1b7572),
 Vesper:loft(5.52,1.26,.57,4.2,.7,.12,1.44,-1.19,1.39,0x18202b,0xb76520),
 Linnet:loft(4.39,.99,.405,3.7,.56,.096,.95,-.88,.91,0xe9dcbf,0x213d77),
 Boreal:loft(4.26,1.24,.53,5,.76,.17,1.36,-.46,.98,0x264533,0x567451),
 Saffron:loft(5.04,1.18,.54,3.6,.63,.151,1.17,-1.06,1.12,0x572237,0xa73541),
 Ondine:loft(4.74,1.04,.44,2.8,.43,.166,.98,-.91,.97,0x302541,0x663b89)
}
// Include the projecting paddle boxes in Linnet's beam at contact.
const paddle=hulls.Linnet
paddle.outline=[[-.77,-.49],[-.77,.49],[-.4,1.87],[-.277,paddle.half],[.277,paddle.half],[.4,1.87],[.77,.49],[.77,-.49],[.38,-1.45],[0,-paddle.half],[-.38,-1.45]]
