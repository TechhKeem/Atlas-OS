import cv2,numpy as np,onnxruntime as ort,sys,time,subprocess,json
src,N,out=sys.argv[1],int(sys.argv[2]),sys.argv[3];CUTS=set(json.loads(sys.argv[4]))
o=ort.SessionOptions();o.intra_op_num_threads=4
S=ort.InferenceSession('rvm_resnet50_fp32.onnx',o)
D=subprocess.Popen(['ffmpeg','-v','error','-i',src,'-vf','scale=in_color_matrix=bt709,format=rgb24','-f','rawvideo','-'],stdout=subprocess.PIPE)
z=lambda:[np.zeros((1,1,1,1),np.float32)]*4;r=z();t=time.time()
F=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','30','-i','-','-c:v','libx264rgb','-crf','10','-preset','ultrafast',out+'_fg.mkv'],stdin=subprocess.PIPE)
P=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','gray','-s','1080x1920','-r','30','-i','-','-c:v','ffv1',out+'_a.mkv'],stdin=subprocess.PIPE)
run=lambda x,r:S.run(None,{'src':x,'r1i':r[0],'r2i':r[1],'r3i':r[2],'r4i':r[3],'downsample_ratio':np.array([.3],np.float32)})
for i in range(N):
    b=D.stdout.read(1080*1920*3)
    if len(b)<1080*1920*3:break
    x=np.frombuffer(b,np.uint8).reshape(1920,1080,3).transpose(2,0,1)[None].astype(np.float32)/255
    if i==0 or i in CUTS:
        r=z()
        for _ in range(3):r=run(x,r)[2:]
    fg,a,*r=run(x,r)
    F.stdin.write((fg[0].transpose(1,2,0)*255).round().clip(0,255).astype(np.uint8).tobytes());P.stdin.write((a[0,0]*255).round().clip(0,255).astype(np.uint8).tobytes())
F.stdin.close();P.stdin.close();F.wait();P.wait();print('done',i,time.time()-t,flush=True)
