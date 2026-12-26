import sys; from PIL import Image
o=sys.argv[1]; im=[Image.open(f'out/pv_{a}.png').convert('RGB') for a in sys.argv[2:]]; h=860; im=[i.resize((int(i.width*h/i.height),h)) for i in im]; s=Image.new('RGB',(sum(i.width for i in im),h)); x=0
for i in im: s.paste(i,(x,0)); x+=i.width
s.save(f'out/{o}.jpg',quality=90)
