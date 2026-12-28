"""Draws the podcast microphone, arm and cable that sit in FRONT of Hakeem in the podcast scenes (backgrounds/podcast-mic.png).
Only needed again to change the microphone. Needs Blender as a Python package (pip install bpy, about 430 MB), then:
  python tools/podcast_mic.py backgrounds/podcast-mic.png 100 256      (output, size in percent, quality)
Plain made-up microphone, no maker's name on it. T is the end nearest his mouth, B the tail, E where the arm leaves the frame.
"""
import bpy,sys,math,os
from mathutils import Vector as V
out,pct,smp=sys.argv[-3],int(sys.argv[-2]),int(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
def P(px,py,y=0): return V(((px-540)/100,y,(960-py)/100))   # 100 px a unit at y=0, camera side is -y
def mat(n,col,rough,metal=0,bump=None):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; b=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if bump:
        c=t.nodes.new('ShaderNodeTexCoord'); k=t.nodes.new('ShaderNodeTexNoise' if bump[0]=='n' else 'ShaderNodeTexVoronoi'); k.inputs['Scale'].default_value=bump[1]
        u=t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=bump[2]; u.inputs['Distance'].default_value=.05
        t.links.new(c.outputs['Object'],k.inputs['Vector']); t.links.new(k.outputs[0],u.inputs['Height']); t.links.new(u.outputs[0],b.inputs['Normal'])
    return m
foam=mat('foam',(.012,.012,.013),.95,0,('v',16,.9)); body=mat('body',(.022,.024,.028),.38,.35,('n',90,.04))
steel=mat('steel',(.35,.35,.36),.28,1); dark=mat('dark',(.016,.017,.02),.42,.5); rub=mat('rub',(.01,.01,.01),.6); spr=mat('spr',(.10,.10,.105),.4,1); sage=mat('sage',(.105,.376,.219),.4)
def lathe(prof,a,b,m,seg=96):
    """Turn a profile [(distance along axis, radius)] around the line from a towards b."""
    vs=[];fs=[]
    for d,r in prof:
        for i in range(seg): t=2*math.pi*i/seg; vs.append((r*math.cos(t),r*math.sin(t),d))
    for j in range(len(prof)-1):
        for i in range(seg): k=(i+1)%seg; fs.append((j*seg+i,j*seg+k,(j+1)*seg+k,(j+1)*seg+i))
    fs+= [tuple(range(seg))[::-1],tuple(range((len(prof)-1)*seg,len(prof)*seg))]
    me=bpy.data.meshes.new('l'); me.from_pydata(vs,[],fs); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(35)); o=bpy.data.objects.new('l',me); S.collection.objects.link(o)
    o.location=a; o.rotation_mode='QUATERNION'; o.rotation_quaternion=(b-a).to_track_quat('Z','Y'); me.materials.append(m); return o
def rod(a,b,r,m): 
    L=(b-a).length; e=min(r*.25,.04); return lathe([(0,r-e),(e,r),(L-e,r),(L,r-e)],a,b,m,48)
def wire(pts,r,m,smooth=True):
    c=bpy.data.curves.new('w','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=6; c.resolution_u=24
    s=c.splines.new('BEZIER' if smooth else 'POLY')
    if smooth:
        s.bezier_points.add(len(pts)-1)
        for q,p in zip(s.bezier_points,pts): q.co=p; q.handle_left_type=q.handle_right_type='AUTO'
    else:
        s.points.add(len(pts)-1)
        for q,p in zip(s.points,pts): q.co=(*p,1)
    o=bpy.data.objects.new('w',c); S.collection.objects.link(o); c.materials.append(m); return o
def spring(a,b,r,turns,m):
    ax=(b-a).normalized(); u=ax.cross(V((0,1,0))).normalized(); v=ax.cross(u); n=turns*16
    wire([a+(b-a)*(i/n)+u*r*math.cos(2*math.pi*i/16)+v*r*math.sin(2*math.pi*i/16) for i in range(n+1)],.022,m,False)
# microphone: tip near his chin, tail towards the camera
T=P(462,1112,.6); B=P(800,1307,-3.0); ax=(B-T).normalized(); at=lambda d:T+ax*d
R=.88
lathe([(0,.02),(.02,.30),(.10,.52),(.24,.68),(.45,.78),(.7,R),(2.0,R),(2.12,R-.05),(2.16,R-.14)],T,B,foam)
lathe([(2.10,.60),(2.12,.70),(2.22,.72),(2.30,.72),(2.33,.69)],T,B,steel)
lathe([(2.3,.66),(2.34,.70),(3.0,.70),(3.03,.67),(3.09,.67),(3.12,.70),(4.05,.70),(4.2,.66),(4.3,.56),(4.33,.3)],T,B,body)
lathe([(3.03,.675),(3.09,.675)],T,B,sage)
lathe([(4.30,.50),(4.36,.50),(4.38,.44),(4.40,.1)],T,B,dark)
lathe([(4.36,.20),(4.42,.21),(4.95,.21),(5.0,.17),(5.3,.12)],T,B,steel)
# yoke: a U bracket gripping both sides of the body, knobs on the outside, joined to the arm below
c=at(2.72); side=ax.cross(V((0,0,1))).normalized(); dn=side.cross(ax).normalized()
if dn.z>0: dn=-dn
W=.95; low=1.12
pts=[c+side*W*s+dn*q for s,q in ((-1,-.12),(-1,.5))]
arc=[c+dn*(.5+(low-.5)*math.sin(t))-side*W*math.cos(t) for t in [math.pi*i/20 for i in range(21)]]
wire([pts[0]]+arc+[c+side*W-dn*.12],.085,dark,False)
for s in(-1,1):
    rod(c+side*s*.66,c+side*s*(W+.05),.10,steel); rod(c+side*s*(W+.04),c+side*s*(W+.30),.27,dark)
J=c+dn*(low+.45)
rod(c+dn*(low-.08),J,.15,steel); rod(J-V((0,.27,0)),J+V((0,.27,0)),.30,dark); rod(J-V((0,.31,0)),J-V((0,.26,0)),.15,steel)
# arm: twin tubes and springs up from the lower right
E=P(960,2040,-2.2); d=(E-J).normalized(); n=d.cross(V((0,1,0))).normalized()
for s in(-1,1): rod(J+d*.15+n*s*.17,E+n*s*.17,.085,dark)
for k in(.55,3.2):
    rod(J+d*k-n*.26,J+d*k+n*.26,.10,steel)
spring(J+d*.6-V((0,.18,0)),J+d*3.1-V((0,.18,0)),.085,44,spr)
# cable: from the tail, drooping, then clipped along the arm
wire([at(5.2),at(5.75)+V((.05,0,-.12)),at(5.9)+V((.10,.1,-1.0)),J+d*2.3+V((.62,-.1,0)),J+d*3.6+V((.36,-.1,0)),E+V((.42,-.1,0))],.075,rub)
# light: warm lamps behind on both sides, a big soft key from the camera side like his own light
def area(loc,to,size,e,col):
    l=bpy.data.lights.new('a','AREA'); l.size=size; l.energy=e; l.color=col; o=bpy.data.objects.new('a',l); S.collection.objects.link(o)
    o.location=loc; o.rotation_euler=(V(to)-V(loc)).to_track_quat('-Z','Y').to_euler()
m=(1.4,-1,-3)
area((-5,-11,6),m,5,1500,(1,.95,.88)); area((-7,5,4),m,2.2,1300,(1,.68,.38)); area((9,4,3),m,2.2,1500,(1,.70,.42)); area((2,2,9),m,4,350,(1,.9,.8))
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.62,.5,1); w.node_tree.nodes['Background'].inputs[1].default_value=.18
C=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',C); S.collection.objects.link(co); S.camera=co
D=40; co.location=(0,-D,0); co.rotation_euler=(math.pi/2,0,0); C.sensor_fit='VERTICAL'; C.angle=2*math.atan(9.6/D)
C.dof.use_dof=False
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=smp; S.cycles.use_denoising=True; S.cycles.max_bounces=6
S.render.resolution_x=1080; S.render.resolution_y=1920; S.render.resolution_percentage=pct
S.render.film_transparent=True; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA'; S.view_settings.view_transform='Standard'
S.render.use_border=True; S.render.use_crop_to_border=False; S.render.border_min_x=.3; S.render.border_max_x=1; S.render.border_min_y=0; S.render.border_max_y=.5
S.render.filepath=os.path.abspath(out); bpy.ops.render.render(write_still=True)
