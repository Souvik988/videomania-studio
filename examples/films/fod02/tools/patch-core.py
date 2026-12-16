p='g3-core.js';s=open(p,encoding='utf8').read()
a="""      #endif
      q *= 1. - vig"""
assert a in s
s=s.replace(a,"""      #elif MODE == 4
        // banknote intaglio: shading made only of engraved parallel lines, cross-hatched in the darks
        l = dot(q, vec3(.299,.587,.114)); vec2 p4 = gl_FragCoord.xy; float wv = sin(p4.x*.011)*7. + sin(p4.y*.007+p4.x*.004)*9.;
        float a1 = abs(fract((p4.y+wv)/7.5)-.5)*2.; float a2 = abs(fract((p4.x*.62-p4.y*.78+wv*.6)/7.5)-.5)*2.; float dk = 1.-l;
        float ln4 = smoothstep(a1-.2, a1+.2, dk*1.08-.04); ln4 = max(ln4, smoothstep(a2-.2, a2+.2, (dk-.5)*1.5)); ln4 = max(ln4, edge(1.7)*.95);
        q = mix(tintB, tintA, clamp(ln4,0.,1.)); q *= .93+.07*hash(floor(p4/2.));
      #elif MODE == 5
        // two-ink riso print: dots at two angles, slightly out of register
        l = dot(q, vec3(.299,.587,.114)); vec2 p5 = gl_FragCoord.xy; mat2 ma = mat2(.966,-.259,.259,.966), mb = mat2(.707,-.707,.707,.707);
        float l2 = dot(texture2D(t,u+vec2(4.,-3.)/r).rgb, vec3(.299,.587,.114)); float g1 = length(fract(ma*p5/9.)-.5), g2 = length(fract(mb*p5/9.)-.5);
        q = lineC; q *= mix(vec3(1.), tintB, smoothstep(.06,-.06,g2-(1.-l2)*.78)); q *= mix(vec3(1.), tintA, smoothstep(.06,-.06,g1-max(0.,.62-l)*1.15));
      #endif
      q *= 1. - vig""")
s=s.replace("const MODES = { plain: 0, pixel: 1, ink: 2, halftone: 3 };","const MODES = { plain: 0, pixel: 1, ink: 2, halftone: 3, engrave: 4, riso: 5 };")
open(p,'w',encoding='utf8').write(s)
